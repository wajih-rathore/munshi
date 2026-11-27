# Demo faces

Avatars for the seeded demo payees and people. All are cartoon illustrations of fictional characters, not real people.

File names are neutral IDs, never a person's name: an image address shows up in the page source and in network logs, and in Private mode no name may appear on a Munshi screen. The app maps people to files in `src/ui/faces.ts`.

| File | Who | Used for |
|---|---|---|
| `f1.svg` | Nasreen Akhtar (Ammi, the user) | profile, Verbi home |
| `f2.svg` | Hamza Akhtar (son, guardian) | Family Guard alert |
| `f3.svg` | Ali Khan (glasses, light skin, blue) | payee |
| `f4.svg` | Ali Raza (curly hair, beard, dark skin, orange) | payee; must not be confused with Ali Khan |
| `f5.svg` | "Bilal" / MUHAMMAD BILAL TRADERS (grey beard, green) | payee with a title mismatch |
| `f6.svg` | Bilal Ahmed (purple) | new payee in the scam scenario |
| `f7.svg` | Grocery store | payee |
| `f8.svg` | LESCO | biller |

## Licence

- The six faces are generated with [DiceBear](https://www.dicebear.com) and the **Lorelei** style by Lisa Wischofsky, licensed **CC0 1.0** (`@dicebear/lorelei` 9.4.2, its LICENSE file says: Design = CC0 1.0, Code = MIT). No attribution is required.
- `f7.svg` (grocery store) and `f8.svg` (LESCO) are simple shapes drawn for this project and released under CC0 1.0. The LESCO bolt is a generic icon, not LESCO's logo.

## Regenerate

`docs/pitch/tools/gen-faces.mjs` holds the exact options for every face. It needs `@dicebear/core` and `@dicebear/lorelei`, which are deliberately not project dependencies:

```bash
mkdir -p ~/scratch/faces-gen && cd ~/scratch/faces-gen && npm init -y && npm i @dicebear/core @dicebear/lorelei
cp <repo>/docs/pitch/tools/gen-faces.mjs gen.mjs && node gen.mjs <repo>/public/demo/faces
```
