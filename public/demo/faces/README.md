# Demo faces

Avatars for the seeded demo payees and people. All are cartoon illustrations of fictional characters, not real people.

| File | Who | Used for |
|---|---|---|
| `nasreen-akhtar.svg` | Nasreen Akhtar (Ammi, the user) | profile, Verbi home |
| `hamza-akhtar.svg` | Hamza Akhtar (son, guardian) | Family Guard alert |
| `ali-khan.svg` | Ali Khan (glasses, light skin, blue) | payee |
| `ali-raza.svg` | Ali Raza (curly hair, beard, dark skin, orange) | payee; must not be confused with Ali Khan |
| `bilal-traders.svg` | "Bilal" / MUHAMMAD BILAL TRADERS (grey beard, green) | payee with a title mismatch |
| `bilal-ahmed.svg` | Bilal Ahmed (purple) | new payee in the scam scenario |
| `grocery-store.svg` | Grocery store | payee |
| `lesco.svg` | LESCO | biller |

## Licence

- The six faces are generated with [DiceBear](https://www.dicebear.com) and the **Lorelei** style by Lisa Wischofsky, licensed **CC0 1.0** (`@dicebear/lorelei` 9.4.2, its LICENSE file says: Design = CC0 1.0, Code = MIT). No attribution is required.
- `grocery-store.svg` and `lesco.svg` are simple shapes drawn for this project and released under CC0 1.0. The LESCO bolt is a generic icon, not LESCO's logo.

## Regenerate

`docs/pitch/tools/gen-faces.mjs` holds the exact options for every face. It needs `@dicebear/core` and `@dicebear/lorelei`, which are deliberately not project dependencies:

```bash
mkdir -p ~/scratch/faces-gen && cd ~/scratch/faces-gen && npm init -y && npm i @dicebear/core @dicebear/lorelei
cp <repo>/docs/pitch/tools/gen-faces.mjs gen.mjs && node gen.mjs <repo>/public/demo/faces
```
