✅ live on askmunshi.vercel.app · 🧪 built, being tested on real phones · 🔜 in progress

# Munshi: what it does

Munshi lives inside your bank's app. You talk to it, point your camera, and approve with your thumb. It's built for people who can't see well, can't read, or are new to smartphones, and for the families who look out for them.

## Just say it
- ✅ Hold anywhere on the screen and speak in plain words: "What's my balance?", "What did I spend yesterday?", "Send five thousand to Ali Khan."
- ✅ It asks instead of guessing: "Did you mean Ali Khan or Ali Raza?", "How much should I send?"
- 🧪 After it asks one of those questions, it starts listening by itself once it has finished speaking, so you just answer (not with TalkBack on) ([#86](https://github.com/wajih-rathore/munshi/issues/86))
- 🧪 Speak Urdu or Roman Urdu: "mera balance kitna hai", "Ali Khan ko paanch hazaar bhej do", "ruk jao". Names said in Urdu ("علی خان") find the right person.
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
- ✅ Scam pause: a large payment to someone new while you're on a phone call makes Munshi stop and ask, "Is someone on the phone asking you to do this?"
- ✅ Family Guard: risky transfers wait for a trusted family member to approve on their own phone. They can block it with one tap, and nothing is ever approved automatically.
- 🧪 Family Guard alerts arrive as a phone notification, even when the family member's Family Guard page is in the background. It never shows the amount or who the money is for, and tapping it opens the alert ([#46](https://github.com/wajih-rathore/munshi/issues/46)).
- ✅ Family Guard: set who your guardian is from the bank app. A sighted family member picks the guardian's name and face and the phone number the guardian page calls, in the bank app's Family Guard card. Munshi shows that guardian, and no typing is ever needed in Munshi. The demo guardian stays Hamza until someone changes it.
- ✅ Scam X-ray: read out a suspicious message ("your account is blocked, share your OTP") and Munshi tells you it's a scam and why.
- ✅ Booby-trapped notes don't work: payment notes that try to give orders are read out as quotes and never obeyed.
- ✅ Freeze your account by voice. Unfreezing needs your fingerprint.

## Private by design
- ✅ In private mode, names and amounts are only spoken into your earphones and never shown on screen, so people nearby see nothing.
- ✅ The bank receives the payment details only, never your voice or what you said.
- 🧪 Hold the phone to your ear to hear your balance and a payment's amount without earphones, like a phone call. It is off by default (Settings) until it has been tested on real phones ([#37](https://github.com/wajih-rathore/munshi/issues/37)).

## For banks
- ✅ It drops into any bank app as a "Talk to your bank" button, shown here inside a demo bank, Sahulat Bank.
- ✅ It runs on any Android phone, with nothing to install.
- ✅ It helps banks meet State Bank of Pakistan rules on accessible banking for blind customers.

## Coming next
- 🧪 Works with TalkBack: Munshi asks if you use a screen reader, then stays quiet and lets TalkBack read its answers; double-tap to talk, double-tap twice (or double-tap and hold) to sign ([#30](https://github.com/wajih-rathore/munshi/issues/30))
- 🧪 Learn the vibrations: each outcome feels different ([#29](https://github.com/wajih-rathore/munshi/issues/29))

## Needs a human to test
Automated tests cover the logic, but these can only be judged by a person, on a real Android phone with Chrome. **Step-by-step instructions: [docs/user-testing.md](docs/user-testing.md).** Report what you find as a comment on the linked issue, or [open a new one](https://github.com/wajih-rathore/munshi/issues/new/choose).

| What to try | What counts as a pass | Issue |
|---|---|---|
| The whole demo on two phones: fingerprint sign-in, speaking to it, paying Ali Khan, "Ali Khan or Ali Raza?", the scam pause with the guardian blocking and allowing, a printed bill, both printed QR codes, Scam X-ray, freeze and unfreeze | Every step works without help; the balance changes only after the fingerprint | [#33](https://github.com/wajih-rathore/munshi/issues/33) |
| Speaking to it in a noisy room and a quiet one | It hears you right, or asks again instead of guessing | [#33](https://github.com/wajih-rathore/munshi/issues/33) |
| Family Guard notification with the guardian page in the background or the screen locked | The notification arrives, shows no amount or name, and tapping it opens the alert | [#33](https://github.com/wajih-rathore/munshi/issues/33) |
| Installing it to the home screen | It opens full screen with the Munshi icon | [#33](https://github.com/wajih-rathore/munshi/issues/33) |
| The vibrations, eyes closed | You can tell success, failure and warning apart 9 times out of 10; the short taps are felt on your phone | [#29](https://github.com/wajih-rathore/munshi/issues/29), [#33](https://github.com/wajih-rathore/munshi/issues/33) |
| Sounds with the phone on silent or vibrate | You know what is happening | [#33](https://github.com/wajih-rathore/munshi/issues/33) |
| Hold to your ear (open `/dev/ear` first) | The phone counts as stereo; you hear the balance at your ear; a friend 1 metre away can't; it stops when you lower the phone | [#36](https://github.com/wajih-rathore/munshi/issues/36), [#37](https://github.com/wajih-rathore/munshi/issues/37) |
| TalkBack on: balance, paying Ali Khan, the scam pause, cancel | Done without sighted help; only one voice speaks; double-tap and double-tap-and-hold work | [#30](https://github.com/wajih-rathore/munshi/issues/30) |
| The camera tone with a printed bill, blindfolded | The bill is framed in under 20 seconds; the spoken prompts are clear over the tone | [#31](https://github.com/wajih-rathore/munshi/issues/31), [#43](https://github.com/wajih-rathore/munshi/issues/43) |
| Urdu: read every Urdu line and listen to the Urdu voice | The wording is natural and respectful; numbers and names are read correctly; "lakh" sounds right in ear mode | [#44](https://github.com/wajih-rathore/munshi/issues/44) |
| Speaking Urdu and Roman Urdu to it | It understands everyday phrasing, e.g. "bijli ka bill dena hai", "ruk jao" | [#44](https://github.com/wajih-rathore/munshi/issues/44) |

## Where the demo is simulated
The bank, its balance and its payees are simulated (Sahulat Bank). Bill payments and Raast transfers use the shapes of real Pakistani payment APIs but go to the simulated bank.

Found a bug or something confusing? [Open an issue](https://github.com/wajih-rathore/munshi/issues/new/choose).
