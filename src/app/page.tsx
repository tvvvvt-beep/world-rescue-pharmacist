"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import styles from "./page.module.css";

type CaptureState = "INIT" | "CAPTURE_FRONT" | "CAPTURE_BACK" | "ANALYZING" | "RESULT" | "ERROR";

type DrugResult = {
  name: string;
  usage: string;
  dosage?: string;
  confidence?: "high" | "medium" | "low";
  warning?: string | null;
  lang?: string;
};

// ─── Translations ────────────────────────────────────────────────────────────
const T: Record<string, Record<string, string>> = {
  title: {
    ja: "お薬パシャッ！", en: "MedSnap", ar: "MedSnap",
    es: "MedSnap", fr: "MedSnap", zh: "MedSnap",
  },
  subtitle: {
    ja: "薬の写真を撮るだけ。AIが教えてくれる。",
    en: "Snap a photo. AI identifies your medication.",
    ar: "التقط صورة. الذكاء الاصطناعي يحدد دوائك.",
    es: "Toma una foto. La IA identifica tu medicamento.",
    fr: "Prenez une photo. L'IA identifie votre médicament.",
    zh: "拍张照片。AI识别您的药物。",
  },
  start: {
    ja: "撮影をはじめる", en: "Start Scanning",
    ar: "ابدأ المسح", es: "Empezar escaneo",
    fr: "Commencer", zh: "开始扫描",
  },
  captureFront: {
    ja: "① お薬の表面を撮影", en: "① Capture the FRONT",
    ar: "① التقط الجهة الأمامية", es: "① Capturar el FRENTE",
    fr: "① Photographier le RECTO", zh: "① 拍摄正面",
  },
  captureBack: {
    ja: "② お薬の裏面を撮影", en: "② Capture the BACK",
    ar: "② التقط الجهة الخلفية", es: "② Capturar el DORSO",
    fr: "② Photographier le VERSO", zh: "② 拍摄背面",
  },
  skipBack: {
    ja: "裏面をスキップして解析する",
    en: "Skip & analyze with front only",
    ar: "تخطَّ وحلِّل بالصورة الأمامية فقط",
    es: "Omitir y analizar sólo el frente",
    fr: "Passer et analyser avec le recto seulement",
    zh: "跳过并仅用正面分析",
  },
  retakeFront: {
    ja: "表面からやり直す", en: "Retake front",
    ar: "أعِد التقاط الأمامية", es: "Rehacer frente",
    fr: "Reprendre le recto", zh: "重拍正面",
  },
  analyzing: {
    ja: "AIが解析中...", en: "AI is analyzing...",
    ar: "الذكاء الاصطناعي يحلل...", es: "IA analizando...",
    fr: "L'IA analyse...", zh: "AI正在分析...",
  },
  usageLabel: {
    ja: "用途・効能", en: "Usage / Effects",
    ar: "الاستخدام / التأثيرات", es: "Uso / Efectos",
    fr: "Usage / Effets", zh: "用途 / 功效",
  },
  dosageLabel: {
    ja: "飲み方の目安", en: "Dosage Guide",
    ar: "دليل الجرعة", es: "Guía de dosificación",
    fr: "Guide de dosage", zh: "用量指南",
  },
  warningLabel: {
    ja: "⚠️ 警告", en: "⚠️ Warning",
    ar: "⚠️ تحذير", es: "⚠️ Advertencia",
    fr: "⚠️ Avertissement", zh: "⚠️ 警告",
  },
  disclaimer: {
    ja: "※ この情報はAIによる参考情報です。必ず医師・薬剤師にご確認ください。",
    en: "⚕ AI-generated information only. Always consult a medical professional.",
    ar: "⚕ معلومات ذكاء اصطناعي فقط. استشر دائمًا متخصصًا طبيًا.",
    es: "⚕ Solo información generada por IA. Consulte siempre a un profesional médico.",
    fr: "⚕ Information générée par l'IA uniquement. Consultez toujours un professionnel de santé.",
    zh: "⚕ 仅供AI参考。请务必咨询医疗专业人员。",
  },
  another: {
    ja: "別の薬を判定する", en: "Scan another medication",
    ar: "فحص دواء آخر", es: "Escanear otro medicamento",
    fr: "Scanner un autre médicament", zh: "扫描另一种药物",
  },
  retry: {
    ja: "最初からやり直す", en: "Try again",
    ar: "حاول مجددًا", es: "Intentar de nuevo",
    fr: "Réessayer", zh: "重试",
  },
  rateLimitMsg: {
    ja: "本日の利用上限に達しました。明日またお試しください。",
    en: "Daily limit reached. Please try again tomorrow.",
    ar: "تم الوصول إلى الحد اليومي. يرجى المحاولة غدًا.",
    es: "Límite diario alcanzado. Inténtelo mañana.",
    fr: "Limite quotidienne atteinte. Réessayez demain.",
    zh: "已达每日限额。请明天再试。",
  },
  front: { ja: "表面", en: "Front", ar: "أمامي", es: "Frente", fr: "Recto", zh: "正面" },
  back: { ja: "裏面", en: "Back", ar: "خلفي", es: "Dorso", fr: "Verso", zh: "背面" },
  conf_high: {
    ja: "確信度: 高", en: "Confidence: High",
    ar: "الثقة: عالية", es: "Confianza: Alta",
    fr: "Confiance: Haute", zh: "置信度: 高",
  },
  conf_medium: {
    ja: "確信度: 中", en: "Confidence: Medium",
    ar: "الثقة: متوسطة", es: "Confianza: Media",
    fr: "Confiance: Moyenne", zh: "置信度: 中",
  },
  conf_low: {
    ja: "確信度: 低（要確認）", en: "Confidence: Low — verify!",
    ar: "الثقة: منخفضة — تحقق!", es: "Confianza: Baja — ¡verificar!",
    fr: "Confiance: Faible — vérifiez!", zh: "置信度: 低 — 请核实！",
  },
};

function t(key: string, lang: string): string {
  return T[key]?.[lang] ?? T[key]?.["en"] ?? key;
}

// ─── Component ──────────────────────────────────────────────────────────────
export default function Home() {
  const [state, setState] = useState<CaptureState>("INIT");
  const [frontImage, setFrontImage] = useState<string | null>(null);
  const [backImage, setBackImage] = useState<string | null>(null);
  const [result, setResult] = useState<DrugResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isRateLimit, setIsRateLimit] = useState(false);
  const [uiLang, setUiLang] = useState("ja");

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const lang = navigator.language?.split("-")[0]?.toLowerCase() ?? "ja";
    const supported = Object.keys(T.title);
    setUiLang(supported.includes(lang) ? lang : "en");
  }, []);

  const startCamera = useCallback(async () => {
    try {
      if (streamRef.current) return;
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera error:", err);
      setErrorMsg("Camera access denied or unavailable. / カメラへのアクセスが拒否されました。");
      setState("ERROR");
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (state === "CAPTURE_FRONT" || state === "CAPTURE_BACK") {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [state, startCamera, stopCamera]);

  const captureImage = (): string | null => {
    if (!videoRef.current) return null;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.8);
  };

  const dataURLtoFile = (dataUrl: string, filename: string): File => {
    const arr = dataUrl.split(",");
    const mime = arr[0].match(/:(.*?);/)?.[1] || "image/jpeg";
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) u8arr[n] = bstr.charCodeAt(n);
    return new File([u8arr], filename, { type: mime });
  };

  const analyzeImages = async (frontDataUrl: string, backDataUrl: string | null) => {
    try {
      const formData = new FormData();
      formData.append("imageFront", dataURLtoFile(frontDataUrl, "front.jpg"));
      if (backDataUrl) {
        formData.append("imageBack", dataURLtoFile(backDataUrl, "back.jpg"));
      }

      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (response.status === 429 || data.error === "RATE_LIMIT") {
        setIsRateLimit(true);
        setErrorMsg(t("rateLimitMsg", uiLang));
        setState("ERROR");
        return;
      }

      if (!response.ok || data.error) {
        throw new Error(data.error || "Analysis failed");
      }

      setResult(data);
      setState("RESULT");
    } catch (err) {
      console.error(err);
      setErrorMsg(err instanceof Error ? err.message : "Unknown error occurred");
      setState("ERROR");
    }
  };

  const handleCapture = async () => {
    const dataUrl = captureImage();
    if (!dataUrl) return;

    if (state === "CAPTURE_FRONT") {
      setFrontImage(dataUrl);
      setState("CAPTURE_BACK");
    } else if (state === "CAPTURE_BACK") {
      setBackImage(dataUrl);
      setState("ANALYZING");
      await analyzeImages(frontImage!, dataUrl);
    }
  };

  const handleSkipBack = async () => {
    if (!frontImage) return;
    setState("ANALYZING");
    await analyzeImages(frontImage, null);
  };

  const resetAll = () => {
    setFrontImage(null);
    setBackImage(null);
    setResult(null);
    setErrorMsg(null);
    setIsRateLimit(false);
    setState("INIT");
  };

  const ConfidenceBadge = ({ conf }: { conf?: string }) => {
    if (!conf) return null;
    const map: Record<string, { key: string; cls: string }> = {
      high: { key: "conf_high", cls: styles.confHigh },
      medium: { key: "conf_medium", cls: styles.confMedium },
      low: { key: "conf_low", cls: styles.confLow },
    };
    const item = map[conf];
    if (!item) return null;
    return (
      <span className={`${styles.confidenceBadge} ${item.cls}`}>
        {t(item.key, uiLang)}
      </span>
    );
  };

  const isRtl = uiLang === "ar";

  return (
    <div className={styles.container} dir={isRtl ? "rtl" : "ltr"}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t("title", uiLang)}</h1>
        <p className={styles.subtitle}>{t("subtitle", uiLang)}</p>
      </header>

      <main className={styles.main}>

        {/* ── INIT ── */}
        {state === "INIT" && (
          <button className={styles.startButton} onClick={() => setState("CAPTURE_FRONT")}>
            <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {t("start", uiLang)}
          </button>
        )}

        {/* ── CAPTURE ── */}
        {(state === "CAPTURE_FRONT" || state === "CAPTURE_BACK") && (
          <section className={styles.cameraSection}>
            <div className={styles.capturesPreview}>
              <div className={`${styles.captureThumb} ${state === "CAPTURE_FRONT" ? styles.active : ""}`}>
                {frontImage ? <Image src={frontImage} alt="front" fill /> : null}
                <div className={styles.captureLabel}>{t("front", uiLang)}</div>
              </div>
              <div className={`${styles.captureThumb} ${state === "CAPTURE_BACK" ? styles.active : ""}`}>
                {backImage ? <Image src={backImage} alt="back" fill /> : null}
                <div className={styles.captureLabel}>{t("back", uiLang)}</div>
              </div>
            </div>

            <div className={styles.videoContainer}>
              <video ref={videoRef} autoPlay playsInline muted className={styles.videoElement} />
              <div className={styles.cameraGuideOverlay} />
            </div>

            <div className={styles.cameraControls}>
              <div className={styles.captureInfo}>
                {state === "CAPTURE_FRONT" ? t("captureFront", uiLang) : t("captureBack", uiLang)}
              </div>
              <button className={styles.captureButton} onClick={handleCapture} aria-label="Capture" />
              {state === "CAPTURE_BACK" && (
                <>
                  <button className={styles.skipButton} onClick={handleSkipBack}>
                    {t("skipBack", uiLang)}
                  </button>
                  <button className={styles.switchCameraButton}
                    onClick={() => { setFrontImage(null); setState("CAPTURE_FRONT"); }}>
                    {t("retakeFront", uiLang)}
                  </button>
                </>
              )}
            </div>
          </section>
        )}

        {/* ── ANALYZING ── */}
        {state === "ANALYZING" && (
          <section className={styles.loadingSection}>
            <div className={styles.spinner} />
            <p className={styles.loadingText}>{t("analyzing", uiLang)}</p>
          </section>
        )}

        {/* ── RESULT ── */}
        {state === "RESULT" && result && (
          <section className={styles.resultSection}>
            {result.warning && (
              <div className={styles.warningBanner}>
                <div className={styles.warningContent}>
                  <div className={styles.warningTitle}>{t("warningLabel", uiLang)}</div>
                  <p>{result.warning}</p>
                </div>
              </div>
            )}
            <div className={styles.resultCard}>
              <div className={styles.capturesPreview}>
                <div className={styles.captureThumb}>
                  {frontImage && <Image src={frontImage} alt="front" fill />}
                  <div className={styles.captureLabel}>{t("front", uiLang)}</div>
                </div>
                {backImage && (
                  <div className={styles.captureThumb}>
                    <Image src={backImage} alt="back" fill />
                    <div className={styles.captureLabel}>{t("back", uiLang)}</div>
                  </div>
                )}
              </div>
              <div className={styles.resultContent}>
                <div className={styles.nameRow}>
                  <h2 className={styles.drugName}>{result.name}</h2>
                  <ConfidenceBadge conf={result.confidence} />
                </div>
                <div className={styles.drugUsage}>
                  <div className={styles.usageLabel}>{t("usageLabel", uiLang)}</div>
                  <p>{result.usage}</p>
                </div>
                {result.dosage && (
                  <div className={styles.drugUsage}>
                    <div className={styles.usageLabel}>{t("dosageLabel", uiLang)}</div>
                    <p className={styles.dosageText}>{result.dosage}</p>
                  </div>
                )}
              </div>
              <button onClick={resetAll} className={styles.resetButton}>
                {t("another", uiLang)}
              </button>
            </div>
            <p className={styles.disclaimer}>{t("disclaimer", uiLang)}</p>
          </section>
        )}

        {/* ── ERROR ── */}
        {state === "ERROR" && (
          <section className={styles.resultSection}>
            <div className={`${styles.resultCard} ${isRateLimit ? styles.rateLimitCard : styles.errorCard}`}>
              <h2 className={styles.errorTitle}>{isRateLimit ? "🔒" : "⚠️"}</h2>
              <p className={styles.errorMsg}>{errorMsg}</p>
              <button onClick={resetAll} className={styles.resetButton}>
                {t("retry", uiLang)}
              </button>
            </div>
          </section>
        )}

      </main>
    </div>
  );
}
