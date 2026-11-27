// Generates the demo avatars into public/demo/faces/.
// People: DiceBear "Lorelei" (art by Lisa Wischofsky, CC0 1.0). Businesses: simple hand-made icons (CC0).
// Not part of the app build. Run from a scratch dir that has the packages installed:
//   npm i @dicebear/core @dicebear/lorelei && node /path/to/gen-faces.mjs <outDir>
import { createAvatar } from '@dicebear/core';
import * as lorelei from '@dicebear/lorelei';
import fs from 'node:fs';
import path from 'node:path';

const out = process.argv[2] ?? 'public/demo/faces';
fs.mkdirSync(out, { recursive: true });

const off = { glassesProbability: 0, beardProbability: 0, earringsProbability: 0, frecklesProbability: 0, hairAccessoriesProbability: 0 };
const person = (o) => createAvatar(lorelei, { ...off, size: 256, radius: 50, ...o }).toString();

// Keys are the neutral file names (who is who: public/demo/faces/README.md). Distinct on purpose: the two Alis
// (f3, f4) differ in skin, hair, glasses vs beard and background.
const people = {
  f1: { seed: 'nasreen', hair: ['variant38'], hairColor: ['c9c9c9'], skinColor: ['e0ac8a'], glassesProbability: 100, glasses: ['variant04'], earringsProbability: 100, earrings: ['variant01'], head: ['variant02'], eyes: ['variant08'], eyebrows: ['variant02'], mouth: ['happy01'], backgroundColor: ['f4d9e3'] },
  f2: { seed: 'hamza', hair: ['variant01'], hairColor: ['1a1a1a'], skinColor: ['e0ac8a'], eyes: ['variant03'], eyebrows: ['variant03'], mouth: ['happy02'], backgroundColor: ['d3e3f5'] },
  f3: { seed: 'alikhan', hair: ['variant08'], hairColor: ['5a3825'], skinColor: ['f2c9a5'], glassesProbability: 100, glasses: ['variant01'], eyes: ['variant05'], eyebrows: ['variant03'], mouth: ['happy04'], backgroundColor: ['bfd9f2'] },
  f4: { seed: 'aliraza', hair: ['variant05'], hairColor: ['111111'], skinColor: ['a9714b'], beardProbability: 100, beard: ['variant02'], eyes: ['variant04'], eyebrows: ['variant05'], mouth: ['happy01'], backgroundColor: ['f7d3a8'] },
  f5: { seed: 'bilaltraders', hair: ['variant47'], hairColor: ['9a9a9a'], skinColor: ['c68a62'], beardProbability: 100, beard: ['variant01'], eyes: ['variant06'], eyebrows: ['variant04'], mouth: ['happy03'], backgroundColor: ['cfe8d3'] },
  f6: { seed: 'bilalahmed', hair: ['variant04'], hairColor: ['2b1d14'], skinColor: ['e0ac8a'], eyes: ['variant02'], eyebrows: ['variant06'], mouth: ['happy05'], backgroundColor: ['dcd0f0'] },
};

const frame = (bg, inner) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" role="img"><rect width="256" height="256" rx="128" fill="${bg}"/>${inner}</svg>\n`;

const icons = {
  // awning, shelves and a basket
  f7: frame('#e6f2d5',
    '<path d="M52 104 68 66h120l16 38z" fill="#d9534f"/><path d="M52 104h152v14H52z" fill="#fff"/><path d="M60 118h136v80H60z" fill="#f5e6c8"/><rect x="76" y="136" width="44" height="62" fill="#8b5e3c"/><rect x="136" y="136" width="46" height="34" fill="#9ed0e6"/><path d="M52 104q13 14 25.3 0t25.3 0 25.3 0 25.3 0 25.3 0 25.3 0" fill="none" stroke="#d9534f" stroke-width="6"/>'),
  // bolt on a rounded tile for the power utility
  f8: frame('#fff3c4', '<rect x="62" y="62" width="132" height="132" rx="24" fill="#1d4e89"/><path d="M142 74 96 142h30l-10 44 46-70h-30z" fill="#ffd23f"/>'),
};

for (const [name, o] of Object.entries(people)) fs.writeFileSync(path.join(out, `${name}.svg`), person(o) + '\n');
for (const [name, svg] of Object.entries(icons)) fs.writeFileSync(path.join(out, `${name}.svg`), svg);
console.log('wrote', Object.keys(people).length + Object.keys(icons).length, 'files to', out);
