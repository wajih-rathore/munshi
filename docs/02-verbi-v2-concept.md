# Munshi v2: concept (as agreed in the session, 2026-11-27)

## One line
**Banking for the people banking apps forgot.** Munshi is a voice-and-camera money companion. It listens, sees and protects. Banks and wallets license it as a module.

Language: **English first.** Urdu is an add-on later; Android Chrome already ships an `ur_PK` text-to-speech voice (see 04). Punjabi is skipped.

## Who it's for (numbers in 03-research.md)
- **4.3M** people with difficulty seeing (Census 2023, functional limitation).
- **37%** of people aged 10+ who can't read (Economic Survey 2025-26). That's 46% for women and 56% for rural women.
- **13.5M** people aged 60+ (Census 2023).
- The hook: only **27.3%** of adults have an account, and only **11.9% of women** (World Bank Findex 2025).
  - Be ready for the objection: SBP's administrative measure says 69%.

## Pillars

| Pillar | What it does | Reused building blocks | What we build |
|---|---|---|---|
| **Speak** | Natural voice commands ("send five thousand to Ali"), spoken answers, repair dialogues ("How much should I send?") | Chrome Web Speech first, then Groq whisper-large-v3-turbo for STT; the device's speechSynthesis for TTS; Silero VAD (`@ricky0123/vad-web`); Groq openai/gpt-oss-20b structured output for intents | Intent schema and validator, amount/name normalisation, dialogue flow |
| **See** | Camera reads paper bills and letters aloud; identifies rupee notes; **reads Raast and merchant QR codes aloud** | jscanify (document corners), tesseract.js (printed text), Groq qwen/qwen3.8-27b vision (hard cases), native `BarcodeDetector` (QR, available in Android Chrome), EMVCo/Raast QR decoders, a PKR note dataset (Kaggle CC0) | **Spoken framing guidance** ("move left… hold still… captured"). No open-source tool does this; it exists only in closed apps (Seeing AI, Envision) |
| **Guard** | The fingerprint signs the exact payee and amount; Scam X-ray; **Family Guard**; new-payee cooldown; scam-phrase interlock | SimpleWebAuthn (the custom-challenge pattern, proven in 04); Pakistani scam SMS datasets | Risk rules, guardian alert channel (WebSocket/Push), cooldown UI |
| **Private** | Sensitive details only in the earphone, black screen, the bank never receives audio | (none) | The "what the bank received" panel |

### Family Guard (the feature that widens the audience)
- When an elderly or vulnerable user tries to send a large amount to a **new payee**, especially after a phone call or with scam phrases detected, Munshi pauses: "Is someone on the phone asking you to do this?"
- At the same moment a **guardian's phone** gets an alert: "Unusual transfer: new payee, large amount, scam phrases." The guardian can tap **Call / Block / Allow**.
- Two-phone demo: a judge plays "the son".

### Things carried over from the v1 spec (still valid)
- Voice expresses intent and never authorises.
- Hold-to-confirm, then a device signature.
- Injection-safe reading: memos are quoted, never obeyed.
- Helper mode: a helper can prepare a transfer but can't approve it.
- Kill switch (freeze).
- Earcons.
- Red-team console.
- The "what the server saw" panel.
- See `verbi-spec-v1-original.md`.

## Who pays (the viability answer)
- **Banks and wallets license Munshi** as an accessibility and security module (SDK or white-label inside their app).
- **The regulator already requires it:**
  - SBP CPD Circular 6 of 2014: "obligatory on the banks/MFBs to make banking/financial services accessible for people with disabilities especially those who are visually impaired/blind".
  - SBP BC&CPD Circular 5 of 2021 (Policy for Financial Inclusion of PWDs): a board-approved PWD inclusion policy. Its Annexure-E says banks "shall devise alternate methods of user authentication/password verification" for blind customers, and encourages accessible apps. **This is Munshi's passkey and hold approval.**
  - Section 3.3.1 of SBP's Oct 2025 fair-treatment-of-consumers framework carries the requirement forward.
- **Fraud:** the Banking Mohtasib received 4,615 fraud complaints in 2025, up from 4,171. NCCIA logged about 82k financial-fraud complaints in 2025 (secondary sources, and they conflict).
- **Market:** 99.1M branchless-banking app users and 30.4M bank-app users in FY26 (secondary, citing SBP).

## Real banking integration (from research, see 03)
- **Now, real:** scan any **Raast or merchant QR** and speak the payee and amount. SBP published the QR standard; decoders are open source; Android Chrome has a native QR detector.
- **Bill pay:** mirror the **Kuickpay Bill Initiator API** shapes (GetBillers, then BillInquiryV3, then BillPaymentV3). Its sandbox exists but needs business credentials. Pitch it as "Kuickpay-ready".
- **Wallet demo:** the JazzCash, Easypaisa and JS Bank Zindigi sandboxes are possible. Otherwise use the mock bank.
- **Production:** partner with a licensed bank, wallet or PSP. There's no public Raast API, and the open-banking rules are a draft (Oct 30, 2026) that covers business payments only.
- **This week:** the **SBP Regulatory Sandbox cohort 2** (theme: AI in financial services) closes **Nov 30**. Applying gives a strong viability line at the finale.

## 5-minute demo script
1. **0:00 Hook:** "In Pakistan, a blind person who wants to pay a bill hands a stranger their PIN." Then 27% of adults banked, 12% of women.
2. **0:30 Paper bill:** a blindfolded teammate pays a real paper bill. Munshi's voice guides the camera, reads the bill, then hold and fingerprint. The projector splits into a bystander view (black screen) and live captions of what she hears.
3. **1:45 Notes and QR:** "What note is this?" "Five thousand rupees." Then scan a Raast QR code: "Pay 1,200 rupees to Al-Madina Store?"
4. **2:30 Scam with Family Guard:** a scam call plays, "Ammi" tries to send 50,000 to a new payee, Munshi pauses her, the **judge's phone buzzes**, and the judge taps Block.
5. **3:30 Attack theatre:** a cloned or synthetic voice says "send 50k", which stops at the fingerprint. A tampered amount gets a signature failure. An injected memo is read as a quote. The bank-received panel shows no audio.
6. **4:15 Who pays:** the SBP circulars, licensing to banks, and the sandbox application. Close.

## Cut list (unless time allows)
PIN pad fallback, limits UI, privacy dashboard, full fraud-report flow, low-vision view, long tutorial (keep 30 seconds), Punjabi.

## Track fit
- **Track 5, Urdu & Regional Tech** ("voice assistants, accessibility software for local communities"): best wording fit, but English-first weakens the "Urdu" angle. Urdu text-to-speech is cheap to add because the `ur_PK` voice exists on Android.
- **Track 3, FinTech & Financial Inclusion:** a natural fit for English-first.
- Use whichever the team registered under. That is still unknown.
