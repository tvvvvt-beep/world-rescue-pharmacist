# AI Pharmacist: World Rescue Version (AI薬剤師 世界救出版)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Engine: Gemini 2.5 Flash](https://img.shields.io/badge/Engine-Gemini%202.5%20Flash-blue)](https://deepmind.google/technologies/gemini/)

## 🌍 Mission
This project was born from a personal need to identify "leftover medications" and evolved through a conversation with AI into a tool for **global humanitarian aid**. Our goal is to provide accurate medication identification in conflict zones, refugee settings, and emergency situations where medical infrastructure is limited.

「去年の残りの薬、これなんだっけ？」という個人の悩みから始まり、AIとの対話を通じて「戦場や緊急事態で命を救うツール」へと進化したプロジェクトです。

## ✨ Features
- **Visual Identification**: Identify pills/blisters via high-precision image analysis.
- **Humanitarian Focus**: Optimized for WHO Essential Medicines and common aid medications.
- **Multilingual Support**: Automatically detects and responds in the user's primary language.
- **Safety First**: Prioritizes critical warnings (pregnancy, children, overdose).
- **Graceful Inference**: Provides "best-effort" reasoning even when information is partial—crucial for emergency survival.

## 🚀 Tech Stack
- **AI**: Gemini 2.5 Flash (Google DeepMind)
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript

## 🛠 Setup
1.  **Clone the repository**:
    ```bash
    git clone https://github.com/yourusername/world-rescue-pharmacist.git
    cd world-rescue-pharmacist
    ```
2.  **Install dependencies**:
    ```bash
    npm install
    ```
3.  **Environment Variables**:
    Create a `.env.local` file and add your Gemini API Key:
    ```env
    GEMINI_API_KEY=your_key_here
    ```
4.  **Run Development Server**:
    ```bash
    npm run dev
    ```

## 🤝 Contributing
We welcome contributions from pharmacists, medical professionals, and developers worldwide.
- **Data**: Help us improve the knowledge base for medications used in specific regions.
- **Localization**: Help translate the interface into more languages.
- **Security**: Report any safety issues or identification inaccuracies.

## 📜 License
This project is licensed under the **MIT License**. We want this technology to be used as widely as possible to save lives.

---
*Created with the help of Claude + Gemini.*
