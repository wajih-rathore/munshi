# User testing: what to check by hand, and how

Automated tests cover the logic. These checks need a person and a real Android phone. Each test takes 3–15 minutes, so split them across the team. Report results as a comment on the linked issue: the step number, ✅ or ❌, and one line about what happened. Add a screen recording for every ❌.

## Setup (everyone, 5 minutes)

**Phone = Ammi (the user)**
- Android with Chrome.
- A screen lock and a fingerprint set up.
- Signed in to a Google account (passkeys need it).
- Media volume up.
- **Mono audio off:** Settings → Accessibility → Audio.

**Laptop = Hamza (the guardian) and the presenter view.** Open these tabs in Chrome:
1. **Console:** https://askmunshi.vercel.app/console. It's the projector view for the pitch, not part of the app:
   - "What a bystander sees": Ammi's screen, which only ever shows the screen's name.
   - "What she hears": captions of what Munshi says into her earphones (demo only).
   - "What the bank received": only payment fields; no audio, no transcript.
   - Five attack buttons, which should all come back **Blocked**.
   - **Reset demo** puts the balance and payees back. Press it before each test.
2. **Guardian:** https://askmunshi.vercel.app/guardian. Click **Turn on alerts** and allow notifications.

**Bills and QR codes:** printing is best. Otherwise open them full screen on the laptop:
- Bill: https://askmunshi.vercel.app/demo/bills/A_english.png
- Shop QR code (Al-Madina Store, Rs 1,200): https://askmunshi.vercel.app/demo/qr/test-merchant-al-madina-store-rs1200.png
- Ali Khan's QR code: https://askmunshi.vercel.app/demo/qr/test-p2p-ali-khan.png

**How Munshi's controls work**
- The **first tap speaks** the button's name. **Tap again** (or hold) to use it.
- **To talk:** press and hold anywhere on the screen, speak, then let go.
- **If it keeps mishearing you,** open https://askmunshi.vercel.app/verbi?dev=1 and type what you would say in the bar at the bottom.

---

## T1. The main demo (15 min) → [#33](https://github.com/wajih-rathore/munshi/issues/33)

**Steps**
1. On the phone, open https://askmunshi.vercel.app/bank and tap **Sign in with passkey**. Use your fingerprint.
   - Pass: the bank home shows **Rs 84,350**.
2. Tap **Talk to your bank** and complete onboarding:
   - Language: **English**.
   - Screen reader: **No**.
   - Hold to start.
   - **Earphones**.
   - Hold the thumbprint, then your fingerprint.
   - Add someone you trust.
   - Learn the sounds: listen to each.
3. Hold and say **"what's my balance"**.
   - Pass: you hear "eighty four thousand three hundred fifty rupees".
4. Say **"send five thousand to Ali Khan"**. Listen to the read-back, hold the thumbprint, then your fingerprint.
   - Pass: you hear "Done", and the bank home shows **Rs 79,350**.
5. Say **"send 5000 to Ali"**.
   - Pass: it asks **"Ali Khan or Ali Raza?"** Answer it, then say "cancel".
6. Say **"what did I spend yesterday"**.
   - Pass: it reads a recent payment.
7. Repeat steps 3–4 in a **noisy room** and in a **quiet room**.
   - Pass: it hears you correctly, or asks again. It never guesses a wrong amount or person.

## T2. Scam pause and Family Guard (10 min) → [#33](https://github.com/wajih-rathore/munshi/issues/33)

**Steps**
1. Press **Reset demo** on the console.
2. Put the laptop's guardian tab in the **background**: switch to the console tab.
3. On the phone, open https://askmunshi.vercel.app/verbi?dev=1, tick **On a call** at the bottom, then hold and say **"send fifty thousand to Bilal Ahmed"**.
   - Pass: Munshi pauses and asks **"Is someone on the phone asking you to do this?"**, and tells you why.
4. On the laptop:
   - Pass: a notification appears with **no amount and no name**.
   - Click it. Pass: the guardian alert opens.
5. Click **Block transfer**.
   - Pass: the phone says Hamza stopped it, and the balance is unchanged.
6. Repeat steps 3–4, but this time **press and hold "Hold to allow"** on the laptop.
   - Pass: the phone asks for the thumbprint and your fingerprint, then pays.
7. Check the console.
   - Pass: it shows **"Audio received: none"** and **"Transcript received: none"**.
8. **Optional (needs a second Android phone as Hamza):** open /guardian there, turn on alerts, **lock that phone**, and repeat step 3.
   - Pass: its notification arrives within about 30 seconds. Note the delay.

## T3. Camera: bill and QR codes (5 min) → [#33](https://github.com/wajih-rathore/munshi/issues/33), [#31](https://github.com/wajih-rathore/munshi/issues/31)

**Steps**
1. Say **"pay my electricity bill"** and point the phone at the bill.
   - Pass: you hear guidance ("move closer…") and soft beeps that speed up, then a steady tone, then the bill is read out (LESCO, Rs 12,847, due 18 December). Tap **Pay this bill** to pay it.
2. Say **"scan a QR code"** and point at the shop code.
   - Pass: it says **Al-Madina Store, Rs 1,200**.
3. Point at **Ali Khan's** code.
   - Pass: it says **Ali Khan**.
4. **Blindfolded test:** close your eyes and frame the bill using only the beeps and voice.
   - Pass: it's read within **20 seconds**, and the spoken prompts are clear over the beeps.

## T4. Scam X-ray and freeze (3 min) → [#33](https://github.com/wajih-rathore/munshi/issues/33)

**Steps**
1. Say **"is this a scam: your account is blocked, share your OTP"**.
   - Pass: it says it's a scam and why.
2. Say **"freeze my account"**.
   - Pass: it confirms the account is frozen.
3. Say **"unfreeze"** and use your fingerprint.
   - Pass: the account is unfrozen.

## T5. Vibrations and silent mode (3 min) → [#29](https://github.com/wajih-rathore/munshi/issues/29)

**Steps**
1. Open https://askmunshi.vercel.app/dev/onboarding and go to **Learn the sounds**. Ask a teammate to play success, failure and warning in random order while your eyes are closed.
   - Pass: you name the right one **9 times out of 10**, and you feel the short taps (not understood, cancelled).
2. Put the phone on **silent**, then do one payment from T1, step 4.
   - Pass: you still know what is happening.

## T6. Hold the phone to your ear (5 min) → [#36](https://github.com/wajih-rathore/munshi/issues/36)

Do this on **the phone you will demo on**, plus any other phones you have.

**Steps**
1. Open https://askmunshi.vercel.app/dev/ear. Lay the phone **flat**, tap **Start**, and stay quiet during the beeps. Note the verdict:
   - Stereo LEFT/RIGHT
   - Mono
   - Inconclusive (turn the volume up and run it again)
2. Hold the phone to your ear like a call, then tap **Play clip on LEFT** and **Play clip on RIGHT**.
   - Pass: one of them is clearly in your ear, and a friend **1 metre away can't make it out**.
3. Turn on private play, then raise and lower the phone.
   - Pass: the clip plays only while the phone is at your ear.
4. Tap **Copy results** and paste them into [#36](https://github.com/wajih-rathore/munshi/issues/36) with the phone model.

## T7. Urdu (10 min) → [#44](https://github.com/wajih-rathore/munshi/issues/44)

**Best done by a native Urdu speaker.**

**Steps**
1. In Munshi go to Menu → **Settings** → **Language** → **اردو**.
2. Say each of these, and finish the payment:
   - **"mera balance kitna hai"**
   - **"Ali Khan ko paanch hazaar bhej do"**
   - **"bijli ka bill dena hai"**
   - **"ruk jao"**
3. Check what you hear:
   - Is the Urdu voice natural?
   - Are numbers and names read correctly?
4. Check what you see:
   - Is every word on screen natural and respectful?
   - Screenshot anything that is wrong and say what it should be.

## T8. TalkBack (10 min) → [#30](https://github.com/wajih-rathore/munshi/issues/30)

Do this test last.

**Steps**
1. Turn on TalkBack: Settings → Accessibility → TalkBack, or hold **both volume keys for 3 seconds**. With TalkBack on:
   - swipe right or left to move between items;
   - double-tap to press.
2. In Munshi go to Settings → **Screen reader: on**.
3. Do these four tasks:
   - Ask for the **balance**.
   - **Pay Ali Khan**: on the thumbprint, **double-tap twice**, or double-tap and hold.
   - Do the **scam pause** from T2.
   - **Cancel**.
4. Pass when all of these hold:
   - Each task is done without looking.
   - **Only one voice** speaks at a time.
   - Every button is read with a sensible name.
5. Turn TalkBack off with both volume keys.

## T9. Install to home screen (1 min) → [#33](https://github.com/wajih-rathore/munshi/issues/33)

**Steps**
1. In Chrome, open the **⋮** menu → **Add to Home screen**.
2. Open it from the home screen.
   - Pass: it opens full screen with the Munshi icon.

---

**Something broken that isn't covered here?** [Open a bug report](https://github.com/wajih-rathore/munshi/issues/new/choose).
