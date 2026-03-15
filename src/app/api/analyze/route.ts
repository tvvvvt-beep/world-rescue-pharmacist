import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

// Simple in-memory rate limiter (best-effort; resets per serverless instance)
let requestCount = 0;
let resetDate = new Date().toDateString();
const DAILY_LIMIT = 150;

function checkRateLimit(): boolean {
  const today = new Date().toDateString();
  if (today !== resetDate) {
    requestCount = 0;
    resetDate = today;
  }
  if (requestCount >= DAILY_LIMIT) return false;
  requestCount++;
  return true;
}

function detectLanguage(acceptLanguage: string | null): string {
  if (!acceptLanguage) return "ja";
  const lang = acceptLanguage.split(",")[0].split("-")[0].toLowerCase();
  const supported = ["ja", "en", "ar", "es", "fr", "zh", "ko", "pt", "de", "hi"];
  return supported.includes(lang) ? lang : "en";
}

export async function POST(req: NextRequest) {
  if (!checkRateLimit()) {
    return NextResponse.json(
      { error: "RATE_LIMIT", message: "Daily limit reached. Please try again tomorrow. / 本日の利用上限に達しました。明日またお試しください。" },
      { status: 429 }
    );
  }

  try {
    const formData = await req.formData();
    const imageFront = formData.get("imageFront") as File | null;
    const imageBack = formData.get("imageBack") as File | null;

    if (!imageFront) {
      return NextResponse.json(
        { error: "Front image is required. / 表面の画像が必要です。" },
        { status: 400 }
      );
    }

    const lang = detectLanguage(req.headers.get("accept-language"));

    const bufferFront = await imageFront.arrayBuffer();
    const base64Front = Buffer.from(bufferFront).toString("base64");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const parts: any[] = [
      {
        inlineData: {
          data: base64Front,
          mimeType: imageFront.type,
        },
      },
    ];

    if (imageBack) {
      const bufferBack = await imageBack.arrayBuffer();
      const base64Back = Buffer.from(bufferBack).toString("base64");
      parts.push({
        inlineData: {
          data: base64Back,
          mimeType: imageBack.type,
        },
      });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const systemInstruction = `
You are a world-class pharmacist assistant with comprehensive knowledge of medications from every country.
You analyze pill/tablet/medication package images and identify them with maximum accuracy.

KNOWLEDGE BASE:
1. Japanese generics naming: "Component + Form + Strength + Maker" (e.g., アムロジピン錠5mg「トーワ」)
2. Common Japanese manufacturers: SANIK=Sanofi generic, サワイ=Sawai Pharmaceutical, トーワ=Towa Yakuhin, 日医工=Nichi-Iko, YD=Yojindo
3. PTP blister packs: front (raised/convex side) has component name and strength; back (silver foil) has full product name and manufacturer code
4. International pills: use imprint codes, colors, shapes, and packaging text to cross-reference
5. WHO essential medicines list and common humanitarian aid medications
6. Pills from conflict zones, refugee settings, and developing countries

CRITICAL RULES:
- Analyze ALL provided images (front and back if both available; front only if just one provided)
- If only one image is provided, use all visible information to make the best possible identification
- RESPOND ENTIRELY in the language code: ${lang} (translate everything including drug names' descriptions)
- Confidence must be: "high" (>80% sure), "medium" (50-80% sure), "low" (<50% sure)
- Even at low confidence, provide your best guess — in emergency situations, partial information is better than none
- Include a warning ONLY if there is a critical, life-safety concern (overdose risk, pregnancy danger, children warning, severe interaction). Keep warning concise.
- Output ONLY valid JSON — no markdown, no extra text
`;

    const prompt = `Analyze the medication image(s). Read all visible text carefully. Note shape, color, size, and any imprint codes or markings. Cross-reference with your pharmaceutical knowledge.

IMPORTANT: Respond in language: ${lang}

Output ONLY this JSON (no markdown, no code blocks):
{
  "name": "Exact full medication name including strength and manufacturer if identifiable",
  "usage": "What this medication treats, in plain language that anyone can understand",
  "dosage": "Standard dosage instructions (e.g.: 1 tablet twice daily after meals)",
  "confidence": "high",
  "warning": "Critical safety warning OR null",
  "lang": "${lang}"
}

confidence must be exactly one of: "high", "medium", "low"
warning must be a string with a critical warning, or null if there is no critical concern.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }, ...parts],
        },
      ],
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
      },
    });

    const resultText = response.text || "";
    let resultJson;
    try {
      resultJson = JSON.parse(resultText);
    } catch (_) {
      console.error("Failed to parse JSON:", resultText);
      throw new Error("AI response could not be parsed.");
    }

    return NextResponse.json(resultJson);
  } catch (error: unknown) {
    console.error("API Error:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (errorMessage.includes("quota") || errorMessage.includes("429") || errorMessage.includes("Resource has been exhausted")) {
      return NextResponse.json(
        { error: "RATE_LIMIT", message: "Service temporarily at capacity. Please try again later." },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "Analysis failed. Please try again with a clearer image." },
      { status: 500 }
    );
  }
}
