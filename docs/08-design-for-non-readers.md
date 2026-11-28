# Designing for people who can't read, can't see, or are new to phones

Ideation from 2026-11-27. These are design requirements; DESIGN.md must absorb them.

**Users**
- 37% of Pakistanis aged 10+ can't read (56% of rural women).
- 4.3M people have difficulty seeing.
- 13.5M people are over 60.

**What they share:** text is a barrier. **What they bring:** cash habits, numbers, colours, voices, faces and the thumbprint.

## Principles
1. **Voice first, screen second.**
   - Every screen speaks itself on arrival: one short sentence, then what you can do.
   - Every control speaks its name when touched.
2. **Touch to hear, hold to do.** This is built-in "explore by touch" for everyone, not only TalkBack users.
   - A first tap speaks the label.
   - A hold (or a second tap) acts.
   - Accidental taps never move money.
3. **Meaning without words.** Each action has one fixed icon, one fixed colour and one fixed earcon everywhere. Never icon-only: a short label sits under every icon for people who can read and for screen readers.
4. **One thing per screen.**
   - One primary action, placed in the bottom thumb zone, with huge targets (at least 64 px on Verbi surfaces).
   - Never more than 3 choices visible at once.
5. **No typing, ever.** Input comes from voice, the camera (bill, QR, note), pickers or faces. There are no text fields in Verbi.
6. **Numbers are the exception.** Many people who can't read words can read digits and recognise notes.
   - Where an amount must appear (the host bank app; Open or low-vision mode), show **big digits plus the rupee note colours**.
   - Pakistani notes are known by colour: Rs 10 green, 20 orange, 50 purple, 100 red, 500 deep green, 1000 blue, 5000 mustard/brown. Use stylised note chips, not banknote photos.
7. **"Count it like cash."** This is the amount picker when speech fails: tap note chips to build the amount. "5000, 5000, 1000" makes Rs 11,000, spoken back as it builds. It's a mental model everyone already has.
8. **Faces, not names.** Payees show a photo or a coloured avatar and are spoken by name. "Ali Aan" and "Sagar Mehmood" look different, not just read differently.
9. **The thumbprint is a signature people already use.** People who can't sign use a thumb impression (*angootha*) on documents.
   - The **hold-to-confirm control is a thumbprint** that fills as you hold.
   - It's culturally familiar, it says "I am signing this", and it maps onto the passkey.
10. **Calm pace.**
    - No timeouts that rush.
    - "Say that again" or a two-finger tap repeats.
    - Cancel is always one gesture away.
    - Risky actions get a spoken pause, not a red alarm.
11. **Trust you can see.**
    - The bank's mark is always present.
    - The guardian's face appears when Family Guard is on ("Wajih is watching over big transfers").
    - Receipts are spoken and shown as a big tick plus the note colours.
12. **Onboarding without reading.** A 30-second narrated walkthrough with large illustrations.
    - Each step is one gesture you actually perform (hold to talk, hold the thumbprint, hear the success sound).
    - No paragraphs.
13. **Low vision.** Large type, high contrast (7:1 or better), zoom never disabled, and nothing important conveyed by colour alone.

## Where each principle shows up
| Surface | Applied |
|---|---|
| A1 Bank home | Big balance digits; faces row for recent payees; the Verbi entry shows a speaking-face/ear glyph plus the label "Talk to your bank" |
| B2 Verbi home | Speaks on arrival; hold anywhere to talk; no text except a dim status line |
| B3 Confirm | **Thumbprint hold** fills over 1.5 s with rising haptics; the payee's face is shown; the amount is spoken (not shown in Private mode) |
| B4 Camera | Spoken framing guidance; the result is spoken; the note result shows the note-colour chip |
| B6 Menu | 3 big tiles per view, each with an icon, colour, short label and spoken label |
| Amount fallback | "Count it like cash" note chips |
| C1 Guardian | The parent's face plus a plain-language reason; Block is the biggest button |
