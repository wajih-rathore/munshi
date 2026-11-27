# Judge Q&A: 15 hard questions

2 minutes of Q&A means 3 or 4 of these will be asked. Answers are 3 to 5 sentences and say what we have and have not verified. Doc references are to files in `docs/`. Where an answer contains "we did not test", say it; judges reward that more than a bluff.

---

**1. Why not just use TalkBack?**
TalkBack reads what is on a screen to someone who can read it back and navigate it. Verbi is not a screen reader: it is a voice-first surface inside the bank app that also reads paper bills, notes and QR codes with spoken camera guidance, and it protects the payment (fingerprint bound to payee and amount, Family Guard). People who cannot read well or are elderly are a large group who need more than screen reading (37% of people aged 10+ cannot read, Economic Survey 2025-26). Honest limit: we have not audited how well real bank apps work with TalkBack, so we do not claim they fail.

**2. Can't Google Assistant or Gemini do this?**
General assistants can take a voice command, but our design depends on things an assistant outside the bank does not do: a bank-issued passkey signature tied to the exact payee and amount, a guardian alert before a risky transfer, and camera guidance inside the app. We did not test Google's assistants on payments, so our argument is architectural, not a feature comparison. The assistant being good at speech helps us: we use cloud speech models too. Voice is the interface; the guard is the product.

**3. Who pays?**
Banks and wallets license Verbi as an accessibility and security module (SDK or white-label). The regulator already creates the demand: SBP CPD Circular 6 of 2014 makes accessibility obligatory for visually impaired customers; BC&CPD Circular 5 of 2021, Annexure-E, says banks "shall device alternate methods of user authentication/password verification" for blind customers, and BPRD 2025 C4 section 3.3.1 carries it forward (all PRIMARY, `03`). Honest limit: no bank has committed, and `03` found thin evidence for a named bank SDK programme. Fraud adds pressure: 4,615 fraud complaints to the Banking Mohtasib in 2025, up from 4,171 (SECONDARY).

**4. What if the voice is cloned?**
A cloned voice can say "send 50k", and it stops. Voice only proposes. Money moves only after hold-to-confirm and a passkey signature from the phone's fingerprint, bound to the payee and amount, single-use, 60 s expiry. We show it live in the red-team console. Known limit: the authenticator signs a hash and does not display the amount, so a compromised client could show one thing and sign another; Secure Payment Confirmation would close that and is not built yet (`04`, result 1). Our test ran in a virtual authenticator, 8/8 checks; a real-fingerprint test on a real phone is still pending.

**5. Is this legal without a licence?**
We do not move money. The ledger in the demo is simulated because only licensed institutions can (Raast is open to banks, MFBs, EMIs, PSOs and PSPs; no public API). The production path is a licensed bank, wallet or PSP using Verbi as a vendor module under SBP's outsourcing framework (BPRD C6 2019, per `03`). A PSO/PSP licence needs about PKR 200M (SECONDARY, indicative). We plan to apply to the SBP Regulatory Sandbox cohort 2, applications by 30 Nov 2026 (SECONDARY; confirm on sbp.org.pk). This is our reading of the sources, not legal advice.

**6. Does it work in Urdu?**
Not yet in the demo: English first. Urdu is feasible and cheap on the output side: Android Chrome lists an `ur_PK` text-to-speech voice (`04`; we have not heard how good it sounds). On the input side our test of Whisper large-v3-turbo scored 24.8% WER on 20 Urdu utterances and was weakest on amounts and names, so a production route would use a stronger cloud model (`03`, `04`). Punjabi speech recognition is poor in the evidence we found, so we skipped it. We know this weakens the "Urdu" in Track 5; we state it rather than hide it.

**7. What about the privacy of audio sent to Groq?**
By design the bank server never receives audio or transcripts. The one exception is the `/api/stt` fallback, used only when browser speech recognition is unavailable; it sends audio to Groq Whisper and the route must not store anything (`07`, rule 5). The browser's own speech recognition has its own provider, which we also do not control. We have not verified Groq's data-retention terms, so we do not claim zero retention. For production, the bank chooses the speech provider (in-region or on-device) because Verbi is a module in its app. The "what the bank received" panel shows only structured fields.

**8. How do you know blind users want this?**
We do not yet: we have not tested with blind or low-vision users. The evidence we have is need and regulation, not user research: 4.3M with seeing difficulty (Census 2023), 37% who cannot read, and SBP requiring accessible banking. Our blindfolded teammate on stage is a demonstration, not a user study, and we say so. Next step, named in the deck: sessions with blind and elderly users through a community organisation. Their feedback decides what stays.

**9. Your 27% of adults banked contradicts SBP's 69%.**
They measure different things. 27.3% (11.9% of women) is the World Bank Findex 2025 survey figure for adults with an account, data for 2024 (PRIMARY). SBP's 69% (Dec 2025, target 75% by 2028) is an administrative "financial access" count that is not comparable with Findex (SECONDARY). We use Findex for the hook because it is a survey of adults with a gender split, and we show the SBP figure next to it so nobody feels ambushed.

**10. Is it real or a mock?**
Everything is real except the settlement ledger. Real: speech and AI understanding, camera guidance on real paper bills, real notes, QR decoding per the SBP standard, real passkeys, real guardian alerts on a second phone. Simulated: balances, payees and transfers in our fictional Sahulat Bank, and bill settlement (using Kuickpay's real API shapes). Two caveats: our QR parser has been tested on our own test codes, not on a QR issued by a real bank app, and camera guidance was tested on synthetic bills with real-photo noise still untested (`04`).

**11. What if it mishears an amount or a name?**
That is the biggest risk and we designed around it. A deterministic resolver, not the model, normalises amounts and matches names; ambiguity becomes a question ("Ali Khan or Ali Raza?"), never a guess; the payment is read back and needs a hold plus fingerprint; new payees trigger extra checks. Our own tests found numbers and names are the weak spot for free speech tools (`04`, result 3), and microphone recognition has not been tested on a real phone yet. So the read-back is what protects the user, not the recogniser.

**12. Does it work on a cheap phone, in a noisy shop, or offline?**
We do not know yet. We tested on an emulated Android 14 phone with Chrome 113 (no audio, no real microphone or fingerprint) and on a desktop browser (`04`). Device tests on real low-end phones are pending. It needs a data connection for the AI calls, and speech recognition relies on the browser. What we can say: it is a PWA using standard browser APIs (speech synthesis, `BarcodeDetector`, WebAuthn), so no app-store install is needed.

**13. Isn't Family Guard paternalistic? What if the guardian doesn't answer?**
It is opt-in at onboarding (the guardian is added by the user) and triggers only on risk: a new payee, a large amount, scam phrases, or a recent call. The user can cancel at any time; the guardian can Call, Block or Allow. The privacy trade is real: the guardian learns about risky attempts, not everyday spending. The no-response case is a design decision we have not finalised in the docs: the app shows "Waiting for your guardian" with a countdown. Our intended safe default is that an unanswered request does not send the money; we should confirm that before the finale.

**14. Seeing AI, Envision and others already exist.**
They do, and they are good at reading the world to blind users. Per our research they are closed apps and no open-source tool offers spoken framing guidance (`03`, §4). We did not test them for payments and we will not claim they lack it. Verbi's position is different: a module a bank embeds, which adds the guard (passkey bound to the payment, Family Guard) and a bank-side audit panel, not a general-purpose reader.

**15. What stops a bank building this itself?**
Nothing stops them, and the SBP circulars suggest they have not done it fully (the circulars require "alternate methods of user authentication" and accessible apps, but we have not audited which banks comply). We have not surveyed how banks decide build versus buy, so we do not claim they will not. Our offer is one maintained module for many banks, with the hard parts already built (guided camera, bound passkey, guardian flow, red-team console). Our moat today is execution speed and depth, not a patent. We would rather a bank adopt the pattern than ignore the problem.

---

## Numbers to have ready (all from `03-research.md`)

| Figure | Source | Type |
|---|---|---|
| 27.3% adults, 11.9% women, 42.3% men with an account | World Bank Findex 2025 | PRIMARY |
| 4,314,433 seeing difficulty; 13,516,434 aged 60+ | Census 2023 (PBS tables 16, 5) | PRIMARY |
| Literacy 63% (female 54%, rural female 44%) | Economic Survey 2025-26 | PRIMARY/SECONDARY summary |
| 69% SBP financial access (Dec 2025) | tresmark.com | SECONDARY, not comparable with Findex |
| 4,615 Mohtasib fraud complaints (4,171 in 2024) | nation.com.pk | SECONDARY |
| 81,996 NCCIA financial-fraud complaints of 150,542 | nation.com.pk | SECONDARY, conflicting source exists |
| 99.1M branchless-banking app users; 30.4M bank-app users | profit.pakistantoday.com.pk (cites SBP) | SECONDARY |
| Passkey binding 8/8; Urdu STT 24.8% WER; guidance 24 ms/frame | our spikes, `04` | Our tests, small samples |
