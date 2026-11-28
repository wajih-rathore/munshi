✅ live on askmunshi.vercel.app · 🧪 built, being tested on real phones · 🔜 in progress

# Munshi: what it does

Munshi lives inside your bank's app. You talk to it, point your camera, and approve with your thumb. It's built for people who can't see well, can't read, or are new to smartphones, and for the families who look out for them.

## Just say it
- ✅ Hold anywhere on the screen and speak in plain words: "What's my balance?", "What did I spend yesterday?", "Send five thousand to Ali Aan."
- ✅ It asks instead of guessing: "How much should I send?"
- 🧪 After it asks one of those questions, it starts listening by itself once it has finished speaking, so you just answer (not with TalkBack on) ([#86](https://github.com/wajih-rathore/munshi/issues/86))
- 🧪 Speak Urdu or Roman Urdu: "mera balance kitna hai", "Ali Aan ko paanch hazaar bhej do", "ruk jao". Names said in Urdu ("علی آن") find the right person.
- 🧪 Choose Urdu when you start, or later in Settings: every Munshi screen shows Urdu script (the menu, balance, sending money, "count it like cash", the scam pause, Scam X-ray, bills, freeze and lock), and Munshi answers in Urdu with amounts in Urdu words, spoken aloud on any device (a server voice, with the device's own Urdu voice as backup). The Urdu wording still needs a native speaker's review.
- ✅ Before any money moves, it reads back exactly what will happen: amount, name, and the last four digits of the account.
- ✅ Every screen speaks itself. Touch anything to hear what it is, and hold to use it. Nothing needs typing.
- 🧪 Munshi's English sounds like a person, not a robot, on every phone and laptop (a natural server voice, with the device voice as backup).
- ✅ If speaking doesn't work, you build the amount by tapping rupee notes, the way you count cash.

## Point and pay
- ✅ Point the camera at a paper electricity or gas bill. Munshi guides you ("move left… closer… hold still"), then reads out the company, amount and due date. One tap pays it.
- 🧪 A soft tone guides the camera onto a bill or QR code: the beeps get faster as it lines up, and a steady tone means hold still. You can turn it off in Settings.
- ✅ It reads bills in English and Urdu.
- ✅ It recognises rupee notes and tells you their value.
- ✅ It scans Raast and shop QR codes, checks the account holder's name with the bank, and tells you who you're paying.

## Protection built in
- ✅ Your voice can't move money on its own. Every payment needs a thumbprint hold and your phone's fingerprint lock, signed for that exact person and amount.
- ✅ Tamper-proof: if anyone changes the amount, swaps the person or reuses an old approval, the bank rejects it.
- ✅ Scam pause: a large payment to someone new, scam phrases, or paying during a phone call raise the risk; Munshi pauses and asks, "Is someone on the phone asking you to do this?", and high-risk payments wait for a family member.
  - In the web demo, 'on a call' is simulated; a bank's native app reads the phone's call state, never the call itself.
- ✅ Family Guard: risky transfers wait for a trusted family member to approve on their own phone. They can block it with one tap, and nothing is ever approved automatically.
- 🧪 Family Guard alerts arrive as a phone notification, even when the family member's Family Guard page is in the background. It never shows the amount or who the money is for, and tapping it opens the alert ([#46](https://github.com/wajih-rathore/munshi/issues/46)).
- ✅ Family Guard: set who your guardian is from the bank app. A sighted family member picks the guardian's name and face and the phone number the guardian page calls, in the bank app's Family Guard card. Munshi shows that guardian, and no typing is ever needed in Munshi. The demo guardian stays Wajih until someone changes it.
- ✅ Scam X-ray: read out a suspicious message ("your account is blocked, share your OTP") and Munshi tells you it's a scam and why.
- ✅ Booby-trapped notes don't work: payment notes that try to give orders are read out as quotes and never obeyed.
- ✅ Freeze your account by voice. Unfreezing needs your fingerprint.

## Private by design
- ✅ In private mode, names and amounts are only spoken into your earphones and never shown on screen, so people nearby see nothing.
- ✅ The bank receives the payment details only, never your voice or what you said.
- 🧪 Hold the phone to your ear to hear your balance and a payment's amount without earphones, like a phone call. It is off by default (Settings) until it has been tested on real phones ([#37](https://github.com/wajih-rathore/munshi/issues/37)).

## For banks
- ✅ It drops into any bank app as a "Talk to your bank" button, shown here inside a demo bank, Sahulat Bank.
- ✅ It runs in the browser on any smartphone, Android or iPhone, with nothing to install.
  Built and tested on Android with Chrome. On iPhone, vibration feedback isn't available (iPhone browsers have no vibration API).
- ✅ It helps banks meet State Bank of Pakistan rules on accessible banking for blind customers.

## Coming next
- 🧪 Works with TalkBack: Munshi asks if you use a screen reader, then stays quiet and lets TalkBack read its answers; double-tap to talk, double-tap twice (or double-tap and hold) to sign ([#30](https://github.com/wajih-rathore/munshi/issues/30))
- 🧪 Learn the vibrations: each outcome feels different ([#29](https://github.com/wajih-rathore/munshi/issues/29))

## Needs a human to test
Automated tests cover the logic, but a few things can only be judged by a person on a real phone: voice in a noisy room, the camera tone, vibrations, TalkBack, hold-to-ear, Urdu wording and notifications.

**Step-by-step scenarios, with what counts as a pass and where to report: [TESTING.md](TESTING.md).**

## Where the demo is simulated
The bank, its balance and its payees are simulated (Sahulat Bank). Bill payments and Raast transfers use the shapes of real Pakistani payment APIs but go to the simulated bank.

Found a bug or something confusing? [Open an issue](https://github.com/wajih-rathore/munshi/issues/new/choose).
