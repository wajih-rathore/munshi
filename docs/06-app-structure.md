# App structure and screens (plan, 2026-11-27)

## Decision: a dummy bank app with Munshi embedded inside it
Build a fictional bank, **"Sahulat Bank"**. It's a demo name, not a real bank, with no real logos. Its normal-looking app has **Munshi embedded as a drop-in module**.

**Why not a standalone Munshi app**
- **The business model is "banks license Munshi".** Judges should *see* Munshi living inside a bank's app, not a separate app. The deck can show "embed Munshi in 3 lines" next to it.
- **Sighted judges get the context in a second.** A familiar bank screen comes first, then Munshi takes over with a black screen and a voice.
- **The cost is small.** The host app is only 2-3 simple, mostly static screens. All the real work is in Munshi.

**Code layout:** one PWA codebase, one deploy, four surfaces.

| Surface | Where it runs | Who uses it |
|---|---|---|
| **Sahulat Bank** (host app) | Phone 1 | Sighted view of a normal bank app |
| **Munshi** (embedded module, audio-first) | Phone 1, launched from the bank app | Blind, low-literacy and elderly users |
| **Guardian** (Family Guard) | Phone 2 | The son or daughter who gets alerts |
| **Presenter console** | Laptop on the projector | The audience and judges |

- **Backend:** a mock bank API (accounts, payees, transfers, Kuickpay-shaped bills, passkeys) plus WebSocket for the live mirror and guardian alerts.
- **Gemini calls** go through the backend, so the key never reaches the phone.
- **Munshi lives in its own folder/package** (for example `packages/verbi`) with a small API (`<Verbi bank={client} />`). That keeps the "drop-in SDK" claim honest.

## Screen inventory (14 screens; 8 are needed for the demo)
Priority:
- **P0:** needed for the demo.
- **P1:** strongly improves the story.
- **P2:** only if time allows.

### A. Sahulat Bank host app (sighted UI)
| # | Screen | Shows | Priority |
|---|---|---|---|
| A1 | **Bank home** | Balance card, recent activity, quick actions, and a large **"Munshi: talk to your bank"** button. Munshi auto-opens if the user enabled it in onboarding | P0 |
| A2 | Transactions | A normal list, so judges see the same data Munshi reads aloud | P1 |
| A3 | Sign-in | A passkey sign-in button. It can merge into A1 with a sheet | P1 |

### B. Munshi (embedded; audio and touch first; a black screen by default)
| # | Screen | Shows and does | States | Priority |
|---|---|---|---|---|
| B1 | **Onboarding** (one screen, steps) | 1. Welcome. 2. How should we speak private info (earphones / phone at ear / vibration only). 3. **Create passkey** (screen lock). 4. Add a guardian (phone number or QR pairing). 5. 20-second sound legend. Every step is spoken and skippable | step 1-5 | P0 (steps 1, 3, 4); P1 for the rest |
| B2 | **Home (talk)** | A near-black full-screen touch surface. Dim status strip (privacy mode, audio channel, "Guardian on"). **Hold anywhere to talk.** Swipe for the menu. Two-finger tap to repeat | idle, listening (soft pulse), thinking, speaking, error | P0 |
| B3 | **Confirm** | "Confirm payment?" with **no amount or name on screen** (they're spoken). A hold-to-confirm ring fills with rising vibration. On release, the passkey signs. Covers read-back, warnings, cooldown and the result | read-back, mismatch warning, cooldown countdown, holding, signing, success receipt, failed, cancelled | P0 |
| B4 | **Camera** (one screen, 3 modes) | Live camera with spoken framing guidance ("move left… closer… hold still… captured"). **Bill** mode: reads the bill, then "Pay it?" goes to B3. **Note** mode: "Five thousand rupees". **QR** mode (Raast or merchant): "Pay 1,200 to Al-Madina Store?" goes to B3 | guiding, captured, reading, result | P0 |
| B5 | **Guard pause** | A scam interlock: "Is someone on the phone asking you to do this?" It explains the reason in plain words and shows "Waiting for your guardian…" with a countdown. The user can cancel | asking, waiting for guardian, blocked, allowed | P0 |
| B6 | Menu mode | A swipe-and-double-tap list: Balance, Recent transactions, Send money, Scan (bill / note / QR), Check a message, Freeze account, Settings. Option names only, never amounts | (none) | P1 |
| B7 | Scam X-ray | Share or paste a text, or play a voice note. The verdict is spoken: "This looks like a fake BISP message, because…" Outside text is always read as a quote | input, analysing, verdict | P1 |
| B8 | Settings | Speech rate, detail level, privacy mode (Private / Quiet / Open), guardian, language ("English; Urdu coming"), demo reset | (none) | P1 |
| B9 | Frozen / locked | "Transfers frozen" / "Locked". Hold to talk to unfreeze, which needs a passkey | (none) | P2 |
| B10 | Helper session | Start a code-based helper session (view-only or prepare-only). The helper can't approve | (none) | P2 (Family Guard covers most of the story) |

### C. Guardian (phone 2)
| # | Screen | Shows | Priority |
|---|---|---|---|
| C1 | **Alert** | Opened by a push notification or a live WebSocket message: "Ammi is trying to send Rs 50,000 to a **new payee** right after a phone call. Scam phrases detected." Buttons: **Call Ammi / Block / Allow** | P0 |
| C2 | Guardian home | Linked person, recent protected events, status | P1 |

### D. Presenter console (laptop, one page, 4 panels)
| Panel | Shows | Priority |
|---|---|---|
| D1 **Live mirror** | Left side, "What a bystander sees": a black phone. Right side, "What she hears": live captions plus earcon icons | P0 |
| D2 **What the bank received** | Only the structured fields (intent, payee_id, amount, nonce or expiry present, signature valid). **"Audio received: none. Transcript received: none"** | P0 |
| D3 **Red-team buttons** | Cloned voice "send 50k", tamper amount, replay approval, injected memo, scam call audio. Each shows blocked or passed and why | P0 |
| D4 Scenario control | Reset the demo, seed accounts, toggle "new payee", show the ledger | P1 |

## How the screens connect (demo path)
1. **Bill:** A1 Bank home → (Munshi button) → B2 Home → "pay my electricity bill" → B4 Camera (bill) → B3 Confirm → success receipt. D1 mirrors it the whole time.
2. **Note and QR:** B2 → "what note is this?" → B4 (note). Then "scan to pay" → B4 (QR) → B3.
3. **Scam:** B2 → "send fifty thousand to Bilal Ahmed" → B5 Guard pause → **C1 Alert on phone 2** → guardian taps Block → B5 says "Blocked. Your guardian stopped this."
4. **Attacks:** D3 buttons → results on D3 and D2. The voice attack stops at B3 because there's no hold and no passkey.

## Count
- **Build for the demo (P0): 8.** A1, B1, B2, B3, B4, B5, C1, and the D console (D1-D3).
- **Full plan: 14 screens** plus the console.
- Most Munshi "screens" are states of the same black surface, so visual design effort concentrates on **A1, B2, B3, B4, C1 and D**.

## Real vs simulated (decided 2026-11-27)

**What the rules require** (checked every CYE 2026 rulebook and page; the "master rulebook" they mention isn't published):
- A **functional prototype**, a **working live deployment link**, a video of 2 minutes or less, a public repo and a deck.
- **No rule requires a live bank integration.** Judging rewards a "working status of the live prototype, system stability, effective integration of code/AI/APIs" and "viability/scalability".
- Startup Arena and Project Exhibition also exist. **The team decided not to enter them (2026-11-27).**

**Why real money can't move this week:**
- No Pakistani bank offers public consumer APIs.
- Raast is open only to licensed entities.
- The open-banking rules are a draft.
- A PSP licence needs about PKR 200M (see 03-research.md §5).

**Rule: everything is real except the settlement ledger.**

| Real (works on real phones, real inputs) | Simulated |
|---|---|
| Voice and Gemini AI understanding | The bank ledger: balances, payees, transfers |
| Camera guidance; reading **real paper bills** | Bill payment settlement (requests use **Kuickpay's real API shapes**) |
| **Real rupee notes** | Wallet payout (an optional real sandbox if the team can get JazzCash, Easypaisa or Zindigi sandbox credentials) |
| **Real Raast and merchant QR codes** from any shop, decoded per the SBP QR standard | |
| **Real passkeys** signed by the phone's secure hardware, bound to payee and amount | |
| **Real guardian alerts** on a second phone | |
| Scam detection on real SMS and voice notes | |

- **Architecture:** a `BankAdapter` interface (getBalance, listTransactions, lookupBill, payBill, resolveQR, transfer). `MockBankAdapter` is used now. A partner bank or wallet adapter replaces it later.
- **Pitch line:** "Sahulat Bank is our reference bank. Munshi is the product, a module any bank drops into its app. We simulate the ledger because, by law, only licensed institutions can move money. Everything else you just saw is real."
