# Research findings (2026-11-27)

PRIMARY means official data or docs. SECONDARY means news or vendor sources. Most of these were read as search excerpts or AI-extracted pages, so re-read any figure before it goes on a slide.

## 1. Pakistan statistics

| Stat | Value | Source | Type |
|---|---|---|---|
| Population | 240,458,089 (Census 2023) | https://pbs.gov.pk/wp-content/uploads/census_tables/tables/table_5_national.pdf | PRIMARY |
| People with a disability | 7,448,574, about 3.1% (Census 2023) | https://pbs.gov.pk/wp-content/uploads/census_tables/tables/table_16_national.pdf | PRIMARY |
| Functional limitation, any | 23,170,373, about 9.6% | same table 16 | PRIMARY |
| Seeing difficulty (functional limitation) | 4,314,433 | same table 16 | PRIMARY |
| Blind (IAPB Vision Atlas via Seva) | 0.71% blind, about 1.7M; 3.43% moderate-to-severe impairment | http://seva.org/pdf/Seva_Country_Fact_Sheets_Pakistan.pdf | SECONDARY |
| Aged 60+ | 13,516,434, about 5.6% (Census 2023) | table 5 above | PRIMARY |
| Literacy (10+) | 63% (male 73%, female 54%); rural female 44% | Pakistan Economic Survey 2025-26, https://prac.org.pk/uploads/pse-key-insights-2025-26.pdf | PRIMARY/SECONDARY summary |
| Adults with an account | **27.3%** (Findex 2025, data for 2024) | https://api.worldbank.org/v2/country/PAK/indicator/FX.OWN.TOTL.ZS?format=json&date=2011:2024 | PRIMARY |
| Women / men with an account | **11.9% / 42.3%** | World Bank API, indicators FX.OWN.TOTL.FE.ZS and .MA.ZS | PRIMARY |
| SBP "financial access" measure | 69% (Dec 2025), target 75% by 2028. This is an administrative count, not comparable with Findex | https://tresmark.com/news/financial-inclusion-soars-to-69-in-cy25-sbp | SECONDARY |
| NCCIA cybercrime complaints 2025 | 150,542 total, 81,996 financial fraud (minister's answer in the National Assembly) | https://www.nation.com.pk/17-Jan-2026/150-000-cybercrime-complaints-reported-2025-na-told | SECONDARY. A different source gives conflicting 2025 figures |
| Banking Mohtasib 2025 | 35,130 complaints; 4,615 fraud (up from 4,171 in 2024); 5,345 digital banking; Rs 1.87B relief | https://nation.com.pk/13-May-2026/banking-mohtasib-provides-relief-rs1-87b-banking-customers-2025 | SECONDARY |
| Digital payments FY26 | 13.2B transactions (+65%); branchless-banking app users 99.1M; bank-app users 30.4M | https://profit.pakistantoday.com.pk/2026/10/07/pakistans-digital-payments-surge-65percent-to-132-billion-transactions-in-fy26 | SECONDARY (cites SBP) |
| Telecom | 207.22M subscriptions, 160.9M broadband (Mar 2026) | https://finance.gov.pk/survey/chapter_26/15_Information_Technology.pdf | PRIMARY |
| BISP | Official SMS comes only from 8171; 2.25M fake beneficiaries removed | https://nation.com.pk/24-Oct-2026/bisp-removes-2-25-million-fake-beneficiaries | SECONDARY |

Not confirmed: Raast volume figures (2.76B transactions and 49.2M IDs in FY26, snippet only), SBP fraud-loss amounts, BISP scam counts.

## 2. SBP regulations on accessible banking
- **CPD Circular 6 of 2014:** it is obligatory for banks and MFBs to make services accessible, especially for visually impaired and blind people. It also requires talking ATMs. https://www.sbp.org.pk/circulars/cpd-circular-no-6-of-2014
- **BC&CPD Circular 5 of 2021, Policy for Financial Inclusion of PWDs:** a board-approved policy and strategy is required. https://www.sbp.org.pk/cpd/2021/C5.htm
  - **Annexure-E:** banks are "encouraged to develop web, desktop and mobile applications accessible to visually impaired/blind customers as per internationally recognized accessibility standards", and "shall device alternate methods of user authentication/password verification". https://www.sbp.org.pk/assets/documents/circulars/BCCPD-2021-C5-Annexure-E.pdf
- **BPRD 2025 C4, BC&FRF:** section 3.3.1 continues the PWD inclusion policy. https://www.sbp.org.pk/assets/documents/circulars/BPRD-2025-C4-BCFRF.pdf

## 3. Speech and language feasibility (agent research, from docs; not tested)

**STT**
- **Chrome Web Speech:** `ur-PK` is in unofficial lists; no `pa` entry. Source: github.com/addpipe/web-speech-api-speechrecognition-demo (SECONDARY).
- **Google Cloud STT:** `ur-PK` on the chirp, chirp_2 and chirp_3 models. Punjabi only as `pa-Guru-IN`.
- **Gemini Live:** lists `ur` and `pa` (99 languages), supports interruption, native audio switches languages. It's a preview, and the pricing page shows it free (AI-extracted). https://ai.google.dev/gemini-api/docs/live-api/capabilities
- **Whisper large-v2 (FLEURS WER):** Urdu 22.6; Punjabi 102.4 (unusable); Sindhi 156.5; Pashto 93.7. https://arxiv.org/pdf/2212.04356
- **ElevenLabs Scribe:** Urdu in the 25-50% WER tier; Punjabi in the 10-20% tier.
- **Meta Omnilingual ASR 7B** (open, needs a GPU), character error rates: Urdu 3.5; Roman Urdu 0.8; Shahmukhi Punjabi 31.2; Gurmukhi Punjabi 4.3; Saraiki 17.0; Sindhi 6.6; Pashto 12.6. https://github.com/facebookresearch/omnilingual-asr
- **Urdu Sukhan ASR** (Whisper-turbo fine-tune): FLEURS WER 16.2. Non-commercial.

**TTS**
- **Uplift AI Orator** (Pakistani): Urdu, about 150-200 ms to first audio, streaming. Its "Punjabi" voices are Punjabi-accented Urdu. Needs Nastaliq input. Paid plan $300/month; the free tier is unclear (one snippet said 10 minutes free). https://docs.upliftai.org/orator_voices.md
- **ElevenLabs v3/v4:** `ur` and `pa`. Flash v2.5 and Multilingual v2 don't list Urdu.
- **Azure:** `ur-PK` voices Uzma and Asad. Punjabi only as `pa-IN`.
- **Google Cloud TTS:** `ur-IN` and `pa-IN` Chirp3-HD voices.
- **Gemini TTS:** no Urdu; Punjabi, Sindhi and Pashto are listed.
- **Meta MMS-TTS:** Urdu (CC-BY-NC).
- **Android Google TTS (tested, see 04): the emulator's Chrome lists an `ur_PK` voice**, plus en_US, en_GB, en_IN, hi_IN and pa_IN (Gurmukhi).

**Verdict**
- Urdu is feasible.
- Punjabi (Shahmukhi) STT is poor and its TTS unverified. The team decided to skip Punjabi.

## 4. Open-source components (agent research)

| Need | Pick | Browser? | Licence | URL |
|---|---|---|---|---|
| Urdu/English OCR in the browser | tesseract.js plus the `urd` traineddata. Naskh is OK; Nastaliq is poor (WER 0.90 to 1.57, arXiv 2505.13943) | yes | Apache-2.0 | https://github.com/naptha/tesseract.js |
| OCR on a server | PaddleOCR (`ur`), EasyOCR (`ur`) | no | Apache-2.0 | github.com/PaddlePaddle/PaddleOCR, github.com/JaidedAI/EasyOCR |
| Document corners | jscanify (opencv.js) | yes | MIT | https://github.com/puffinsoft/jscanify |
| Spoken framing guidance | **None open source.** Only closed apps: Seeing AI, Envision, Ally, Google Guided Frame | (none) | (none) | Build it ourselves |
| PKR notes | Kaggle "pakistani original currency" (all 7 denominations, about 1,456 images, CC0); Roboflow UCP set (CC BY 4.0, no 500 or 5000) | dataset | (see left) | https://www.kaggle.com/datasets/mouzanraza/pakistani-original-currency |
| Passkeys | SimpleWebAuthn 14.x, custom challenges | yes and Node | MIT | https://simplewebauthn.dev/docs/13.3.x/advanced/server/custom-challenges |
| Secure Payment Confirmation | Chrome on Android and desktop; shows payee and amount in browser UI | Chrome | (none) | https://developer.chrome.com/docs/payments/secure-payment-confirmation |
| Urdu numbers and Roman Urdu | urdu-text-utils (tiny, verify), urdu-number-words | JS | MIT | github.com/Zaid-maker/urdu-text-utils |
| Scam SMS data | Zenodo Roman-Urdu phishing (1,000 messages); rafiyz/Spam-SMS (5,617 Pakistani SMS) | data | unclear | https://zenodo.org/records/21810885 |
| Voice activity detection | @ricky0123/vad-web (Silero) | yes | ISC/MIT | https://github.com/ricky0123/vad |
| QR in the browser | Native `BarcodeDetector` with qr_code (**tested in emulator Chrome**) | yes | (none) | (none) |

## 5. Pakistani banking integration (agent research)

| Option | Access | Sandbox | Verbi use | Source |
|---|---|---|---|---|
| Raast direct (P2P, P2M, R2P, aliases) | Banks, MFBs, EMIs, PSOs and PSPs only; **no public API** | no | none directly | https://www.sbp.org.pk/psd/2025/C1.htm |
| Raast via Safepay "raastwire" | Businesses onboarded by Safepay (KYB) | yes | Merchant QR and R2P collection | https://safepay.mintlify.app/guides/raast-integration-journey |
| **Raast QR standard** | Public (SBP DI&SD CL1 of 2022, Annexure-I) | n/a | **Scan merchant and P2P QR and speak the payee and amount** | https://www.sbp.org.pk/disd/2022/CL1.htm |
| Raast P2P QR libraries | Open source: `umairrafi/pakpay-qr`, `realrashid/raast-qr` (unofficial) | n/a | Generate or parse P2P QR from an IBAN; not verified with bank apps | GitHub |
| 1LINK OpenAPI (1BILL, Title Fetch, IBFT) | Member banks | yes (sandbox.1link.net.pk) | Bill pay and title lookup via a partner bank | https://sandbox.1link.net.pk/uat-1link/sandbox/product/9125 |
| **Kuickpay Bill Initiator API** | Credentials from business.kuickpay.com | yes | GetBillers, BillInquiryV3, BillPaymentV3 by consumer number | https://developers.kuickpay.com/docs/bill-initiators |
| JazzCash | Merchants | yes | Wallet or card collection | https://sandbox.jazzcash.com.pk/SandboxDocumentation/v4.2 |
| Easypaisa | Developer self-registration for the sandbox | yes (old snapshots) | Collection and wallet | https://sandbox-developer.easypaisa.com.pk/getting-started |
| JS Bank / Zindigi Z-Connect | Developer signup | yes | Wallet and account APIs | https://developer.jsbl.com |
| HBL, UBL, Meezan, MCB, Alfalah, Faysal, NayaPay, SadaPay | **No public developer portal found** | (none) | (none) | (none) |
| SBP **draft** Open Banking Regulations (30 Oct 2026) | Authorised third-party providers | Required in the process | Account information and payment initiation, but payment initiation covers only B2B, C2B and own-account (no consumer P2P). Consent needs NADRA biometric plus a bank OTP plus a PIN | https://www.sbp.org.pk/assets/document/Open_Banking_Regulations_for_Public_Consulatation_Draft.pdf |
| **SBP Regulatory Sandbox cohort 2** | Startups and others; email application **by Nov 30, 2026**; themes include AI in financial services | yes | A legal testing route | https://nextwallet.money/sbp-invites-fintechs-to-test-payment-innovations-under-regulatory-sandbox-with-applications-open-until-november-30 (SECONDARY; confirm on sbp.org.pk) |

**Licensing:** a PSO/PSP licence needs about PKR 200M minimum capital (secondary, indicative). A vendor inside a bank's app falls under SBP's outsourcing framework (BPRD C6 2019). The EMI outsourcing definition excludes software purchase.

**Bottom line:** the realistic production path is **partnering with a licensed bank, wallet or PSP**. The evidence for a named "bank SDK programme" is thin.
