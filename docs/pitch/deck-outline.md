# Deck outline (10 slides)

Format reminder (`docs/00-hackathon-context.md`): PDF or PPTX, 5-minute live pitch plus 2 minutes of jury Q&A. The live demo in `demo-script.md` fills the whole 5 minutes, so only slides 2, 5 and 8 are on screen during the pitch. The rest are for the submission and for Q&A. If the pitch must include slides 3-4, shorten demo beat 3.

Source labels: **PRIMARY** = official data or docs. **SECONDARY** = news or vendor sources. `docs/03-research.md` says most figures were read as search excerpts, so re-read each against its source before it goes on a slide. "Derived" means we subtracted from a published figure.

---

## 1. Verbi: banking for the people banking apps forgot
- A voice-and-camera money companion that listens, sees and protects.
- Banks and wallets license it as a module inside their app.
- Demoed inside "Sahulat Bank", our fictional reference bank.

**Notes (15 s):** Name, team, track. State the one line once. Do not read the stats here.
**Track:** register under whichever track the team entered (still unknown in `docs/02`): Track 5 (Urdu & Regional Tech) or Track 3 (FinTech & Financial Inclusion).

## 2. Most people with the least access are the ones banking apps assume can read a screen
- Only **27.3%** of adults in Pakistan have an account; only **11.9% of women** (men 42.3%).
- **37%** of people aged 10+ cannot read; 46% of women, 56% of rural women.
- **4.3 million** people have difficulty seeing; **13.5 million** are 60 or older.

**Sources:**
- 27.3 / 11.9 / 42.3%: World Bank Findex 2025 (data for 2024), via World Bank API indicators FX.OWN.TOTL.ZS, .FE.ZS, .MA.ZS. PRIMARY.
- 37 / 46 / 56%: derived from literacy 63% (10+), female 54%, rural female 44%, Pakistan Economic Survey 2025-26 (summary at prac.org.pk). PRIMARY/SECONDARY summary.
- 4,314,433 seeing difficulty (functional limitation), 13,516,434 aged 60+: Census 2023 (PBS tables 16 and 5). PRIMARY. The 4.3M counts "difficulty seeing", not blindness. The blind-specific estimate is about 1.7M (0.71%), IAPB Vision Atlas via Seva fact sheet. SECONDARY.

**Notes (this slide is on screen for demo beat 1, 30 s):** Say the Findex line out loud. **Pre-empt the objection:** SBP's own "financial access" measure says 69% (Dec 2025, target 75% by 2028). That is an administrative count, not a survey of adults, so the two are not comparable (SECONDARY, tresmark.com). The groups overlap, so do not add the 4.3M, 13.5M and 37% together.

## 3. Who it is for
- **Blind and low-vision customers:** paying a bill today usually means asking someone else.
- **People who cannot read well, and elderly customers:** a speaking, camera-reading banking surface.
- **Their families:** Family Guard puts a son or daughter in the loop on risky transfers.

**Notes (20 s):** Persona: Nasreen Akhtar (Ammi), with her son Hamza as guardian. The "a blind person hands a stranger their PIN" hook has no source in `docs/03`: tell it as a scenario or replace it with a real quote before Dec 2. We have not yet tested with blind users (see `judge-qa.md` Q8). Say who is *in* the room (blindfolded teammate) so nobody thinks that is a user study.

## 4. One product, four pillars
- **Speak:** "send five thousand to Ali"; repair dialogues ("Ali Khan or Ali Raza?"); spoken answers.
- **See:** the camera guides you ("move left... hold still... captured"), reads paper bills, identifies notes, reads Raast and merchant QR codes aloud.
- **Guard and Private:** the fingerprint signs the exact payee and amount; Family Guard alerts a guardian; sensitive details go only to the earphone, the screen stays black.

**Notes (20 s):** Spoken framing guidance is the new part: no open-source tool does it, only closed apps (Seeing AI, Envision, Ally, Google Guided Frame), per `docs/03` §4. Our spike measured 24 ms median per frame at 360x480 on synthetic bills; real-photo noise is untested (`docs/04`, result 4). Screenshot: A1 bank home with the "Verbi: talk to your bank" button, B2 black screen, C1 guardian alert.

## 5. Live demo
- Paper bill, a rupee note, a QR code.
- A scam call and a guardian's phone.
- Three attacks that fail.

**Notes (4 min):** Run `demo-script.md`. Leave this slide up only while switching devices. Backup: the recorded video.

## 6. How it works: voice proposes, the fingerprint decides
- **Voice expresses intent and never authorises.** Money moves only after hold-to-confirm and a passkey signature bound to the exact payee and amount (SHA-256 of payee, name, amount, currency, nonce, expiry; single use; 60 s expiry).
- **AI output is never trusted:** the model returns structured JSON, validated by a schema, then deterministic code matches payees and amounts. Ambiguity becomes a question, not a guess.
- **Outside text is data:** memos, SMS and QR names are read as quotes, never obeyed.

**Sources (our own tests, `docs/04`):** the passkey binding spike passed 8/8 (happy path; amount tampered, payee swapped, replay, cross-intent replay, expired and no user verification all rejected). It ran against a mock bank with a virtual authenticator in headless Chromium, not a real phone fingerprint.
**Notes:** Name the known limit: the authenticator signs a hash and never displays the amount, so a compromised client could show one thing and sign another. Secure Payment Confirmation (browser-rendered payee and amount) closes that gap; it is not built yet. Show the "what the bank received" panel: structured fields only, "Audio received: none" (the `/api/stt` fallback path is the one exception, `docs/07`).

## 7. Everything is real except the ledger
- **Real:** voice and AI understanding, camera guidance on real paper bills, real rupee notes, real Raast and merchant QR codes decoded per the SBP standard, real passkeys, real guardian alerts on a second phone.
- **Simulated:** the bank ledger (balances, payees, transfers) and bill settlement. Bill requests use Kuickpay's real API shapes ("Kuickpay-ready").
- **Why:** no Pakistani bank offers public consumer APIs, Raast is open only to licensed entities, and a payment-institution licence needs about PKR 200M.

**Sources:** table in `docs/06-app-structure.md`. "No public Raast API": sbp.org.pk/psd/2025/C1.htm, as cited in `docs/03` §5. The PKR 200M minimum capital is secondary and indicative (`docs/03` §5). The QR codes we show are our own test codes; decoding against bank-issued QR codes is untested (`docs/04`).
**Notes:** The pitch line: "Sahulat Bank is our reference bank. Verbi is the product, a module any bank drops into its app."

## 8. Who pays: banks, because the regulator already requires it
- **SBP CPD Circular 6 of 2014:** banks and MFBs must make services accessible, especially for blind and visually impaired people.
- **SBP BC&CPD Circular 5 of 2021, Annexure-E:** banks "shall device alternate methods of user authentication/password verification" for blind customers. That is passkey plus hold-to-approve. Carried forward in BPRD 2025 C4, section 3.3.1.
- **Fraud pressure:** the Banking Mohtasib logged 4,615 fraud complaints in 2025 (4,171 in 2024).

**Sources:** circulars are PRIMARY: sbp.org.pk/circulars/cpd-circular-no-6-of-2014; sbp.org.pk/cpd/2021/C5.htm; BCCPD-2021-C5-Annexure-E.pdf; BPRD-2025-C4-BCFRF.pdf. Mohtasib figures: nation.com.pk, 13 May 2026, SECONDARY. Optional supporting numbers, all SECONDARY: NCCIA 81,996 financial-fraud complaints of 150,542 in 2025 (a different source conflicts, so quote "about 82k" only with that caveat); FY26 digital payments 13.2B transactions (+65%), 99.1M branchless-banking app users and 30.4M bank-app users (profit.pakistantoday.com.pk, citing SBP).
**Notes (this slide is on screen for demo beat 6):** Business model: banks and wallets license Verbi as an SDK or white-label module. Be honest: no bank has committed, and `docs/03` found thin evidence for a named bank SDK programme. The production path is a partnership with a licensed bank, wallet or PSP. The SBP Regulatory Sandbox cohort 2 (theme: AI in financial services) closes **30 Nov 2026** (SECONDARY, nextwallet.money; confirm on sbp.org.pk). Say "we have applied" only if the application was actually sent.

## 9. What is next
- **Apply to the SBP Regulatory Sandbox** and find one licensed partner (bank, wallet or PSP) for a real `BankAdapter`.
- **Real-phone and real-user tests:** microphone, fingerprint, low-end devices, and sessions with blind and elderly users (none done yet).
- **Urdu:** Android's on-device `ur_PK` voice exists; speech input via a cloud model. Punjabi is skipped (poor Shahmukhi speech recognition, `docs/03` §3).

**Sources:** Urdu voice listed in emulator Chrome (`docs/04`, result 2; audible quality unverified). Whisper large-v3-turbo scored 24.8% WER on 20 FLEURS Urdu utterances in our test (`docs/04`, result 3), weakest on amounts and names.
**Notes:** Mention Kuickpay Bill Initiator sandbox and the JazzCash, Easypaisa and Zindigi sandboxes as the next real integrations (credentials needed). The SBP draft Open Banking Regulations (30 Oct 2026) cover business payments only, so they do not help consumer P2P yet.

## 10. Team and ask
- Team: [names, universities, roles: fill in before submission].
- We want: a pilot conversation with one bank or wallet, and an introduction to a blind-community organisation for testing.
- Repo, live link and video are on this slide.

**Notes:** All members must be enrolled students (rulebook). AI coding assistants and every external API and library are disclosed in the README (rulebook requirement). Close on the line: "Everything else you just saw is real."
