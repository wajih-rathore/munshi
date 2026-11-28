# Testing Munshi on a real phone

Automated tests cover the logic. These checks need a person and a real Android phone. Each takes 1-15 minutes, so split them across the team.

## Before you start

**Phone (Nasreen, the user)**
- Android with Chrome, a screen lock and a fingerprint set up, signed in to a Google account (passkeys need it).
  Have an iPhone? Run scenarios 1–3 in Safari too and note what differs (no vibration is expected).
- Media volume up. **Mono audio off:** Settings > Accessibility > Audio.
- Earphones (wired or Bluetooth).

**Laptop (Wajih, the guardian, plus the presenter view).** Two Chrome tabs:
1. **Console:** https://askmunshi.vercel.app/console. The projector view, not part of the app. It shows what a bystander sees (only the screen's name), what she hears (captions), what the bank received (payment fields only), and five attack buttons that should all say **Blocked**.
2. **Guardian:** https://askmunshi.vercel.app/guardian. Click **Turn on alerts** and allow notifications.

**Press Reset demo on the console before each scenario.** It restores the balance (Rs 84,350) and the payees: Akif Jawad, Wajih Rathore, Ali Aan, Sagar Mehmood.

**Bills and QR codes:** print them, or open them full screen on the laptop.
- Bill (LESCO, Rs 12,847): https://askmunshi.vercel.app/demo/bills/A_english.png
- Shop QR (Madina General Store, Rs 1,200): https://askmunshi.vercel.app/demo/qr/test-merchant-al-madina-store-rs1200.png
- Ali Aan's QR: https://askmunshi.vercel.app/demo/qr/test-p2p-ali-aan.png

**Controls:** the first tap on a button speaks its name; tap again to use it. To talk, press and hold anywhere on the screen, speak, let go. If it keeps mishearing you, open `/verbi?dev=1` and type what you would say.

**Reporting:** comment on the issue named under **Report**: step number, pass or fail, one line on what happened. Attach a screen recording for every fail.

---

## 1. Sign-in and the main demo (15 min)

**You need:** the phone.

**Steps**
1. Open https://askmunshi.vercel.app/bank, tap **Sign in with passkey**, use your fingerprint.
2. Tap **Talk to your bank**. Onboarding: language **English**, screen reader **No**, hold to start, **Earphones**, hold the thumbprint then use your fingerprint, add someone you trust, listen to each sound.
3. Hold and say "what's my balance".
4. Hold and say "send five thousand to Ali Aan". Listen to the read-back, hold the thumbprint, then use your fingerprint.
5. Hold and say "send money to Akif". When it asks how much, say "cancel".
6. Hold and say "what did I spend yesterday".

**Pass if**
- Step 1: bank home shows **Rs 84,350**.
- Step 3: you hear "eighty four thousand three hundred fifty rupees".
- Step 4: you hear "Done"; the balance becomes **Rs 79,350** only after the fingerprint.
- Step 5: it asks "How much should I send?" and then cancels.
- Step 6: it reads a recent payment (for example Madina General Store).

**Report:** [#33](https://github.com/wajih-rathore/munshi/issues/33)

## 2. Noisy room and quiet room (5 min)

**You need:** the phone, a noisy place and a quiet one.

**Steps**
1. Reset demo. In the quiet room, do scenario 1 steps 3 and 4.
2. Reset demo. In the noisy room (TV, traffic, a crowd), repeat them.

**Pass if:** it hears you correctly, or asks again. It never guesses a wrong amount or person.

**Report:** [#33](https://github.com/wajih-rathore/munshi/issues/33)

## 3. Scam pause, with the guardian blocking and allowing (10 min)

**You need:** the phone, the laptop (guardian tab open, alerts on).

**Steps**
1. Reset demo. On the laptop, switch to the console tab so the guardian tab is in the background.
2. On the phone open https://askmunshi.vercel.app/verbi?dev=1, tick **On a call** (the demo's simulated call flag; Munshi never hears a real call), then hold and say "send fifty thousand to Bilal Ahmed".
3. On the laptop, look at the notification, then click it.
4. Click **Block transfer**.
5. Repeat steps 2 and 3. This time **press and hold "Hold to allow"** on the laptop.
6. Look at the console.

**Pass if**
- Step 2: Munshi pauses, asks "Is someone on the phone asking you to do this?" and says why.
- Step 3: the notification shows **no amount and no name**; clicking it opens the alert.
- Step 4: the phone says Wajih stopped it; the balance is unchanged.
- Step 5: the phone asks for the thumbprint and your fingerprint, then pays.
- Step 6: **"Audio received: none"** and **"Transcript received: none"**.

**Report:** [#33](https://github.com/wajih-rathore/munshi/issues/33)

## 4. Guardian notification, screen locked (5 min)

**You need:** a second phone (any phone) as Wajih, plus the first phone.

**Steps**
1. On the second phone open `/guardian`, tap **Turn on alerts**, allow notifications, then **lock the phone**.
2. Reset demo. On the first phone, do scenario 3 step 2.

**Pass if:** the notification arrives (note the delay, it should be about 30 seconds or less), shows no amount or name, and tapping it opens the alert.

**Report:** [#33](https://github.com/wajih-rathore/munshi/issues/33)

## 5. Bill camera, notes and QR codes (10 min)

**You need:** the phone, the printed bill and both QR codes (or the laptop showing them full screen).

**Steps**
1. Hold and say "pay my electricity bill" and point at the bill. When it is read out, tap **Pay this bill**.
2. Hold and say "scan a QR code" and point at the shop QR.
3. Point at Ali Aan's QR.
4. If you have a rupee note, say "what note is this" and show it.

**Pass if**
- Step 1: you hear guidance ("move closer..."), soft beeps that speed up, then a steady tone, then the bill (LESCO, Rs 12,847, due 18 December).
- Step 2: it says **Madina General Store, Rs 1,200**.
- Step 3: it says **Ali Aan**.
- Step 4: it names the note's value.

**Report:** [#33](https://github.com/wajih-rathore/munshi/issues/33), [#31](https://github.com/wajih-rathore/munshi/issues/31)

## 6. Camera tone, blindfolded (5 min)

**You need:** the phone, the printed bill, a blindfold (or close your eyes).

**Steps**
1. Say "pay my electricity bill". Close your eyes.
2. Frame the bill using only the beeps and the voice. Ask a friend to time it.

**Pass if:** the bill is read within **20 seconds**, and the spoken prompts are clear over the tone.

**Report:** [#31](https://github.com/wajih-rathore/munshi/issues/31), [#43](https://github.com/wajih-rathore/munshi/issues/43)

## 7. Scam X-ray, freeze and unfreeze (3 min)

**You need:** the phone.

**Steps**
1. Say "is this a scam: your account is blocked, share your OTP".
2. Say "freeze my account".
3. Say "unfreeze" and use your fingerprint.

**Pass if:** it calls the message a scam and says why; it confirms the account is frozen; then it unfreezes after the fingerprint.

**Report:** [#33](https://github.com/wajih-rathore/munshi/issues/33)

## 8. TalkBack (10 min, do this last)

**You need:** the phone with TalkBack.

**Steps**
1. Turn on TalkBack: Settings > Accessibility > TalkBack, or hold **both volume keys for 3 seconds**. Swipe right or left to move between items, double-tap to press.
2. In Munshi: Menu > Settings > **Screen reader: on**.
3. Without looking: ask for the **balance**; **pay Ali Aan** (on the thumbprint, double-tap twice, or double-tap and hold); do the **scam pause** from scenario 3; **cancel**.
4. Turn TalkBack off with both volume keys.

**Pass if:** every task is done without sighted help, **only one voice** speaks at a time, and every button has a sensible spoken name.

**Report:** [#30](https://github.com/wajih-rathore/munshi/issues/30)

## 9. Vibrations, eyes closed (3 min)

**You need:** the phone and a teammate.

**Steps**
1. Open https://askmunshi.vercel.app/dev/onboarding and go to **Learn the sounds**.
2. Close your eyes. The teammate plays success, failure and warning in random order.

**Pass if:** you name the right one **9 times out of 10**, and you feel the short taps (not understood, cancelled).

**Report:** [#29](https://github.com/wajih-rathore/munshi/issues/29), [#33](https://github.com/wajih-rathore/munshi/issues/33)

## 10. Sounds on silent (2 min)

**You need:** the phone.

**Steps**
1. Reset demo. Put the phone on **silent**, then on **vibrate**.
2. Do one payment: scenario 1 step 4.

**Pass if:** in both modes you know what is happening.

**Report:** [#33](https://github.com/wajih-rathore/munshi/issues/33)

## 11. Hold to your ear (5 min)

**You need:** each phone you can test (the demo phone first), earphones out, a friend.

**Steps**
1. Open https://askmunshi.vercel.app/dev/ear. Lay the phone **flat**, tap **Start**, stay quiet during the beeps. Note the verdict (Stereo LEFT/RIGHT, Mono, or Inconclusive; if so turn the volume up and rerun).
2. Hold the phone to your ear like a call. Tap **Play clip on LEFT**, then **Play clip on RIGHT**. A friend stands 1 metre away.
3. Turn on private play, then raise and lower the phone.
4. Tap **Copy results** and paste them into the issue with the phone model.

**Pass if:** the phone counts as stereo; one clip is clearly in your ear; the friend can't make it out; the clip plays only while the phone is at your ear.

**Report:** [#36](https://github.com/wajih-rathore/munshi/issues/36), [#37](https://github.com/wajih-rathore/munshi/issues/37)

## 12. Urdu review (10 min, best done by a native Urdu speaker)

**You need:** the phone.

**Steps**
1. In Munshi: Menu > **Settings** > **Language** > **اردو**.
2. Say each of these and finish the payment: "mera balance kitna hai", "Ali Aan ko paanch hazaar bhej do", "bijli ka bill dena hai", "ruk jao".
3. Switch to earphones mode and ask for a "lakh" amount.
4. Read every Urdu line on screen.

**Pass if:** it understands everyday and Roman Urdu phrasing; the voice is natural; numbers and names are read correctly; "lakh" sounds right; every word is natural and respectful. Screenshot anything wrong and say what it should be.

**Report:** [#44](https://github.com/wajih-rathore/munshi/issues/44)

## 13. Install to home screen (1 min)

**You need:** the phone.

**Steps**
1. In Chrome open the **⋮** menu > **Add to Home screen**.
2. Open it from the home screen.

**Pass if:** it opens full screen with the Munshi icon.

**Report:** [#33](https://github.com/wajih-rathore/munshi/issues/33)

## 14. Notifications (3 min)

**You need:** the phone as Wajih with `/guardian` open, plus the laptop.

**Steps**
1. On `/guardian` tap **Turn on alerts**, allow notifications.
2. Put Chrome in the background, then lock the screen.
3. From the laptop, trigger the scam pause (scenario 3 step 2).

**Pass if:** the notification arrives, shows no amount or name, and tapping it opens the alert.

**Report:** [#33](https://github.com/wajih-rathore/munshi/issues/33)

---

## How to report a bug

Something broken, or not covered here? [Open a bug report](https://github.com/wajih-rathore/munshi/issues/new/choose). Say what you did, what you expected, what happened, and your phone and browser.
