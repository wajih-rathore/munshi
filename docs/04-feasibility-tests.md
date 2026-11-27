# Feasibility tests (spikes)

Throwaway code lives in `~/scratch/verbi-spikes/`. It isn't the product. Delete it when done.

## Environment (paseo VM)
- **Machine:** 16 CPU cores, 47 GB RAM, no GPU. **The disk is about 90% full (about 9.9 GB free), so watch it.**
- **Android SDK:** `~/android-sdk`. The AVD is **`tf34`**: Android 14, `google_apis` x86_64, **no Play Store**, Chrome **113** (old and can't be updated), emulated back camera and sensors.
- **KVM access:**
  - Granted with `sudo setfacl -m u:wajih:rw /dev/kvm`.
  - Undo it with `sudo setfacl -x u:wajih /dev/kvm`.
  - The user is not in the `kvm` group, and the ACL resets on reboot.
- **Start the emulator** (headless):
  ```bash
  ~/android-sdk/emulator/emulator -avd tf34 -no-window -no-audio -no-boot-anim -gpu swiftshader_indirect -no-snapshot-save -memory 4096 -camera-back emulated
  ```
- **Chrome debugging setup:**
  ```bash
  export PATH=$HOME/android-sdk/platform-tools:$PATH
  adb root
  adb shell 'echo "_ --disable-fre --no-default-browser-check --no-first-run" > /data/local/tmp/chrome-command-line'
  adb shell am set-debug-app --persistent com.android.chrome
  adb reverse tcp:3000 tcp:3000          # emulator's localhost:3000 maps to the host, which counts as a secure context
  adb forward tcp:9222 localabstract:chrome_devtools_remote   # host CDP at http://127.0.0.1:9222
  adb shell am start -a android.intent.action.VIEW -n com.android.chrome/com.google.android.apps.chrome.Main -d 'http://localhost:3000/'
  ```
- **Evaluate JS in emulator Chrome:**
  ```bash
  TAB=<url-substring> node ~/scratch/verbi-spikes/emulator/cdp-eval.mjs '<expr>'
  ```
- **Screen lock:** a PIN `1234` was set on the emulator (`adb shell locksettings set-pin 1234`). It was needed for the passkey availability check.
  - Unlock: `adb shell input keyevent 82 && adb shell input text 1234 && adb shell input keyevent 66`.
- **Probe page:** `~/scratch/verbi-spikes/emulator/probe/` (`index.html` and `serve.mjs` on port 3000).

## Result 1: passkey bound to the payment. ✅ PASS (8/8)
- **Where:** `~/scratch/verbi-spikes/passkey/`.
  - Express 5 mock bank.
  - `@simplewebauthn/server` 14.1.0 and `browser` 14.0.0.
  - Playwright-core with the CDP virtual authenticator in headless Chromium 156.
- **Binding:** the challenge is the SHA-256 of canonical JSON `{payeeId, payeeName, amount(toFixed 2), currency, nonce, expiry}`, passed as a `Uint8Array`. The server rebuilds the challenge from the stored intent. Single use is enforced (marked used before the first await). The expiry is 60 s. `requireUserVerification: true`.
- **Tests:**
  - happy path ✔
  - amount tampered ✔ rejected
  - payee swapped ✔ rejected
  - replay ✔ rejected
  - cross-intent replay ✔ rejected
  - expired ✔ rejected
  - no user verification ✔ rejected (both client and server side)
  - Re-run by me and confirmed 8/8.
- **Run:**
  ```bash
  cd ~/scratch/verbi-spikes/passkey && node --test
  ```
- **Limits:**
  - The authenticator signs a hash and never displays the amount, so a compromised client could show one thing and sign another.
  - **Secure Payment Confirmation** (browser-rendered payee and amount) closes that gap. It's available in Chromium (`PaymentRequest` accepts the method) but isn't built yet.

## Result 2: what emulator Chrome (Android 14, Chrome 113) can do
Probed via CDP on 2026-11-27.

| Capability | Result | Meaning for Verbi |
|---|---|---|
| Secure context via `adb reverse` to localhost | ✅ | Mic, camera and passkey APIs work in tests |
| `speechSynthesis` voices | ✅ **64 voices, including `ur_PK`**, en_US, en_GB, en_IN, hi_IN, pa_IN (Gurmukhi) | **Free on-device Urdu and English TTS through the browser.** Audible quality is not verified, since the emulator has no audio. Voices loaded after the first `speak()` |
| `webkitSpeechRecognition` | ✅ present | The API exists. Actual recognition isn't tested: there's no mic input into the emulator. Needs a real phone, or test via Gemini with audio files |
| Platform authenticator (passkeys) | ❌ false with no screen lock, ✅ **true after setting a PIN** | Creating a passkey may still need a Google account on the device. Not tried yet |
| Conditional mediation (passkey autofill) | false | Not needed |
| Media devices | audioinput, videoinput, audiooutput | Camera tests possible (emulated camera) |
| `BarcodeDetector` | ✅ supports `qr_code` (and 12 other formats) | **Raast and merchant QR scanning with no library** |
| `TextDetector` (native OCR) | ❌ | Use tesseract.js or Gemini |
| `navigator.vibrate`, `DeviceMotionEvent`, Wake Lock, Notifications, Service Worker, Push, PaymentRequest | ✅ all present | Haptics, shake-to-lock, a screen that stays on, Family Guard push, SPC |
| `setSinkId` (choose the audio output device) | ❌ | We can't force earphone output from the web. Rely on the user's choice (as the v1 spec assumed) |

## Result 3: Urdu speech with free local tools. ⚠️ Usable for a demo, not for production
- **Where:** `~/scratch/verbi-spikes/urdu-speech/` (**3.3 GB**: venv about 1.5 GB, HF cache about 1.8 GB. Delete it when done).
- **Setup:** 16-core CPU with no GPU, under load (load average about 9), so timings are pessimistic.
- **STT test:** FLEURS `ur_pk`, 20 utterances (221 s of audio).

| STT model | WER | CER | Real-time factor | Script |
|---|---|---|---|---|
| faster-whisper small | 38.4% | 14.0% | 0.83 | Urdu ✅ |
| faster-whisper large-v3-turbo | **24.8%** | **8.2%** | 2.63 (slower than real time on this CPU) | Urdu ✅ (never Devanagari or Latin) |

**TTS: Meta MMS-TTS Urdu**
- **Speed:** about 2.2 s to synthesise 2–5 s of audio.
- **Round-trip intelligibility** (TTS, then large-v3-turbo, then character error rate):
  - Urdu mean CER **0.083**. Sentences with 0.000: "send 5,000 to Ali Khan" and the new-payee scam warning.
  - **Numbers are the weak spot.** "Your electricity bill is 4,230 rupees" came back garbled (CER 0.256). "Sent successfully" scored 0.192.
  - The English MMS baseline had a mean CER of 0.191, inflated by numerals versus spelled-out words. It also mangled names ("Ali Khan" became "a Lycan").
- **Licence:** MMS-TTS is **CC-BY-NC**, so it's fine for the demo but **can't be used commercially**. faster-whisper is MIT.
- **Audio files:** `wav/mms_ur_{1..8}.wav` and `wav/mms_en_{1..8}.wav`.

**Verdict**
- Free local Urdu STT (large-v3-turbo) is usable for a demo but too slow on CPU for live use, and weakest on amounts and names.
- Free local Urdu TTS is understandable but garbles numbers, and its licence is non-commercial.
- For Urdu: use **Android's built-in `ur_PK` voice** (free, on-device; audible quality not yet heard), or Uplift or Azure. For speech input use **Gemini Live or Google Chirp `ur-PK`**.
- **This doesn't block the English-first plan.**

## Result 4: camera guidance and bill OCR. ✅ WORKS on synthetic bills (real photos untested)
- **Where:** `~/scratch/verbi-spikes/camera-ocr/` (160 MB).
- **Test material:**
  - Bills: `out/bills/{A_english,B_naskh,C_nastaliq}.png`.
  - Fake-camera video: `out/video/bill_walkthrough.mjpeg`. Chromium accepts MJPEG for `--use-file-for-fake-video-capture`; Playwright's ffmpeg lacks y4m.

**Spoken framing guidance** (jscanify + opencv.js, detection at 360x480):

| Segment | Detected | Guidance | Correct |
|---|---|---|---|
| Cut off on the left | 139/139 | "move left" | ✅ |
| Too far | 120/120 | "move closer" | ✅ |
| Centered, tilted 3° | 139/139 | "hold still" ×4, then "captured" | ✅ |
| Heavy blur | 17/55 | "hold still" 55/55 (Laplacian-variance sharpness check, threshold 200) | ✅ |
| Centered after blur | 129/129 | "hold still", then "captured" | ✅ |

- **Speed:** 24 ms median per frame (95th percentile 43 ms) at 360x480. Full 720x960 is too slow at 84 ms. Don't pad the frame edges, because that broke the "move left" case.
- **Caveat:** the blur threshold is tuned to this video. Untested: cluttered scenes, hands, a white table.

**OCR** (tesseract.js 7, tessdata_fast). Each cell is fields correct over images tested (full PNG plus the jscanify-warped crop):

| Bill | Language | Amount | Due date | Ref | Time |
|---|---|---|---|---|---|
| English | eng | 3/3 | 3/3 | 3/3 | 1.1 s |
| Naskh | eng+urd | 2/2 | 2/2 | 0/2 | 1.6 s |
| Nastaliq | eng+urd | 2/2 | 2/2 | 2/2 | 1.5 s |
| Any | urd only | 0 | 0 | 0 | (n/a) |

- Urdu bills "passed" only because the numbers are Latin digits and a fallback heuristic found them. Real Urdu reading is poor: 7/7 keywords found on Naskh, but only 1–2/7 on Nastaliq.
- The warp from a 1440x1920 still takes 0.4–0.6 s and OCRs as well as the clean PNG.

**Currency datasets**
- The Kaggle CC0 PKR set downloads **without a key** (28 MB): `https://www.kaggle.com/api/v1/datasets/download/mouzanraza/pakistani-original-currency`.
- Roboflow **needs** a free account and API key.

**Verdict:** in-browser guidance plus English OCR works for free. Urdu text, label-based fields and real-world photo noise need a **vision LLM (Gemini)** on the warped crop.

## Not yet tested (needs input)
- Anything using **Gemini**: intents, Gemini Live in Urdu and English, vision on bills and notes. **This needs a Gemini API key.**
- Creating a passkey on the emulator, which may need a Google account. Real fingerprint on a real phone.
- Real speech recognition with a microphone (needs a real phone).
- Raast QR decoding against real bank-issued QR codes.
