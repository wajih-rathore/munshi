# Verbi: Product Specification

**Status:** draft for a hackathon prototype. **Language:** English is the main language; Urdu is an optional extra (feature X6). **Platform:** a Progressive Web App (PWA) that runs in the phone's browser and can be installed to the home screen. **Banking:** a mock bank only (no real money, accounts or customer data).

---

## 1. Purpose and summary

Verbi is a voice-first banking assistant for blind and low-vision customers. A user can check balances, review transactions, send money and protect their account with the **screen off**, using spoken output through earphones, touch gestures and haptic feedback. Its defining promise is that **no one nearby, and no helper, ever has to hear, see or be told anything sensitive** for the user to bank independently.

The product pairs three ideas:

1. **Voice expresses intent; it never authorises.** Speech tells the assistant what the user wants. Money moves only after the user approves with a physical gesture and the phone's own secure key signs the exact payee and amount.
2. **Privacy is the default behaviour,** not a setting: sensitive details are spoken only to a connected headset, audio stays on the phone, and the server learns only structured, signed requests.
3. **Security must not be a barrier.** No CAPTCHA, no blink-based face challenge, no spoken one-time codes, and no keypad that cannot be used by touch and sound alone.

---

## 2. Problem and evidence

Evidence below is summarised from public reports and studies. Figures from advocacy sources are indicative, not verified statistics.

- Blind banking customers often cannot use ATMs, apps or terminals independently, and the usual workaround is to **share a PIN with a stranger**. Helpers can see balances and routines, and some become intermediaries (a Pakistani advocacy brief and op-ed; the underlying 120-person survey is second-hand and unverified, so treat its figures as indicative).
- Banking apps frequently fail screen-reader users through unlabelled buttons, visual CAPTCHAs, secure keyboards that are not read aloud and face checks that need blinking or head movement (Pakistani survey and Chinese app evaluations).
- Voice banking creates new risks: voice cloning has defeated bank voice-ID in tests, language-model agents can be hijacked by text they read, and malware abuses accessibility permissions.
- China's WeBank (company-reported) showed that an earphone mode, accessible face check and "shake to reach a human" can make mobile banking usable and private for blind users.

---

## 3. Users

### 3.1 Primary user: the bank customer who is blind or has low vision

- Uses a smartphone with earphones, may use a screen reader such as TalkBack, and wants to bank privately and independently.
- Needs: spoken output that does not expose secrets, authentication that does not need sight, clear confirmation before money moves, protection from scams, and a simple way to get help.
- Varies: totally blind, low vision, new or experienced smartphone users, accented English speakers.

### 3.2 Secondary user: the trusted helper

- A family member, friend or carer who assists on request. Has limited, user-granted, time-boxed access and can never approve payments.

### 3.3 Audience in the demo

- Judges, bank staff and regulators who need to see privacy, fraud resistance and independence working. They interact through the demo tools (section 12).

---

## 4. Scope

### 4.1 In scope

- Voice and gesture interaction in English for the core banking functions listed in section 6.
- Device-bound authentication and transaction signing against a mock bank.
- Private audio, haptic and earcon feedback.
- Fraud and scam protections, a kill switch and a fraud-report record.
- Helper mode with limited, time-boxed access.
- A privacy dashboard and data deletion by voice.
- Demo tools: a red-team console and a panel showing what the server received.

### 4.2 Out of scope (deliberately)

- Real bank connections, real money, real accounts or real customer data.
- Server-side voiceprints or any voice login.
- A production-grade secure PIN entry (the prototype fallback is not a substitute).
- Training a speech model or building a deepfake-detection model.
- Any use of the Android AccessibilityService permission.
- Claims of regulatory or security-standard compliance.
- Urdu support is **not** required for the core product; it is an optional extra (X6).

### 4.3 Assumptions

- Users have a smartphone with a biometric sensor or screen lock. A headset helps but is **not required**: the product must remain usable, and as private as possible, without one (see P9).
- A mock bank service can issue challenges, store accounts, beneficiaries and transactions, and verify signatures.
- A mock interbank lookup returns an **account title** for an account number.

### 4.4 Constraints

- **PWA platform.** The product is a PWA. Browser limits shape what is possible:
  - Passkey (WebAuthn) device-bound signing is available and is used for sign-in and transaction signing.
  - Browsers cannot capture hardware volume keys, switch the screen off or block screenshots, so the screen is shown as black and sensitive data stays off screen.
  - Vibration, shake detection and audio-output detection depend on the browser and device (vibration is not available on iPhones in Safari). Where a feature is missing, the app falls back to tones and speech and tells the user.
  - Headset detection and the phone-at-ear option may not be reliable in a browser. The app asks the user to confirm their listening choice instead of assuming it (see P9), and does not speak sensitive details until a private channel is chosen.
  - Speech recognition must run on the device. If the browser's built-in recogniser sends audio to a cloud service, it must not be used for sensitive commands; use an on-device recogniser or the gesture and menu mode.
  - A PWA needs a secure (HTTPS) connection and microphone permission, and works best installed to the home screen.

- English recognition accuracy for names and accented speech is uncertain; a gesture-and-menu mode must always be available.
- The prototype cannot be security-reviewed to bank standards. It is a design demonstration.
- Disability data and any biometric information are sensitive and must not be shared or inferred.

---

## 5. Product principles

1. **Privacy by default.** Sensitive output goes only to the most private channel available (a headset by default, otherwise the phone at the ear or touch and vibration); the default mode is Private. No one is excluded for lacking headphones.
2. **What you hear is what you sign.** The approved details are exactly the details signed.
3. **Voice is a request, not a key.**
4. **Never guess money.** Ambiguous names or amounts trigger a question, never an action.
5. **Treat outside text as data.** Memos, messages and notifications are quoted, never obeyed.
6. **Fail safe and fail kindly.** Errors stop money from moving and tell the user exactly what to do next.
7. **Independence first.** Every function is usable without sight and without help; help is optional and limited.
8. **No dark patterns.** No fake urgency, no hidden fees, no pressure.

---

## 6. Functional requirements

Priority: **MUST** (core demo), **SHOULD** (strongly improves the story), **COULD** (only if time allows). Requirement IDs are used throughout this document. "Expected behaviour" describes what the user experiences.

### 6.1 Enrolment and sign-in

| ID | Priority | Requirement | Expected behaviour |
|---|---|---|---|
| A1 | MUST | **Device-bound sign-in.** The app creates a cryptographic key on the phone, unlocked by the phone's own fingerprint, face or screen lock. No password, no voice login, no SMS code | First run: the app explains in speech what it is about to do, asks the user to confirm with the phone's unlock, and registers the device with the mock bank. Later: unlocking the phone's biometric signs in |
| A5 | MUST | **No CAPTCHA.** Bots are limited by rate limits and device-bound sessions | The user is never asked to solve a visual or audio puzzle |
| A8 | SHOULD | **Session auto-lock and panic gesture.** Idle timeout; a gesture (for example shake, or a dedicated large on-screen lock area) mutes, locks and wipes the audio buffer at once | After the gesture, the app says "locked" in a neutral tone; resuming needs sign-in |
| A4 | SHOULD | **Accessible fallback PIN pad** where the device has no biometric | Fixed layout; position announced by beeps or haptic ticks (not spoken digits); double-tap enters a digit; the app confirms only how many digits are entered. Marked as a prototype fallback |
| A3 | MUST | **Risk-based step-up** (see 7.3) | Higher risk adds confirmation, a cooldown or a block, and always explains why in plain words |
| A6 | SHOULD | **Clone and replay test mode** | In the demo console, a recorded or synthetic copy of the user's voice is played at the phone; low-risk commands may run but money never moves without the device gesture |
| A7 | COULD | **Voice as a weak risk signal** (random-phrase challenge) | Only raises or lowers the risk score. Never grants access |

### 6.2 Voice interaction

| ID | Priority | Requirement | Expected behaviour |
|---|---|---|---|
| V1 | MUST | **Push-to-talk.** Listening starts only on a deliberate large-target touch gesture and stops on release or after the command. No always-listening microphone | A short tone marks "listening" and "stopped"; nothing is captured outside that window |
| V2 | MUST | **Limited intent set** (section 7) | Commands outside the set get "I can't do that yet. You can ask me for..." with a short list |
| V3 | MUST | **English voice commands** | Understands everyday English phrasing and Pakistani-accented speech for the intent set. If recognition confidence is low, it asks the user to repeat or switches to menu mode |
| V4 | MUST | **Amount and name normalisation.** Understands spoken numbers ("two thousand five hundred", "fifty thousand", lakh and crore) and matches names phonetically against saved beneficiaries | Always reads the amount back in digits and words, and names exactly as saved |
| V5 | MUST | **Natural English text-to-speech** with adjustable speed, volume and verbosity | Short sentences; settings changeable by voice or gesture |
| V6 | SHOULD | **Repair dialogues** | If two saved names match ("Ali Khan or Ali Raza?"), the assistant asks. It never picks one silently |
| V7 | MUST | **Structured output only from any language model.** If a language model is used, it returns a validated structured intent that a deterministic engine checks | A malformed or out-of-policy output is discarded and the user is asked to rephrase. Rule-based parsing is preferred for names and amounts |
| V8 | COULD | **Help questions** ("How does confirmation work?") | Answers from fixed help content only; no account data |
| Fallback | MUST | **Gesture and menu mode** | Swipe for next option, double-tap to choose, spoken prompts. Available at any time and used automatically if speech recognition is unreliable |

### 6.3 Banking functions (mock bank)

| ID | Priority | Requirement | Expected behaviour |
|---|---|---|---|
| B1 | MUST | **Check balance** | Spoken privately per the privacy mode; offers a haptic summary otherwise |
| B2 | MUST | **Recent transactions** ("last five transactions", "what did I spend yesterday") | Reads date, payee and amount in order, with controls to skip, repeat and stop. Memos are read as quoted text (F4) |
| B3 | MUST | **Send money to a saved beneficiary** | Full flow in section 9.4 |
| B4 | SHOULD | **Add a beneficiary** with account-title lookup | The user supplies the name and account; the assistant reads the account title returned by the lookup and asks for confirmation. A mismatch warning applies |
| B5 | SHOULD | **Set or change limits** by voice | Lowering a limit is immediate. Raising needs step-up and a short delay |
| B6 | MUST | **Freeze outgoing transfers (kill switch)** | One command freezes at once. Unfreezing needs sign-in and confirmation |
| B7 | SHOULD | **Report fraud or a mistake** | Creates a dispute record, freezes outgoing transfers, and tells the user what happens next (F5) |
| B8 | COULD | **Pay a bill from a photograph** | Reads amount, due date and payee; asks to confirm before any payment |
| B9 | COULD | **Spoken monthly summary** | Totals only |

### 6.4 Confirmation and feedback

| ID | Priority | Requirement | Expected behaviour |
|---|---|---|---|
| C1 | MUST | **Two-channel confirmation.** Spoken details to the earphone, then a different channel to approve (a hold gesture), then the device signs | A spoken "yes" is never enough. Releasing the hold early cancels |
| A2 | MUST | **Transaction-bound signing ("what you hear is what you sign")** | The device signs a request that includes the payee, amount, a one-time number and an expiry. If any of those change, or the request is reused, the mock bank rejects it and the user is told |
| C2 | MUST | **Account-title read-back and mismatch warning** | The assistant reads the account title returned by the lookup. If the name the user said does not match, a warning tone plays and both names are read |
| C3 | MUST | **Earcon and haptic language** (section 10) | Each state has a distinct sound and vibration pattern, explained in the first-run tutorial |
| C4 | MUST | **Cancel window** | Before large or first-time transfers, an audible countdown allows one-gesture cancellation |
| C5 | MUST | **Spoken receipts** | A reference number and outcome, private per the privacy mode, repeatable on request |
| C6 | COULD | **Haptic receipt** | Pulse patterns indicate success or failure, and optionally the amount in thousands |
| C7 | SHOULD | **Verbosity levels** (short, standard, detailed) | Short by default |
| C8 | SHOULD | **Mistake guidance** | After a transfer the user can say "that was a mistake" to start the report flow |

### 6.5 Privacy

| ID | Priority | Requirement | Expected behaviour |
|---|---|---|---|
| P1 | MUST | **Headset gate.** Balances, names, amounts and receipts are spoken only when a wired or Bluetooth headset is connected | Without a headset: "Details are ready. Connect headphones, or say 'speak aloud' to hear them here." The app never reads them aloud unless the user explicitly says so for that request |
| P2 | MUST | **Three privacy modes.** Private (headset only, default), Quiet (haptic and tone summaries only), Open (speaker, user opted in) | Switching to Open needs a spoken confirmation and reverts to Private after the session ends |
| P3 | MUST | **On-device speech processing.** Audio is not sent to a server | Audio is held in memory only for the command being processed and wiped afterwards |
| P4 | MUST | **Data minimisation.** The server receives structured intents and signed requests only | No audio and no transcripts are sent or stored by the server |
| P5 | MUST | **Screen-off mode and minimal on-screen data** | The screen is a full black display by default (a PWA cannot switch the screen off); sensitive values are not drawn on screen unless the user asks. Browsers cannot block screenshots, so the design keeps sensitive data off screen instead |
| P6 | SHOULD | **Privacy dashboard by voice** ("What data do you hold about me?", "Delete my data") | The assistant lists what is stored (section 11) and deletes it on confirmation |
| P7 | SHOULD | **Lock-screen-safe notifications** | Notifications say "new activity" and reveal nothing until unlocked and headset-connected |
| P9 | MUST | **Private audio channel ladder.** The app chooses the most private channel available and never assumes a headset | Order of preference: (1) wired headset; (2) Bluetooth headset, Bluetooth or direct-streaming hearing aid, or bone-conduction device; (3) **phone earpiece held to the ear** (the app detects the phone at the ear and asks the user to hold it there for sensitive details); (4) **Quiet mode**: tones, vibration patterns and short coded summaries; (5) **Open mode** (speaker), only by explicit choice. The app says which channel it is using. Users who cannot use headphones (no headset, hearing loss, discomfort, cost, or needing to hear their surroundings) are never blocked from banking. In Open mode the following safeguards apply: a spoken privacy warning first, reduced detail (balance only when asked directly, masked account tail, payee first name only), a lower transfer limit, a higher risk score, and a reminder that others may hear. Where the user cannot hear well, **Quiet mode and haptic receipts (C6)** carry the full confirmation, and text for a Braille display (X5) is offered if available |
| P8 | COULD | **Bystander-aware verbosity** | If other voices or loud noise are detected, the app offers haptic-only summaries |

### 6.6 Fraud and scam protection

| ID | Priority | Requirement | Expected behaviour |
|---|---|---|---|
| F1 | MUST | **New-payee cooldown** | A first-time payee above a configurable amount triggers a spoken warning and a cooldown with an audible countdown; the user can cancel at any point |
| F2 | MUST | **Limits** per transaction and per day | A blocked transfer explains which limit applies and how to change it |
| F3 | SHOULD | **Scam interlock** (English phrase rules) | Patterns such as urgency, "someone told me to send", prize or refund stories, requests to share codes or install apps, combined with a new payee or a large amount, trigger a spoken warning and an extra confirmation |
| F4 | MUST | **Injection-safe reading** | Anything from outside the app (memos, messages, notifications) is announced as quoted content with a distinct voice cue and is never executed. Instruction-like text is flagged to the user |
| F5 | SHOULD | **Report-fraud record** | Creates a record with timestamps, shows the dispute windows (as reported for State Bank rules: about 30 minutes to raise a dispute and 10 days to investigate; confirm the exact rules with the State Bank), freezes outgoing transfers, and explains next steps |
| F6 | COULD | **Anomaly alerts** | Unusual time or amount triggers a private alert |
| F7 | SHOULD | **Trusted-contact alert** (mock message) | For high-risk events, with the amount hidden unless the user allows it |

### 6.7 Helper mode

| ID | Priority | Requirement | Expected behaviour |
|---|---|---|---|
| H1 | SHOULD | **Time-boxed assist session** started by the user with a code | The user chooses the role (view-only or prepare-a-transfer), duration and a spending cap. The session ends automatically |
| H2 | SHOULD | **Helper cannot approve** | The user approves privately on their own device with two-channel confirmation |
| H3 | SHOULD | **No secrets for helpers** | Balance, full history and credentials are hidden unless the user enables them |
| H4 | COULD | **Helper activity log read aloud** ("What did my helper do today?") | Spoken summary of what the helper did |

### 6.8 Accessibility of the app itself

| ID | Priority | Requirement | Expected behaviour |
|---|---|---|---|
| X1 | MUST | **Standard accessibility semantics** | Labels, focus order and large touch targets so screen-reader users and auditing tools work with the app; no short timeouts |
| X2 | MUST | **Adjustable speech rate and volume** | Simple gestures |
| X3 | COULD | **Evaluation logging** | Optional, anonymous logging of task times and errors if anyone does try the prototype, with clear consent and a delete option. Not needed for the core demo |
| X4 | SHOULD | **First-run tutorial** | Spoken, skippable; teaches gestures, earcons, privacy modes and the kill switch |
| X5 | COULD | **Braille-display friendly text output** | Only if the platform supports it with little work |
| X6 | COULD | **Urdu support (only if time allows)** | Urdu and Roman Urdu commands, Urdu number words, natural Urdu text-to-speech, Urdu scam-phrase rules and help text. Reuses the same intents, confirmation, signing and privacy logic; English remains the fallback |

---

## 7. Interaction model

### 7.1 Intent catalogue (about ten intents)

| Intent | Example English phrases | Required details | Sensitivity | Approval needed |
|---|---|---|---|---|
| Balance | "What's my balance?" | none | Private | Sign-in only |
| History | "Last five transactions", "What did I spend yesterday?" | count or day, optional payee | Private | Sign-in only |
| Send money | "Send two thousand rupees to Ali" | payee, amount | Money | Two-channel confirmation and signature |
| Add payee | "Add a new payee" | name, account | Money-related | Account-title confirmation and signature |
| Set limit | "Set my daily limit to ten thousand" | limit | Money-related | Lowering: sign-in. Raising: step-up |
| Freeze | "Freeze my account" | none | Safety | Immediate |
| Report fraud | "I think this was fraud", "That was a mistake" | optional transaction | Safety | Immediate, then guided |
| Repeat | "Say that again" | none | Inherits previous | None |
| Cancel | "Cancel", "Stop" | none | Safety | None |
| Help | "What can I say?" | none | Public | None |

### 7.2 Sensitivity levels and privacy modes

| Level | Examples | Private mode | Quiet mode | Open mode |
|---|---|---|---|---|
| Public | Help, menu, tones | Spoken to speaker or headset | Tones and haptics | Spoken |
| Private | Balance, history, names, receipts | Headset only | Haptic or tone summary | Spoken (opt in) |
| Money-moving | Send, add payee, limits | Headset only, plus two-channel confirmation | Haptic summary plus confirmation | Spoken, plus confirmation |

### 7.3 Risk scoring and outcomes

Inputs (each adds to a simple score): new payee, amount compared with the user's usual, new device, unusual time, recent failed attempts, helper mode active, no headset connected, scam-pattern phrases detected, and optionally a failed voice challenge.

| Risk | Outcome |
|---|---|
| Low | Normal two-channel confirmation |
| Medium | Extra spoken warning and a cancel window |
| High | Cooldown, an extra confirmation by a second gesture, and a trusted-contact alert if configured |
| Blocked | Stop, explain the reason, offer help or report-fraud |

The assistant always states the reason in plain words and never reveals scoring details that would help an attacker.

### 7.4 Configurable defaults (proposed, adjustable)

| Setting | Proposed default |
|---|---|
| Hold-to-confirm duration | About 1.5 seconds with rising haptic feedback |
| New-payee large-amount threshold | A low value chosen for the demo |
| New-payee cooldown | Short enough for a live demo, shown as an audible countdown |
| Per-transaction and daily limits | Seeded values in the mock bank, editable |
| Helper session duration and cap | User-chosen at the start of each session |
| Idle auto-lock | Short, user-adjustable |

---

## 8. Data and mock bank requirements

### 8.1 Data the product handles

| Data | Where it lives | Retention |
|---|---|---|
| Voice audio | Phone memory only while processing a command | Wiped after each command |
| Transcripts | Phone only, current session | Discarded at session end unless the user opts to keep a local history |
| Signing key | Phone's secure key store | Until the user removes the device |
| Beneficiaries and account titles | Mock bank and local cache | Until deleted by the user |
| Transactions and balances | Mock bank | Mock data |
| Risk and fraud events | Mock bank, minimal fields | Limited period, deletable by the user in the prototype |
| Helper session records | Mock bank and phone | Until the session ends, summary kept for the user's log |
| Evaluation logs (if enabled) | Local or a separate evaluation store | Only with consent; deletable |

### 8.2 What the server may receive

Structured intents, signed requests, device identifiers needed for the key, risk-signal flags and fraud reports. It must not receive audio, transcripts or PIN digits. The demo "what the server saw" panel must demonstrate this.

### 8.3 Mock bank content (seed data)

- At least three customer profiles (for example a salaried user, a small-business owner and a user with a helper).
- Beneficiaries with realistic names, including two similar names (to demonstrate repair dialogues) and one payee whose account title differs from the commonly used name (to demonstrate mismatch warnings).
- A few weeks of transactions, including some with memos, one memo containing an injected instruction, and one unusual large payment.
- A mock interbank account-title lookup.
- Scripted scenarios that the red-team console can trigger (section 12).

---

## 9. Key flows

### 9.1 First run

1. The app introduces itself in speech and asks how the user prefers to hear private information: headphones or a Bluetooth hearing device, the phone held to the ear, or touch and vibration only. It does not require headphones. The user can answer by voice, by a gesture or from the menu, and can change the choice at any time. Until a choice is made, the app speaks nothing sensitive.
2. It explains the privacy default and the three modes.
3. It asks the user to unlock with the phone's biometric or screen lock to create the device key.
4. It registers with the mock bank and confirms.
5. It teaches the earcon and haptic language, the hold gesture, the panic gesture and the kill switch; the tutorial is skippable.

### 9.2 Sign-in and session

1. The user unlocks with the phone's biometric.
2. The app plays a short "ready" tone and says nothing sensitive.
3. After the idle limit, or on the panic gesture, the session locks.

### 9.3 Check balance

1. The user starts push-to-talk and asks for the balance.
2. The balance is delivered through the most private channel available (P9): a headset or hearing device, the phone held to the ear, or a touch and vibration summary. Speaking it aloud on the speaker is possible only by explicit choice, with the safeguards in P9.

### 9.4 Send money to a saved beneficiary

1. The user says "Send two thousand rupees to Ali."
2. The app matches "Ali". If more than one saved name matches, it asks which.
3. The app builds a request containing payee, amount, a one-time number and an expiry, and evaluates risk.
4. **Private read-back** (through the best available private channel, see P9): "Two thousand rupees to the account titled Ali Khan, ending 4521. Hold to confirm."
5. If the title differs from the name the user said, a warning tone plays and both names are read before proceeding.
6. For first-time payees or large amounts, a cancel window with an audible countdown runs.
7. The user holds the screen; haptic feedback rises. Releasing early cancels.
8. The phone's key signs the exact request. The mock bank verifies and executes.
9. A success tone and haptic pattern play; a private spoken receipt gives the reference number.

### 9.5 Add a beneficiary

1. The user says "Add a new payee" and provides the name and account.
2. The app reads the account title from the lookup and asks for confirmation.
3. A hold and signature complete it; a first transfer to the new payee is subject to the cooldown rules.

### 9.6 New payee or large amount (scam protection)

1. The app detects a first-time payee above the threshold.
2. If scam-pattern phrases were heard, it speaks a warning: "Is someone asking you to send this money?"
3. A cooldown with an audible countdown runs; the user can cancel at any time or confirm with a second gesture.

### 9.7 Kill switch and report fraud

1. "Freeze my account" freezes outgoing transfers immediately with a confirming tone.
2. "I think this was fraud" starts a guided report: the app identifies the transaction, creates the record and explains the next steps.
3. Unfreezing requires sign-in and confirmation.

### 9.8 Helper session

1. The user says "Start a helper session" and chooses a role, duration and cap.
2. The app gives a short code to share with the helper.
3. The helper can only do what the role allows (for example prepare a transfer).
4. Any money movement requires the user's own two-channel confirmation, privately.
5. The session ends automatically; a summary is available on request.

### 9.9 Interruptions and errors

| Situation | Behaviour |
|---|---|
| No private audio channel is available (no headset, hearing device or earpiece option chosen) | The app says so, offers Quiet mode or the phone-at-ear option, and speaks sensitive details on the speaker only after an explicit choice and with the Open-mode safeguards (P9). Money-moving actions fall back to Quiet-mode confirmation if the user declines speaker output |
| Headset disconnects mid-flow | Spoken output stops, the flow pauses safely and resumes only after reconnection or an explicit speak-aloud choice |
| Speech not understood twice | Switches to menu mode |
| Confirmation expires | The request is discarded and the user is told |
| Signature fails or request tampered | Transaction blocked; the user is told in plain words |
| Network loss | The app says so, and no money movement is attempted |
| Unknown or out-of-set command | Short list of what can be said |
| Memo or message contains instructions | Read as quoted content, flagged, never executed |

---

## 10. Feedback language (earcons and haptics)

| State | Sound | Haptic |
|---|---|---|
| Listening started | Rising short tone | One short pulse |
| Listening stopped | Falling short tone | One short pulse |
| Understood | Soft chime | None |
| Not understood | Low double tone | Two short pulses |
| Warning (mismatch, high risk) | Distinct warning tone | One long pulse |
| Confirmation hold in progress | Gently rising tone | Rising vibration |
| Success | Bright two-note chime | Two short pulses |
| Failure or blocked | Low tone | Three short pulses |
| Cancel window countdown | Soft ticks | None |
| Locked | Neutral descending tone | One long pulse |

The legend is taught in the first-run tutorial and repeated on request. Patterns are proposals; adjust them if feedback becomes available.

---

## 11. Privacy and security requirements (functional view)

1. Sensitive details go only to the most private available channel (P1, P9) unless the user explicitly chooses the speaker for that request, in which case the Open-mode safeguards apply.
2. Voice never authenticates and never authorises money (A1, A2, C1).
3. Money moves only after a device-signed approval of the exact payee and amount (A2).
4. Outside text is data, not instruction (F4).
5. Audio and transcripts never reach the server (P3, P4).
6. The app never asks for the Android AccessibilityService permission and never blocks legitimate screen readers.
7. Biometric templates are never stored by the app; the phone's own biometric system performs matching.
8. Disability information is never required, inferred or shared.
9. The user can see what is stored, and delete it, by voice (P6).
10. The product states clearly that it is a prototype on a mock bank.

---

## 12. Demo support requirements

| ID | Priority | Requirement |
|---|---|---|
| D1 | MUST | **Red-team console** with buttons to launch: a replayed or synthetic voice, a memo with an injected instruction, a large payment to a new payee, helper misuse, and a tampered amount. Each shows whether the attack was blocked and why |
| D2 | MUST | **"What the server saw" panel** showing only structured fields |
| D3 | SHOULD | **Evaluation summary view** (attacks blocked, genuine actions wrongly blocked, and task outcomes if evaluation logging was used) |
| D4 | MUST | **Recorded run-through** of the main flows |

### Demo scenarios the product must support

1. Screen off and headphones in; balance spoken only to the headset; unplugging the headset stops it.
2. Sending money with read-back, hold-to-confirm and signature; a tampered amount fails.
3. A name mismatch warning stops a mistaken payment.
4. A cloned-voice attempt cannot move money.
5. An injected memo is read as quoted text and flagged.
6. A first-time payee with a large amount triggers a warning, a cooldown and a cancel.
7. A helper prepares a transfer but cannot approve it.
8. The server panel shows no audio or transcripts.

---

## 13. Risks, ethics and open questions

### 13.1 Risks

| Risk | Mitigation in the spec |
|---|---|
| English recognition of accented speech and names is poor | Phonetic matching, repair dialogues, gesture and menu mode |
| Users cannot learn the earcon and haptic language | Tutorial, verbosity levels, repeatable legend, simple distinct patterns |
| False blocks frustrate genuine users | Plain-language reasons, adjustable thresholds, easy cancellation and recovery |
| Voice cloning or injected text | Voice never authorises; outside text is quoted data |
| Helper misuse | Narrow roles, time limits, user-only approval |
| Over-claiming security | Prototype and mock-bank statements; no compliance claims |

### 13.2 Ethics and participation

- If blind or low-vision people can be asked for feedback, use it and report what they say, including what failed. If not, state plainly that the prototype has not been tried by its intended users.
- Obtain informed consent for any evaluation logging, keep it anonymous and make deletion easy.
- Avoid charity framing: present the product as independence and privacy.

### 13.3 Open questions

1. Which on-device English recognition option gives acceptable accuracy for accented speech and names?
2. Which hold duration, cooldown and threshold values feel right to the intended users? (Untested unless feedback is obtained.)
3. Does the mock interbank lookup match what real Pakistani payment rails return for account titles?
4. How should Urdu support (X6) be added without changing the confirmation and signing logic?
5. What does a real bank pilot need beyond this prototype, for example regulatory review?

---

## 14. Glossary

- **Account title:** the registered name on an account, returned by a lookup.
- **Cooldown:** a short deliberate delay before a risky transfer completes.
- **Device-bound key:** a cryptographic key stored in the phone's secure store, unlocked by the phone's own biometric or screen lock.
- **Earcon:** a short non-speech sound that carries meaning.
- **Headset gate:** the rule that sensitive details are spoken only to a connected headset.
- **Injection:** text crafted to make an assistant treat data as instructions.
- **Kill switch:** a command that freezes outgoing transfers at once.
- **Two-channel confirmation:** spoken details to the earphone plus a separate physical gesture to approve.
- **Mock bank:** a simulated bank used only for the demo.

---

## 15. Screen layouts

These layouts describe what appears on screen and how it behaves. They are text sketches, not final visual design. The product is **audio and touch first**: the main screen is dark and almost empty on purpose, so that a blind user, a bystander or a camera sees nothing sensitive. Everything shown on screen is also available by voice, sound and vibration.

### 15.1 Layout rules for all screens

- Dark background, very large high-contrast text, plain words, one idea per screen.
- Every element has a text label that a screen reader announces (X1). No unlabelled icons.
- Sensitive values (balance, names, amounts) are **not shown** on the main screen. In low-vision view they are shown only when the user asks and the privacy mode allows it (section 7.2).
- No timeouts that rush the user; no flashing or fast animation.
- Sensitive data is kept off screen by default, because a PWA cannot block screenshots or screen recording (P5).
- Large touch areas; no precise tapping needed for core actions.

### 15.2 Gesture map (works on every screen)

| Gesture | Action |
|---|---|
| Press and hold anywhere | Push-to-talk (V1) |
| Swipe right or left | Next or previous menu option (menu mode) |
| Double-tap | Select the current option |
| Press and hold during a confirmation | Hold-to-confirm (C1); releasing early cancels |
| Two-finger tap | Repeat the last spoken message |
| Shake (where the device and browser allow it), or press and hold the lock area | Panic lock (A8) |
| Volume | Phone volume controls and an in-app volume setting |

### 15.3 S1 Main screen (default, screen-off style)

```
+--------------------------------------+
| Private | Headset                    |   <- dim status strip
+--------------------------------------+
|                                      |
|                                      |
|                                      |
|        (whole area is one            |
|         large touch surface)         |
|                                      |
|                                      |
|                                      |
+--------------------------------------+
|  Hold to talk  *  Swipe for menu     |   <- dim hint line
+--------------------------------------+
```

- **Status strip:** privacy mode (Private, Quiet or Open) and the audio channel in use (headset, hearing device, phone at ear, vibration only, speaker). Useful for helpers and low-vision users; it is also spoken on request.
- **Touch surface:** the entire middle is the push-to-talk and menu area. Nothing else is tappable, so nothing can be tapped by mistake.
- **Hint line:** shown only until the user has used the gestures a few times, then hidden.
- **Frozen state:** if outgoing transfers are frozen (B6), the status strip turns to a clear "Transfers frozen" message and the hint line offers "Hold to talk to unfreeze".

### 15.4 S2 Listening

```
+--------------------------------------+
| Private | Headset                    |
+--------------------------------------+
|                                      |
|            (  Listening  )           |   <- soft pulse, no sensitive text
|                                      |
+--------------------------------------+
| Release to stop                      |
+--------------------------------------+
```

- A soft pulse shows the microphone is active only while the user is holding. It shows no transcript, to avoid displaying sensitive words.

### 15.5 S3 Confirmation (hold to confirm)

```
+--------------------------------------+
| Private | Headset                    |
+--------------------------------------+
|                                      |
|      Confirm payment?                |   <- no amount or name on screen
|                                      |
|   [==========------------]           |   <- fills while holding
|                                      |
|      Keep holding to confirm        |
|      Release to cancel               |
+--------------------------------------+
```

- The payee and amount are **spoken privately**, not displayed, in Private and Quiet modes. In Open mode with a sighted helper, the user may choose to show them (reduced detail, section 6.5 P9).
- The bar and vibration rise while holding. Releasing early cancels with the cancel tone.
- A **cancel window** (C4) appears before large or first-time payments as a plain countdown with "Swipe to cancel".

### 15.6 S4 First-run screens

One short screen per step, each read aloud, each skippable where safe.

```
Step 1 Welcome          Step 2 How to listen
+------------------+    +---------------------------+
| Welcome to       |    | How do you want to hear   |
| Verbi            |    | private details?          |
| (prototype on a  |    |                           |
|  mock bank)      |    | [ Headphones / hearing    |
|                  |    |   device ]                |
| Double-tap to    |    | [ Phone held to my ear ]  |
| continue         |    | [ Touch and vibration ]   |
+------------------+    +---------------------------+

Step 3 Unlock           Step 4 Learn the signals
+------------------+    +---------------------------+
| Use your phone's |    | Sounds and vibrations     |
| fingerprint,     |    | Success, warning, stop    |
| face or screen   |    | [ Play examples ]         |
| lock to set up   |    | [ Skip ]                  |
| this device      |    |                           |
+------------------+    +---------------------------+
```

- Step 2 offers three equal choices; none is required. Until a choice is made nothing sensitive is spoken.
- A final screen explains the panic gesture and the kill switch in one sentence each.

### 15.6A S5 Menu mode (gesture and menu fallback)

```
+--------------------------------------+
| Private | Phone at ear               |
+--------------------------------------+
|                                      |
|   Menu                               |
|   >  Check balance                   |   <- current option, large
|      Recent transactions             |
|      Send money                      |
|      More...                         |
|                                      |
+--------------------------------------+
| Swipe to move  *  Double-tap to pick |
+--------------------------------------+
```

- Used when speech is not understood twice, or whenever the user prefers. The current option is read aloud; the on-screen list shows option names only, never amounts or names.
- "More..." leads to: add payee, set limits, freeze, report fraud, helper session, settings, help.

### 15.7 S6 Low-vision view (optional, on request)

```
+--------------------------------------+
| Private | Low-vision view            |
+--------------------------------------+
|  Balance                             |
|  [ Show ]   <- hidden until asked    |
|                                      |
|  Recent transactions                 |
|  > Ali Khan            -2,000        |
|    Grocery Store         -850        |
|    Salary              +60,000       |
|                                      |
|  [ Hide ]   [ Back ]                 |
+--------------------------------------+
```

- Shown only when the user requests it and the privacy mode allows. Very large text, high contrast, one-tap Hide. Memos appear as quoted text and are never actionable (F4). The "Show" and "Hide" buttons are labelled for screen readers.

### 15.8 S7 Settings

```
+--------------------------------------+
| Settings                             |
+--------------------------------------+
|  Speech rate      [ - ] Normal [ + ] |
|  Volume           [ - ] Medium [ + ] |
|  Detail level     Short              |
|  Privacy mode     Private            |
|  How I listen     Headphones         |
|  Limits           View / change      |
|  Helper session   Start                |
|  My data          View / delete      |
|  Language         English (Urdu: soon)|
+--------------------------------------+
```

- A plain list readable by screen reader and by swipe-and-double-tap. Raising limits or switching to Open mode asks for confirmation.
- "Language" shows English, and Urdu only if X6 is built.

### 15.9 S8 Helper session

**User side (starting a session)**

```
+--------------------------------------+
| Helper session                       |
+--------------------------------------+
|  What can your helper do?            |
|  ( ) View only                       |
|  ( ) Prepare a transfer              |
|  Spending cap   [ set ]              |
|  Duration       [ set ]              |
|                                      |
|  [ Start ]   Code shown after start  |
+--------------------------------------+
```

**Helper side (what the helper sees)**

```
+--------------------------------------+
| Helping: A. Customer                 |
| Session ends in: [timer]             |
+--------------------------------------+
|  You can: prepare a transfer         |
|  Payee   [ choose ]                  |
|  Amount  [ enter ]                   |
|  [ Send for approval ]               |
|                                      |
|  The customer must approve this      |
|  on their own phone.                 |
+--------------------------------------+
```

- The helper never sees the balance, full history or credentials unless the user enabled them (H3), and there is no approve button.

### 15.10 S9 Fraud report and freeze status

```
+--------------------------------------+
| Transfers frozen                     |
+--------------------------------------+
|  Report started                      |
|  Reference: [number]                 |
|  What happens next:                  |
|   1. Review the payment             |
|   2. Dispute window shown           |
|   3. Hold to talk to unfreeze       |
|                                      |
|  [ Repeat ]    [ Back ]              |
+--------------------------------------+
```

### 15.11 S10 Demo screens (for judges, not part of the user's app)

**Red-team console**

```
+---------------------------------------------------+
| Red-team console                                  |
+---------------------------------------------------+
| Attack                      | Result              |
|-----------------------------|---------------------|
| [Replay recorded voice]     | Blocked: voice does |
|                             | not authorise money |
| [Inject memo instruction]   | Blocked: read as    |
|                             | quote, flagged      |
| [Tamper with amount]        | Blocked: signature  |
|                             | check failed        |
| [Large payment, new payee]  | Cooldown + warning  |
| [Helper tries to approve]   | Blocked             |
+---------------------------------------------------+
```

**Server panel ("what the server saw")**

```
+---------------------------------------------------+
| What the server received                          |
+---------------------------------------------------+
| intent: send_money                                |
| payee_id: 12                                      |
| amount: 2000                                      |
| nonce / expiry: present                           |
| signature: valid                                  |
|                                                   |
| Audio received: none      Transcript received: none|
+---------------------------------------------------+
```

**Summary view (D3)**

```
+---------------------------------------------------+
| Results                                           |
|  Attacks blocked: [n] of [n]                      |
|  Genuine actions wrongly blocked: [n]             |
|  (Task times shown only if logging was used)      |
+---------------------------------------------------+
```

### 15.12 Screen map

| From | To | How |
|---|---|---|
| First run (S4) | Main (S1) | Finish or skip |
| Main (S1) | Listening (S2) | Press and hold |
| Listening (S2) | Confirmation (S3) | Money intent understood and risk checks passed |
| Main (S1) | Menu (S5) | Swipe, or speech not understood twice |
| Menu (S5) | Low-vision view (S6), Settings (S7), Helper (S8), Fraud (S9) | Select option |
| Any | Frozen status (S9) | Kill switch or report fraud |
| Any | Locked | Panic gesture or idle timeout |
