# English clips for ear mode

Short recorded words that Munshi chains into a private line at the ear ("your balance is · 84 · thousand · 3 · hundred · 50 · rupees"). The browser's own voice can't be sent to one stereo channel; a recorded clip can. `src/verbi/audio/ear/clips.ts` builds the clip list, and `playback.ts` plays it on the earpiece channel.

- **What:** 116 clips. Numbers `0.wav` to `99.wav`, `hundred`, `thousand`, `lakh`, `crore`, `rupee`, `rupees`, `and`, `paisa`, and the phrases `your-balance-is`, `you-have`, `send`, `sent`, `pay`, `to`, `this-person`, `account-ending`. `manifest.json` lists each clip's words, the spelling given to the TTS, its length and size.
- **Made with:** [Kokoro-82M v1.0](https://huggingface.co/hexgrad/Kokoro-82M) (ONNX export [onnx-community/Kokoro-82M-v1.0-ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX), fp32), run offline with the [`kokoro-js`](https://www.npmjs.com/package/kokoro-js) npm package 1.2.1. Voice `af_heart`, speed 1.0.
- **Licence:** the Kokoro-82M model (and its ONNX export) and `kokoro-js` are Apache-2.0. Credit: Kokoro by hexgrad.
- **Spellings:** "lakh" was given as "laak" (the plain spelling came out as "lack") and "rupees" as "ru-pees" (stress on "pees").
- **Processing:** silence trimmed (35 dB below the loudest 10 ms frame, 10 ms kept each side, 5 ms fades), every clip at the same loudness (−20 dBFS RMS, peaks under −1 dBFS), resampled to 12 kHz, 16-bit mono WAV. 12 kHz keeps the set under 2 MB (1.9 MB) and is still clear speech for a phone earpiece.
- **Names:** a payee's name can't be recorded ahead, so the ear says "this person"; the face is on the screen.
- **Urdu:** not yet. Urdu number clips can be recorded by a teammate into `public/audio/ur/` with the same ids (issue #26).
