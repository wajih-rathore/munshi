# DESIGN.md: Munshi + Sahulat Bank design system

Every UI agent reads this, `docs/PRODUCT.md` and `docs/08-design-for-non-readers.md` before writing JSX or CSS. Four surfaces, one PWA: the **Sahulat Bank** host app (A), the **Munshi** module (B), **Family Guard** on the guardian's phone (C) and the **presenter console** on the projector (D).

- **Values live in code.** `src/app/globals.css` (`@theme`) is the source of truth for every token; the tables here mirror it. Shared components live in `src/ui/` and are shown in every state at **`/dev/ui`**. Sounds, vibrations and speech live in `src/verbi/audio/`. Every user-facing string lives in `src/lib/i18n/en.ts`.
- Contrast ratios were computed with the WCAG 2.x luminance formula.
- Build with what exists. If a screen needs a component that is not here, add it to `src/ui/`, show it on `/dev/ui`, and add a row to §5.

## 1. Direction

1. **Day and night.** Sahulat Bank is daylight: porcelain-white ground and cobalt ink, taken from Multan's blue pottery (cobalt on white glaze). Munshi is night: a near-black surface that looks switched off to a bystander. The Munshi entry on the bank home is a **piece of the night set into the day**; tapping it lets the slab grow to fill the screen. That transition is the product story: a module dropped into a bank's app.
2. **Meaning without words.** Every action owns one icon, one colour and one sound everywhere. Money is drawn as rupee-note colours and digits, people as faces, approval as a thumbprint.
3. **Hyperlegible and flat.** Atkinson Hyperlegible Next for every word, Lexend's plain digits for money, big tabular numbers, 2–2.5 px strokes, flat surfaces. Motion only shows state.

**Signature moves:** on the bank, the night slab set into a cobalt header; on Munshi, *the Line* (one horizontal stroke that listens, thinks and speaks) and the *thumbprint* that fills as you hold.

### Named rules

- **Shape tells the kind.** Rounded square = an action. Circle = a person. Note-shaped rectangle = money. Thumbprint = your signature. Never mix them (no round action buttons, no square avatars).
- **Yellow is the user's.** `signal` is only ever the user's hand or voice: the talk line while listening, the thumbprint fill, Munshi's primary buttons, the Munshi focus ring. If Munshi does something on its own, it is never yellow.
- **Semantic colours keep their meaning.** Green = done/safe, orange = careful, red = stopped. They never decorate, never identify an action, never fill a whole screen.
- **Debits are never red.** A sign (`−` / `+`) and weight carry direction; only credits get green.
- **Blocked is green on the console.** Colour follows the outcome for the customer, not the word.
- **The screen is a witness on Munshi.** It shows state (listening, holding, done), never names or amounts, which are speech only.

### References (take exactly this, leave the rest)

| Surface | Reference | Take | Leave |
|---|---|---|---|
| A Bank | **Multani blue pottery** (material) | Cobalt on white glaze; the logo is one tile with an inlaid diamond | Floral pattern as wallpaper |
| A | **Monzo** account home | Balance is the one big number; activity sits right under it; debits never red | Hot coral, emoji categories |
| A | **Nubank / JazzCash** quick actions | One row of labelled actions with plain verbs | Ten-tile grids, promo carousels |
| B Munshi | **Apple Watch Walkie-Talkie** | Yellow on black; press and hold to talk; a tap-to-toggle alternative | Contact cards |
| B | **Be My Eyes** home | One enormous action, nothing competing | Its blue |
| B | **Seeing AI** document channel | Spoken edge guidance and auto-capture when steady | Dense channel carousel |
| B | **Google Lookout** | Modes named by a noun: Bill / Note / QR | Small labels |
| B | **The *angootha*** (thumb impression on documents) | The signature people who can't sign already use | Ink-pad skeuomorphism |
| C Guardian | **iOS Ask to Buy** | Who asks, for what, one decision | Small system-alert scale |
| C | **UK bank scam interstitials** | "Is someone asking you to do this?"; reasons as facts | Long questionnaires |
| D Console | **OBS multiview** + **broadcast captions** | Labelled panes on black, a red tally, roll-up captions | Thumbnail panes, all caps |
| D | **GitHub Checks list** | Each attack is a row: mark, verdict, one-line reason | Collapsible detail |

## 2. Tokens

### 2.1 Surfaces and semantic roles

Wrap every screen in `<Surface kind="bank | verbi | guardian | console">` (`src/ui/Surface.tsx`). It sets `data-surface`, `color-scheme` and the role variables below. **Components use roles, never raw palette names**, so one component works on all four surfaces.

| Role (Tailwind) | bank | verbi | guardian | console |
|---|---|---|---|---|
| `canvas` (page) | `porcelain` | `void` | `porcelain` | `stage` |
| `raised` (rows, sheets) | `white` | `void-raised` | `white` | `stage-panel` |
| `fg` | `ink` | `chalk` | `ink` | `stage-text` |
| `fg-2` | `ink-2` | `chalk-dim` | `ink-2` | `stage-text-2` |
| `line` (control borders, 3:1) | `edge` | `rule` | `edge` | `stage-rule` |
| `divider` (decorative dividers) | `hairline` | `void-raised` | `hairline` | `stage-panel` |
| `primary` / `on-primary` | `cobalt` / `white` | `signal` / `void` | `ink` / `porcelain` | `stage-text` / `stage` |
| `primary-press` | `cobalt-deep` | `signal-press` | `ink-press` | `stage-text-2` |
| `focus` | `cobalt-deep` | `signal` | `ink` | `stage-text` |
| `good` / `warn` / `stop` | `credit` / `caution` / `error` | `go` / `heed` / `halt` | `credit` / `caution` / `error` | `blocked` / `heed` / `passed` |

Per-surface sizing variables (set by `Surface`): `--control-h` 56 px bank and guardian, 72 px Munshi, 88 px console; `--control-text` 17 px / 28 px / 24 px; `--control-radius` 12 px, 4 px on the console; `--ring` (focus width) 3 px light, 4 px dark.

### 2.2 Palette

**A. Sahulat Bank and C. Guardian (light)**

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `porcelain` | `#F3F4F0` | Page | |
| `white` | `#FFFFFF` | Rows, sheets, cards | |
| `ink` | `#15171C` | Text, icons | 16.2:1 porcelain |
| `ink-2` | `#4E5560` | Secondary text | 6.8:1 porcelain, 7.5:1 white |
| `hairline` | `#DADBD7` | Dividers only (decorative) | |
| `edge` | `#82878C` | Control borders | 3.3:1 porcelain, 3.6:1 white |
| `cobalt` | `#1F48AE` | Brand: header band, primary buttons, active nav, links | white on it 8.1:1; on porcelain 7.3:1 |
| `cobalt-deep` | `#153585` | Pressed, focus ring | 10.1:1 porcelain |
| `cobalt-tint` | `#E1ECFF` | Selected chip / row | cobalt on it 6.8:1 |
| `credit` | `#21763C` | `+Rs` amounts, success | 5.6:1 white |
| `caution` | `#8D5406` | Warning text | 5.6:1 porcelain |
| `error` | `#B32322` | Errors (always with icon + words) | 6.6:1 white |
| `alert-wash` / `alert-ink` | `#FCEFD2` / `#5A3300` | Guardian alert card / its icon and title | 9.7:1; `ink` on wash 15.7:1 |
| `ink-press` | `#000000` | Guardian primary pressed | |

**B. Munshi (dark)**

| Token | Hex | Use | On `void` |
|---|---|---|---|
| `void` | `#08080A` | Everything. Not `#000`: no OLED smear | |
| `void-raised` | `#1A1916` | Selected segment, inner disc. Never a card | |
| `chalk` | `#F2EFE6` | Text. Not `#FFF`: less halation | 17.4:1 |
| `chalk-dim` | `#B4AE9F` | Status strip, idle line, hints ("dim" is still AAA) | 9.1:1 |
| `rule` | `#6E6960` | Thumbprint track, borders | 3.7:1 (non-text) |
| `signal` / `signal-press` | `#FFC629` / `#E6AD00` | **User only** | 12.7:1; `void` on it 12.7:1 |
| `go` / `heed` / `halt` | `#5FD99A` / `#FF9E4A` / `#FF6B6B` | Done / careful / stopped | 11.3 / 9.8 / 7.2 |

**D. Console (projector dark):** `stage #0A0B0D`, `stage-panel #121418`, `stage-rule #646A76` (2 px borders, 3.6:1), `stage-text #F4F3EE` (17.7:1), `stage-text-2 #BDC1C8` (10.2:1; nothing dimmer exists), `tally #A51F1B` (LIVE chip; white text on it 7.5:1), `blocked #45D483`, `passed #FF7B7B`.

### 2.3 Action identity (icon + colour + sound)

One fixed identity per action, used by the bank's quick actions, the Munshi menu, receipts and the console. Defined once in `src/ui/actions.ts`; render it with `<IconLabel action="send" />`. Tiles are rounded squares filled with the action colour; the icon is always `tile-ink #101114` (10–11:1 on every tile, 11:1 tile-on-`void`). Colours are OKLCH L 0.82 C 0.11, hues kept ≥ 35° from the semantic green, orange, red and yellow.

| Action | Label (en.ts) | lucide icon | Tile | Sound motif (§6.2) |
|---|---|---|---|---|
| `talk` | Talk | `AudioLines` | `signal` | = Listening start |
| `balance` | Balance | `Wallet` | `act-balance #60DBD4` | one bell |
| `recent` | Recent | `History` | `act-recent #7ECEFF` | two notes down |
| `send` | Send money | `Send` | `act-send #B6BCFF` | two notes up |
| `bill` | Pay bill | `ReceiptText` | `act-bill #E2ADF3` | three notes up |
| `scan` | Scan | `ScanLine` | `act-scan #FDA6C8` | double shutter blip |
| `check` | Check a message | `MessageSquareWarning` | `act-neutral #DADCD4` | question (up) |
| `freeze` | Freeze | `Snowflake` | `act-neutral` | low hold |
| `settings`, `help`, `repeat`, `cancel` | Settings, Help, Say again, Cancel | `Settings2`, `CircleHelp`, `Repeat`, `X` | `act-neutral` | tick |

The five money actions get hues; protection and system actions share the neutral tile and are told apart by icon and sound. Colour is never the only cue: icon, label and sound always travel with it.

### 2.4 Rupee notes (money)

Stylised note chips, never banknote photos. A note is a 2:1 rectangle (`rounded-note` 6 px) with an inner print margin (2 px line inset 4 px), a portrait-window circle at the right and the digits large at bottom left. No `Rs` label: it was too small to read at 7:1 on the blue, red and purple notes, and the chip is already named "1000 rupee note". Text colours give ≥ 4.4:1 (digits are ≥ 20 px bold, so 3:1 is the floor).

| Note | Fill | Digits | Note | Fill | Digits |
|---|---|---|---|---|---|
| Rs 10 green | `#3F7A28` | white 5.2:1 | Rs 500 deep green | `#005C41` | white 8.1:1 |
| Rs 20 orange | `#E98A35` | `tile-ink` 7.3:1 | Rs 1000 blue | `#1870A1` | white 5.4:1 |
| Rs 50 purple | `#79438F` | white 7.0:1 | Rs 5000 mustard | `#C1983A` | `tile-ink` 7.0:1 |
| Rs 100 red | `#B63132` | white 6.0:1 | | | |

Tokens: `note-10` … `note-5000`. A note's red or green is the note's own colour, not a status.

### 2.5 Faces (people)

`<Face name photo?>`: a photo (demo avatars live in `public/demo/faces/<id>.svg`, neutral IDs mapped in `src/ui/faces.ts` so no name reaches an image address), else a circle in one of six deep tones with white initials (first letter of the first and last word). Tones are picked by a hash of the name, or pinned with `tone` when two similar names must differ (Ali Aan `tone=0`, Sagar Mehmood `tone=3`). Tones: `#934C3A` brick, `#876125` ochre, `#526D34` olive, `#2E6D7F` slate, `#6C5594` plum, `#396F64` pine (white initials 5.6–6.3:1; circle on `void` ≥ 3.2:1). Sizes 40 / 56 / 72 / 96 px. Deep tones keep faces from being read as action tiles (light) or notes (rectangles).

### 2.6 Typography

**Atkinson Hyperlegible Next** (Braille Institute; built to separate look-alike characters; variable 200–800) for every word on every surface, via `next/font/google` as `--font-atkinson` → Tailwind `font-sans`.

**Lexend** for money digits only → `font-digits` (`Amount`, `NoteChip`, the `CashCounter` total, countdowns). Atkinson draws a slashed zero (to tell 0 from O in codes); on money it reads as an unfamiliar "Ø" to people who know digits from notes and phone keypads, and amounts never mix letters with digits. Lexend's plain, open, wide digits match the notes. The same digits face on the bank, Munshi and the guardian phone matters for people who read only digits. Digits inside words (dates, phone numbers, quoted amounts) get it too: `font-sans` starts with a ten-glyph Lexend subset (`src/app/fonts/lexend-digits.woff2`, `unicode-range: U+0030-0039`), so every 0–9 in Atkinson text is Lexend's and Atkinson stays the primary font for line metrics. `font-mono` keeps its own zero.

**Atkinson Hyperlegible Mono** only for the console's "bank received" payload (data, not costume) → `font-mono`.

**Noto Nastaliq Urdu** for Urdu words when a Munshi screen is in Urdu (`lang="ur" dir="rtl"` on the surface, `globals.css`). Atkinson stays first in the stack (after the digits-only face), so Latin names keep Atkinson. Nastaliq is wider than Atkinson and its tall letters reach about twice the size above the baseline, so in Urdu `text-v-lg` and `text-v-md` are one step smaller (40 and 32 px), the Munshi sizes get about 2× line height, headlines and state words get 0.6em of room above (the line box uses Atkinson's metrics), wrapping labels get 2× line height, and paragraphs wrap `pretty` (no word alone on the last line). Amounts keep `font-digits` at their usual size.

Amounts, counters and tables always use `tabular-nums`. Headings `text-balance`, paragraphs `text-pretty`. Sizes are in `rem`, so the system font size scales everything.

| Token | Size / line | Weight | Where |
|---|---|---|---|
| `text-caption` | 15/20 | 500 | Bank and guardian: dates, helper lines (nothing smaller exists) |
| `text-body` | 17/24 | 400 | Bank and guardian body |
| `text-label` | 17/24 | 600 | Buttons, row titles |
| `text-title` | 20/26 | 600 | Section titles |
| `text-headline` | 24/30 | 700 | Greeting, guardian alert title |
| `text-amount` | 44/48, −0.02em | 700 | Balance, guardian amount |
| `text-v-sm` | 28/36 | 500 | **Munshi minimum**: hints, buttons, onboarding sound rows. The one exception is the status strip at 20 px (`text-title`) |
| `text-v-md` | 40/48 | 600 | Munshi state words, totals |
| `text-v-lg` | 56/62 | 700 | Munshi headlines |
| `text-v-xl` | 120/120 | 700 | Countdown |
| `text-stage-label` … `text-stage-caption` | 22 / 26 / 30 / 34 / 44 | 600 / 500 / 700 / 700 / 600 | Console (on the 1920×1080 stage) |

Nothing lighter than 500 on dark surfaces. Large text gets negative tracking (`text-amount`, `text-v-lg`); body stays at 0.

### 2.7 Space, size, radius, elevation, layers

- **Spacing:** Tailwind's 4 px steps; use 1, 2, 3, 4, 6, 8, 12, 16, 24 (4–96 px). Phone gutter 24 (`px-6`), console 32. More space above a group than inside it.
- **Targets:** `tap` 48 px (bank minimum), `touch` 64 px (Munshi minimum), `reach` 72 px (Munshi primary, guardian Block). 12 px between adjacent targets.
- **Radius:** `note` 6 · `control` 12 (buttons, rows) · `card` 16 · `tile` 18 (action tiles) · `slab` 24 (Munshi slab, segments) · `phone` 40 · `stage` 4 · circles only for faces and status dots.
- **Elevation (bank only):** `shadow-card` = `0 1px 2px rgb(21 23 28/.06), 0 6px 16px -4px rgb(21 23 28/.10)`; `shadow-sheet` = `0 -12px 32px -8px rgb(21 23 28/.18)`. Munshi and the console are flat: depth is luminance and borders. The Munshi slab has no shadow (it is a hole, not a floating card).
- **Layers:** `z-0` content · `z-10` sticky bars · `z-20` sheets and overlays · `z-30` skip link. No other values.

### 2.8 Motion

| Token | Value | Use |
|---|---|---|
| `--dur-press` | 120 ms | Press feedback: `scale(0.98)` + `primary-press` |
| `--dur-state` | 200 ms | State and colour changes |
| `--dur-screen` | 400 ms | Only the A1→B2 slab expansion and sheets |
| `--dur-hold` | 1500 ms | Thumbprint fill, hold-to-allow: **`linear`** (progress maps 1:1 to time) |
| `--dur-release` | 200 ms | Early release drains the fill: `ease-out` (asymmetric on purpose) |
| `--dur-breathe` | 6000 ms | Idle line opacity loop |
| `ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Everything that arrives or responds |
| `ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | On-screen movement, breathe loop |
| `ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | Sheets |

Rules:
- Motion conveys state, never decoration. No page-load choreography, no stagger on screens people use daily.
- Nothing flashes: no sudden full-field luminance change, including camera capture. No loop shorter than 2 s. Nothing travels more than 24 px except the slab expansion.
- `transform`, `opacity` and `clip-path` only. Never `transition: all`. Never `ease-in`.
- Gesture-tracked values follow the finger 1:1; releases use transitions or springs, never keyframes.
- **Reduced motion** (`prefers-reduced-motion: reduce`): no transforms; state changes become a 200 ms opacity crossfade; breathe and sweep stop at 80% opacity; press scale is removed (colour change stays). The thumbprint **still fills**, in place, because it carries information. Earcons and haptics are unchanged.

## 3. Interaction model

### 3.1 Touch to hear, hold to do (`SpeakOnTouch`)

For everyone, not only TalkBack users. Applies to every control on Munshi surfaces; optional on the bank.

1. **Touch** (pointer down): play the action's sound motif, then speak its label 80 ms after the motif ends. The control shows a `signal` ring ("primed").
2. **Second tap** on the primed control, or **hold** it for 600 ms: activate, with a `[15]` vibration.
3. Touching another control moves the priming; nothing expires on a timer.
4. Keyboard and screen-reader activation (`click` with `detail === 0`) activates at once: TalkBack already spoke the label.
5. **Screen-reader mode** (`setSelfVoicing(false)`, persisted): for users who run TalkBack, touch-to-hear and spoken UI feedback switch off and controls act on the first activation. Onboarding asks "Do you use TalkBack or another screen reader?" right after the language; Settings (page 3) changes it. Munshi's answers then reach TalkBack through live regions instead of its own voice, so only one voice speaks (§7.5). The talk surface is named "Talk": a double-tap starts listening, another stops it.

Accidental touches never move money: only the thumbprint does (§3.2).

### 3.2 Hold to confirm (`ThumbprintHold`)

- The thumbprint fills from the bottom over **1500 ms, linear**, with the hold tone rising 330→660 Hz and the rising vibration pattern. Letting go early drains the fill in 200 ms `ease-out`, stops tone and vibration at once, and plays *Cancelled*. Completing plays *Understood* and calls `onConfirm` (then the passkey sheet appears).
- `touch-action: none`, no long-press callout, no text selection: the browser must not steal the hold.
- **Keyboard:** hold Space (key repeat ignored). **Enter, or a screen-reader activation, arms it** ("Press again to sign") and a second activation confirms; moving focus away disarms.
- **Screen-reader mode:** every click counts as an activation, because TalkBack's double-tap can arrive as a short touch plus a click (the short touch is silent, not *Cancelled*). Double-tap twice signs; double-tap and hold (a `contextmenu`) signs at once. A full pointer hold still works. Money still needs the passkey after it. *(Verify on the demo phone, #30.)*
- `disabled` until the read-back has played once; an early press gets `vibrate(20)` and the hint "Listen first".
- The glyph is `aria-hidden`; progress is carried by sound and vibration. One polite status region announces only *Press again to sign*, *Signed* and *Cancelled*.

### 3.3 Gesture map (Munshi)

| Gesture | Action |
|---|---|
| Press ≥ 200 ms anywhere on B2 | Talk while held |
| Tap < 200 ms on B2 | Toggle listening (VAD auto-stop); serves TalkBack double-tap and tremor |
| Hold while Munshi speaks | Interrupt and talk |
| Two-finger tap | Repeat the last thing said |
| Horizontal swipe ≥ 64 px | Menu (B6) / next three tiles; **Next and Previous buttons are the single-pointer alternative** |
| Swipe down on cooldown | Cancel; the Cancel button is the alternative |

Android system Back always works and means "cancel and go back". Every path-based gesture has a button alternative (WCAG 2.5.1).

## 4. Components (`src/ui/`, shown at `/dev/ui`)

All interactive components are native `<button>` or `<a>`, have a visible text label that starts their accessible name, a `:focus-visible` ring (`outline-3 outline-focus outline-offset-3`; Munshi 4 px), `:active` press feedback and `touch-action: manipulation`. Hover styles exist only under `(hover: hover)`.

| Component | Props | States | Notes |
|---|---|---|---|
| `Surface` | `kind: "bank" \| "verbi" \| "guardian" \| "console"`, `className`, `children` | | Sets `data-surface`, roles, `color-scheme`, `min-h-dvh`, safe-area padding opt-in via `safe` |
| `Button` | `children: string` (the label; never icon-only), `variant: "primary" \| "secondary" \| "quiet"`, `icon?: LucideIcon`, `size: "md" \| "lg"`, `href?`, `onClick?`, `disabled?`, `speakOnTouch?`, `earcon?` | default, pressed, focus, disabled, primed | Height `--control-h` (lg = `reach`); primary = `primary` fill; secondary = 2 px `line` border; quiet = text with underline offset 4 |
| `SpeakOnTouch` | `label`, `onActivate`, `earcon?`, `disabled?`, `className`, `children` | idle, primed, activated | Renders a `<button>`; hook `useSpeakOnTouch` is shared with `Button`; the click rule is `clickOutcome()` in `src/ui/touch.ts` |
| `IconLabel` | `action?: ActionKey` or `icon` + `label` (+ `tone`), `layout: "stack" \| "row"`, `size: "md" \| "lg"` | | Presentational. Tile 52 px (md) / 72 px (lg), icon 26 / 36 px, stroke 2 / 2.5. Stack: label under (bank quick actions). Row: label right (Munshi menu) |
| `ListRow` | `title`, `detail?`, `leading?`, `trailing?`, `href?`, `onClick?` | default, pressed, focus | Renders `<li>`; use inside `<ul>`. Min height 64 (bank) / 88 (Munshi). Title `text-label`, detail `text-caption fg-2` |
| `Amount` | `value` (PKR), `size: "row" \| "hero"`, `signed = true` | credit, debit, unsigned | `font-digits` tabular. Signed: `−Rs 2,000` / `+Rs 60,000`, only credits green, accessible "2,000 rupees out". `signed={false}` for a balance or an amount being asked about: no sign, no colour |
| `Card` | `tone: "plain" \| "alert"`, `as?`, `children` | | Sparingly: never nested, never a grid of same cards. Plain = `raised` + `shadow-card` on bank; alert = `alert-wash`, `rounded-card`, `p-6` |
| `Face` | `name`, `photo?`, `size: "sm" \| "md" \| "lg" \| "xl"`, `tone?: 0–5`, `decorative?` | photo, initials | `role="img"` named by `name`, or `aria-hidden` when `decorative` (on Munshi the name is spoken, not in the DOM) |
| `NoteChip` | `value: Denomination` (from `contracts.ts`), `size: "sm" \| "md" \| "lg"` (64 / 112 / 152 px wide, in rem), `count?` | | `role="img"`, "1000 rupee note"; `×2` badge for counts. Put it inside a `<button>` to make it tappable |
| `CashCounter` | `onDone(amount)`, `hideTotal?`, `initial?: Denomination[]` | empty, counting, smaller notes open, private | 2×2 tray of 5000, 1000, 500, 100 (`NoteChip lg`) + "Smaller notes" (50, 20, 10, same tray). Each tap adds a note, ticks `[10]` and speaks "Plus 1000. 11000 rupees." (self-voicing) or updates a status region (TalkBack). "Take one away" (secondary) above "Done" (primary), stacked full width |
| `ThumbprintHold` | `onConfirm`, `onCancel?`, `disabled?`, `durationMs = 1500`, `size: "md" \| "lg"`, `label` (idle text, e.g. "Hold to allow"), `className` | idle, holding, armed, done, disabled | §3.2. Fills its wrapper: B3 makes it the lower half of the screen. Stays "Signed" until remounted (`key`) |
| `ThumbprintGlyph` | `progress: 0–1`, `tone: "signal" \| "go" \| "halt"`, `size`, `dashed?`, `ready?` | | Presentational ridges; used by `ThumbprintHold`, receipts and the gallery. Track: dashed `line` = disabled, solid `fg` = ready (17:1, so ready differs from disabled in brightness, not only shape), `line` under the fill while holding |
| `StatusStrip` | `privacy: "private" \| "quiet" \| "open"`, `audio: "earphones" \| "phone" \| "speaker" \| "vibration"`, `guardian?: { name, photo? }`, `frozen?` | normal, frozen | `<header>`, one quiet row, 64 px tall (`min-h-touch`), 20 px `chalk-dim`: icon + one word each for privacy and audio, the guardian as a small face with no text; frozen = `halt` + lock; the full sentence is the sr-only accessible label |
| `BankMark`, `VerbiMark` | `size` | | Cobalt tile with a white inlaid diamond; void square with a `signal` bar (the Line in miniature). Decorative next to the name |

Component rules:
- **One primary action per screen**, placed in the bottom thumb zone. At most three choices visible on Munshi.
- **No typing in Munshi.** Input is voice, camera, `CashCounter`, faces or the menu.
- **Disabled** keeps the label readable: no opacity. The control turns into a 2 px `line` outline with an `fg-2` label (9.1:1 on Munshi, 10.2:1 on the console, 6.8:1 on the bank), so the shape changes too, never colour alone; explain why in text nearby.
- **No spinners on Munshi**, no skeleton shimmer anywhere: last-known values or an em dash in `fg-2`.

## 5. Screens

### A1 Bank home (390×844, `Surface kind="bank"`)
```
┌──────────────────────────────────────┐  cobalt header band, full bleed under the status bar
│ ◆ Sahulat Bank                (bell) │  56  BankMark + name, on-cobalt; theme-color = cobalt
│ Assalam-o-alaikum, Nasreen           │      text-headline
│ Available balance          (eye)     │      text-caption, 80% white
│ Rs 84,350                            │      text-amount tabular
│ ╭──────────────────────────────────╮ │  VERBI SLAB overlaps the band edge by 44 px
│ │ [▬]  Talk to your bank           │ │  88  void fill, rounded-slab, no shadow; chalk text-title
│ │      Munshi listens and reads     │ │      chalk-dim text-caption
│ ╰──────────────────────────────────╯ │
│  [Send]  [Pay bill]  [Scan]  [Balance]│  IconLabel stack md in buttons, top-aligned (labels may wrap)
│ People                               │  text-title
│ (AA) (AR) (B) (G)                    │  Face md + first name under, horizontal row
│ Recent activity              See all │
│ (AA) Ali Aan      12 Nov  −Rs 2,000 │  ListRow + Amount; credit green only on "+"
│ [ Home ] [ Payments ] [ Cards ] [More]│  64 bottom nav, icon + label, active = cobalt
└──────────────────────────────────────┘
```
- **Slab tap:** with `motion` `layoutId`, the slab grows to full screen over `--dur-screen` `ease-out`, and the mark's bar becomes the B2 Line. The app's one authored moment. Reduced motion: 200 ms crossfade.
- Balance hidden: `Rs ••••••`. The amount's accessible name: "Balance: 84,350 rupees".
- Focus order: bell → hide balance → slab → actions → people → See all → rows → nav. The slab is `<a href="/verbi">` named "Talk to your bank. Munshi listens and reads to you."

### B2 Munshi home (`Surface kind="verbi" safe`)
```
┌──────────────────────────────────────┐
│ Private · Earphones                  │  StatusStrip
│ (H) Wajih is watching                │
│                                      │
│ ──────────────────────────────────── │  THE LINE at 45% height
│              Listening               │  state word text-v-md, 32 px below the line
│                                      │
│ Hold anywhere to talk                │  hint text-v-sm chalk-dim, bottom 32
└──────────────────────────────────────┘
```
- **The Line:** idle 240×10 px in `chalk-dim`, round caps, breathing in length (224↔256 px) and opacity (0.65↔1) over 6 s; under reduced motion it holds still at 240 px and 80% opacity; never yellow while idle (`signal` is for listening only). Listening: full width minus 48, 6 px `signal`, a 48-point wave whose amplitude is mic RMS (AnalyserNode fftSize 1024, `y = 0.8y + 0.2rms`, ≤ 30 fps, ±72 px, ends pinned). Thinking: 120 px `chalk` with a 32 px brighter segment sweeping every 2400 ms. Speaking: full width `chalk`; each TTS `boundary` event adds a bump decaying over 300 ms (fallback: 2 s breathe). Error: 120 px `heed`, static, "Didn't catch that".
- The line never renders text. State words are the only words: Listening, Thinking, Speaking, Didn't catch that.
- The whole surface is one `<button>` named "Talk to Munshi. Hold, or tap once, then speak." One sr-only polite region announces state words only and stays silent while Munshi speaks. **No name or amount ever enters the DOM**, including sr-only text, `aria-label` and `document.title`.
- Frozen: the strip shows "Transfers frozen" in `halt` with a lock; the hint reads "Hold to talk to unfreeze".

### B3 Confirm
```
┌──────────────────────────────────────┐
│ Private · Earphones                  │
│            (payee face 96)           │  Face xl, decorative (name is spoken)
│          Confirm payment?            │  text-v-lg chalk, centred
│                                      │
│            ╭─ thumbprint ─╮          │  ThumbprintHold fills the lower half
│            │  ridges fill │          │  glyph 200 px; track rule, fill signal from the bottom
│            ╰──────────────╯          │
│        Hold your thumb here          │  text-v-sm chalk (changes to "Keep holding")
│          Let go to cancel            │  text-v-sm chalk-dim
└──────────────────────────────────────┘
```
| State | Screen | Sound / haptic |
|---|---|---|
| read-back | "Listen to the details"; thumbprint dashed, `disabled` until the read-back plays once | Understood |
| ready | "Hold your thumb here"; ridges solid `chalk`. Open mode: face `lg` beside a `text-v-md` title, then the amount and note chips; the glyph keeps its full 200 px | |
| mismatch | `TriangleAlert` 64 px `heed`, "Name doesn't match", then back to confirm | Warning |
| cooldown | "Wait before paying", `text-v-xl` tabular counting down; Cancel button. A delay, never a deadline | Tick each second |
| holding | Glyph fills linearly over 1500 ms; "Keep holding" | Hold tone + rising haptic |
| signing | Glyph full; "Use your fingerprint"; the OS passkey sheet appears | Understood |
| success | Glyph turns `go`, `Check` 96 px, "Done", plus the note chips of the amount in Open mode | Success |
| failed | Glyph turns `halt`, `OctagonX` 96 px, "Not sent", "Nothing left your account" | Failure |
| cancelled | Fill drains in 200 ms; "Cancelled"; back to B2 after speech ends | Cancelled |

The 60 s passkey challenge is never shown; if under 15 s remain when a hold starts, re-prepare silently.

### B4 Camera
Segmented control **Bill / Note / QR** (64 px, `rounded-slab`, 2 px `rule`; selected = `void` on `chalk`), live `<video>` (`object-fit: cover`), a dashed 4 px `chalk` target frame (Bill portrait 78% wide 1:1.414; Note landscape 86% 2:1; QR 64% square as four L-brackets), detected quad solid 6 px → `go` when aligned, a prompt bar ("Move the phone left", `text-v-sm` 600) and a 64 px torch button with `aria-pressed`. Speak a prompt only when it changes, at most every 1.5 s, never the same within 3 s; aligned 600 ms = "Hold still"; stable 1000 ms = auto-capture. **Capture: no white flash**: freeze to canvas, dim the video to 40% over 200 ms, Understood chime, "Reading". Results are spoken; the screen shows "Bill read", "Note found" (with the `NoteChip lg`) or "Code read". Mode group: `role="radiogroup"` "Scan mode".

### B6 Menu
Three `SpeakOnTouch` rows per view, each `IconLabel layout="row" size="lg"` (72 px tile + `text-v-sm` label), full width, 112 px tall, 12 px apart. Views: [Balance, Recent, Send money] → [Pay bill, Scan, Check a message] → [Freeze, Settings, Help]. Swipe or the Next / Previous buttons change view; the view change speaks "Page 2 of 3". Option names only, never amounts.

### Amount fallback (`CashCounter` on Munshi)
Big total (`text-v-md`, hidden in Private mode), the counted pile as small grouped chips (`5000 ×2`, `1000 ×1`), a 2×2 tray of `NoteChip lg` buttons, "Smaller notes", then "Take one away" (secondary) and "Done" (primary) in the thumb zone.

### C1 Guardian alert (`Surface kind="guardian"`)
```
┌──────────────────────────────────────┐
│ ◆ Family Guard · Ammi        ● Live  │  BankMark; live dot credit, static
│ ╭──────────────────────────────────╮ │  Card tone="alert"
│ │ (Ammi face 72)  Unusual transfer  │ │  text-headline alert-ink
│ │ Ammi is trying to send            │ │  text-body
│ │ Rs 50,000                         │ │  Amount hero, signed={false}
│ │ to a new payee, right after a call│ │
│ │ (UserPlus) New payee: BILAL AHMED ····9032 │ rows, icon 24 + text-body
│ │ (Phone) On a call when she started│ │  reason codes only, never her words
│ │ (TriangleAlert) Scam phrases heard│ │
│ ╰──────────────────────────────────╯ │
│ Her transfer is paused until you decide │ text-caption ink-2
│ [(Ban)    Block transfer       ]     │  Button primary lg (ink fill)
│ [(Phone)  Call Ammi            ]     │  Button secondary, tel: link
│ (thumbprint 48) Hold to allow        │  ThumbprintHold small: approving money always means holding
└──────────────────────────────────────┘
```
- Block is one tap and the biggest button; Allow needs the 1500 ms hold. No red screen, no shake, no pulse.
- Arrival: the card rises 24 px and fades in over `--dur-screen`, with the guardian-alert earcon and haptic. Focus moves to the card title (`tabindex="-1"`); the card is `role="alert"`.
- Watching (idle) state: "Watching over Ammi" + a 72 px "Turn on alerts" button; that first tap unlocks audio and vibration and requests a Wake Lock. Blocked: `ShieldCheck` in `credit`, "Blocked. Ammi has been told." Allowed: "Allowed. Ammi still has to hold her thumb and use her fingerprint."

### D Console (fixed 1920×1080 stage scaled to fit, `Surface kind="console"`)
Three columns 400 | 1fr | 600 and a red-team rail 280 high, panels split by 2 px `stage-rule`, gutter 32, `rounded-stage`.
- **Header:** "Munshi live demo", tally (LIVE white on `tally` while events are < 5 s old, else outlined WAITING), scenario name, "Attacks blocked 3 of 3", Reset.
- **What a bystander sees:** a 300×620 phone outline (`rounded-phone`) rendering the same B2/B3 components from mirror events.
- **What she hears:** captions, `text-stage-caption`, roll-up of at most 4 lines, newest at the bottom, lines slide up 200 ms. Speaker `Ammi` in `signal` (the user's colour), `Munshi` in `stage-text` 700. Earcons inline as chips (2 px border, icon + name, coloured by meaning). Label: "Demo-only mirror. Never sent to the bank."
- **What the bank received:** newest request on top, `font-mono` key/value (keys `stage-text-2`, values `stage-text`); a changed value gets one 1200 ms background fade (never a blink). Pinned at the bottom with a 36 px `ShieldCheck` in `blocked`: "Audio received: none", "Transcript received: none".
- **Red-team buttons:** 88 px, 2 px `stage-text` border, icon 28 + label 24/700. Running: disabled, "Running" (static). Result: "Blocked" in `blocked` + the layer that stopped it, or "Passed" in `passed`.
- Projector rules: no text under 22 px on the stage, all text 7:1+, no hairlines (2 px minimum), no meaning carried by panel tint.

## 6. Sound and touch

### 6.1 Earcons (`src/verbi/audio/earcons.ts`)

- One shared `AudioContext`, created and resumed on the first user gesture (`unlockAudio()`); master gain 0.8.
- Fundamentals stay between **196 and 1050 Hz** (phone speakers lose lows; older ears lose highs). Tones under 300 Hz use `triangle` so harmonics survive a phone speaker. A unit test enforces both.
- Envelope: gain 0.0001 → peak exponentially over the attack, then exponentially to 0.0001 at the end. Glides exponential unless marked linear. "+2×@0.25" = a second oscillator at double frequency, at a quarter of the peak.
- **Ordering:** play the earcon first; start speech 80 ms after it ends (`playEarcon` returns its length). Never overlap the two.

| Earcon | Synthesis (wave · Hz · start/dur · peak · attack) | Vibrate |
|---|---|---|
| `listenStart` | sine 440→880 glide · 0/140 ms · 0.30 · 8 ms | `[30]` |
| `listenStop` | sine 880→440 glide · 0/140 ms · 0.30 · 8 ms | `[30]` |
| `understood` | sine 880 +2×@0.25 · 0/260 ms · 0.25 · 5 ms | none |
| `notUnderstood` | triangle 349 · 0/110, then triangle 294 · 170/160 · 0.35 · 8 ms | `[50,150,50]` |
| `warning` | triangle 587 · 0/160, then triangle 415 · 200/260 (tritone fall) · 0.35 · 8 ms | `[300]` |
| hold (`startHoldTone`) | sine 330→660 **linear** over 1500 ms · 0.12 sustained · attack 40 ms; early release: gain → 0 in 60 ms | `hold` pattern below |
| camera tone (`startCameraTone`) | sine 440→880 Hz by how lined up the page is (score 0 = silent; below 1 = 70 ms pulses every 900→120 ms, 0.12; 1 = steady, 0.10). Score is a 5-frame moving average. **Ducks to 0.25× (-12 dB) while Munshi speaks.** QR: a steady tone for 4 s with no decode drops back to pulses and says "Move a little closer to the code" | none |
| `success` | sine 659 +2×@0.15 · 0/150, then sine 988 +2×@0.15 · 120/380 · 0.30 · 5 ms | `[100,100,300]` |
| `failure` | triangle 233→196 glide · 0/420 ms · 0.40 · 10 ms | `[100,100,100,100,100]` |
| `cancelled` | sine 523 · 0/80, then sine 392 · 100/120 · 0.20 · 5 ms | `[50]` |
| `tick` | sine 1047 · 35 ms · 0.15 · 2 ms, once a second | none |
| `locked` | sine 587, 440, 330 · 120 ms each, 140 ms apart · 0.30 · 8 ms | `[300,100,300]` |
| `guardianAlert` | triangle 587, 740, 880 · 140 ms each, 160 ms apart · 0.35; repeated once 700 ms later. One more repeat after 30 s if unanswered, then silence | `[200,100,200,100,400]` |

### 6.2 Action motifs (played on touch, before the spoken label)

| Motif | Synthesis | Contour |
|---|---|---|
| `balance` | sine 659 +2×@0.2 · 0/160 · 0.25 | one bell |
| `recent` | sine 659 · 0/90, sine 523 · 110/110 · 0.22 | two notes down |
| `send` | sine 392 · 0/90, sine 587 · 110/120 · 0.22 | two notes up |
| `bill` | sine 523, 659, 784 · 70 ms each, 80 ms apart · 0.2 | three notes up |
| `scan` | sine 1047 · 0/40, sine 1047 · 90/40 · 0.15 | double blip |
| `check` | triangle 440 · 0/100, triangle 554 · 120/140 · 0.25 | question |
| `freeze` | triangle 392 · 0/280 · 0.25 | low hold |
| `neutral` | sine 880 · 0/30 · 0.12 | tick |

Touching a control plays its motif with no vibration (haptics are kept for commits, so they stay meaningful); activating adds `[15]`.

### 6.3 Haptics (`src/verbi/audio/haptics.ts`)

`navigator.vibrate` exists only on Android Chrome; `haptic()` feature-detects and silently does nothing elsewhere (and returns `false`). The hold pattern rises in duty over 1500 ms: `[20,200,30,170,40,140,55,110,70,85,90,60,115,40,140,20,115]`. `stopHaptics()` = `vibrate(0)` on early release. Vibration needs a prior user gesture in Chrome.

**Outcomes are felt, not only heard.** Someone in a noisy shop or without earphones must know by touch whether a payment went through. Each outcome has its own rhythm, told apart by the **number of pulses** first and by length second (a tacton study found recognition best when pulse counts differ and lengths differ by more than 200 ms: [IADIS IJWI 2017](https://www.iadisportal.org/ijwi/papers/2017151205.pdf)). Patterns are `[on, off, on, …]` in ms.

| Haptic | Pattern | Feels like | Length |
|---|---|---|---|
| `success` | `[100,100,300]` | short, long: "da-DUM" | 500 ms |
| `warning` | `[300]` | one long | 300 ms |
| `failure` | `[100,100,100,100,100]` | three short, even | 500 ms |
| `notUnderstood` | `[50,150,50]` | two light taps | 250 ms |
| `cancelled` | `[50]` | one light tap | 50 ms |
| `locked` | `[300,100,300]` | two long | 700 ms |
| `guardianAlert` | `[200,100,200,100,400]` | long, long, longer (guardian's phone) | 1000 ms |

Rules (unit-tested in `audio.test.ts`): two outcomes differ in pulse count, or in length by at least 200 ms; pulses are at least 50 ms and gaps at least 100 ms, meant to keep a cheap motor from missing a pulse or blurring two into one (to confirm on a real phone); nothing but the guardian alert runs past 1.2 s. Every cue the engine vibrates has a pattern (`machine.test.ts`), and earcon plus vibration play in every privacy mode, Quiet included; only private words are withheld. A web page cannot read the phone's silent or vibrate setting, so both always play. Onboarding's sound legend plays each outcome's earcon and vibration together, then says its meaning. Small feedback stays below these: `activate` `[15]`, `tick` `[10]`, `early` `[20]`, `listenStart`/`listenStop` `[30]`.

### 6.4 Speech (`src/verbi/audio/tts.ts`)

`speak(text, { interrupt })` queues on `speechSynthesis` (interrupt cancels first) and resolves when spoken. Rate 0.95 by default, adjustable 0.7–1.3. Voice: prefer `en-IN`, then `en-GB`, then `en-US`, then any English; local voices first. The voice follows the script of the text: Urdu text gets `ur-PK` (then `ur-IN`, any Urdu), so an English fallback line keeps an English voice in Urdu mode. Amounts are spoken as plain digits ("11000 rupees") so each voice reads them in its own way (en-IN says lakh).

## 7. Accessibility rules

1. **Contrast:** Munshi and console text ≥ 7:1 (actual 7.2–17.7). Bank and guardian text ≥ 4.5:1 (actual 5.6–16.2). Non-text UI (line, thumbprint track, frames, borders, focus rings) ≥ 3:1.
2. **Targets:** Munshi ≥ 64 px (primary 72); bank ≥ 48 px; guardian buttons full width, ≥ 56 px. 12 px between targets.
3. **Focus:** `:focus-visible` only, never removed. Munshi: 4 px `signal`, offset 4. Bank and guardian: 3 px `focus`, offset 3. Console: 4 px `stage-text`. DOM order = visual order. Route changes move focus to the new `<h1>` or `<main>` and update `document.title` (never with names or amounts on Munshi).
4. **Names:** every control has a visible text label that starts its accessible name. Icons are `aria-hidden`. Amounts in accessible text say "rupees", not "Rs".
5. **Announcements:** state changes go to a polite `role="status"` region rendered empty first; `role="alert"` only for the guardian alert. Munshi's region stays silent while Munshi speaks. In screen-reader mode, what Munshi would say goes to VerbiApp's polite region, or to its `aria-live="assertive"` region when the step played the warning sound (the scam pause); the lines are sr-only text, read in the phone's audio route like speech.
6. **No rushing:** no auto-dismiss, no toasts on Munshi, cooldowns are delays not deadlines, "Say again" is always available.
7. **Never colour alone:** every state is a word, a shape, a sound and a vibration.
8. **Motion:** §2.8. `prefers-contrast: more` maps `chalk-dim` → `chalk` and `ink-2` → `ink`.
9. **Zoom:** never disabled; sizes in `rem`; bank and guardian reflow at 200% text with no horizontal scroll.
10. **Privacy invariant:** on Munshi, names and amounts are speech only. Faces on Munshi are `decorative`.
11. **Browser surfaces are themed:** `::selection` (`signal` on `void`; `cobalt-tint` on light), caret, scrollbars, `accent-color`, `color-scheme` per surface.

## 8. Platform (mobile-native PWA)

Already in `layout.tsx` and `globals.css`; keep them:
- Viewport `width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content`. **Never** `maximum-scale` or `user-scalable=no`.
- `100dvh` for app shells (`min-h-dvh`), never `100vh`; `svh` only for static first screens.
- `-webkit-tap-highlight-color: transparent` (every control has its own `:active`), `-webkit-text-size-adjust: 100%`, `overscroll-behavior: none` on `html, body` (no pull-to-refresh inside the app; inner scrollers use `overscroll-contain`).
- `touch-action: manipulation` on controls; `touch-action: none` only on gesture surfaces (B2, thumbprint).
- Controls are not selectable and show no long-press callout; content text stays selectable.
- Safe areas: `Surface safe` pads with `env(safe-area-inset-*)`; fixed bars add the inset to their own padding.
- `theme-color`: root default `#F3F4F0`; A1 sets cobalt (its header), Munshi routes set `#08080A`, via the route's `viewport` export. Manifest `theme_color`/`background_color` match the start page.
- Test on the Android demo phone over LAN (`pnpm dev -H 0.0.0.0`): sticky hover, tap delay, safe areas and vibration do not reproduce in desktop emulation.

## 9. Don'ts (the generic-AI look and the cluttered-bank look)

- No glowing orb or blob for the assistant. Munshi has **a line**.
- No purple/indigo gradients, gradient text, glassmorphism, blur over the camera, glow, neon edges.
- No sparkle icons, "AI-powered" badges, robot avatars, confetti.
- No grids of same-size icon + heading + text cards. Cards are rare and never nested.
- No kicker or eyebrow labels above headings; no 01/02/03 section numbers.
- No hero-metric strips on the console. The only number is the attacks-blocked tally.
- No skeleton shimmer, spinners on Munshi, pulsing red alerts or shake animations.
- No pure `#000` on `#FFF` text pairs on dark; no weight under 500 on dark.
- No coloured `border-left` callouts, no hard offset shadows.
- No Inter, Poppins, Roboto or system display faces. No emoji or Unicode glyphs as icons: `lucide-react`, 2 px stroke (2.5 px on Munshi).
- No red for debits; no red full-screen anywhere; no round action buttons (circles are people).
- No icon-only controls, no typing in Munshi, no promo carousels.
