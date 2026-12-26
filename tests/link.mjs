// a candy that goes into a link must come out the same
import { createRequire } from 'module';
import { pathToFileURL } from 'url';
const need = createRequire(import.meta.url),
  { PAGE } = need('./serve.js');
globalThis.Candify = need(PAGE + '/js/candify.js');
const { pack, unpack } = await import(pathToFileURL(PAGE + '/js/link.js').href);
const G = 112,
  inside = (x, y) => Math.hypot(x + 0.5 - G / 2, y + 0.5 - G / 2) < G / 2,
  real = Candify.roundOff;
Candify.roundOff = (big) => big; // look at the raw grid, without the smoothing
let bad = 0;
for (let run = 0; run < 300; run++) {
  const K = 1 + (run % 12),
    kind = run % 4,
    palette = Array.from({ length: K }, (_, i) => [i * 20, 255 - i * 9, run % 256]),
    labels = new Uint8Array(G * G);
  for (let y = 0; y < G; y++)
    for (let x = 0; x < G; x++) {
      const v =
        kind === 0
          ? Math.random() * K
          : kind === 1
            ? ((x + y * 3 + run) / 9) % K
            : kind === 2
              ? ((Math.sin(x / 7) + Math.cos(y / 5) + 2) / 4) * K * 0.999
              : 0;
      labels[y * G + x] = kind === 2 && x < run % 60 ? 255 : v | 0; // full circles as well as cut-outs
    }
  const text = pack({ N: G, K, labels, palette }, run % 5),
    got = unpack(text);
  let wrong = 0;
  for (let y = 0; y < G; y++)
    for (let x = 0; x < G; x++) {
      if (!inside(x, y)) continue;
      const a = labels[y * G + x],
        b = got ? got.candy.labels[y * 4 * got.candy.N + x * 4] : -1;
      const A = a === 255 ? 'none' : String(palette[a]),
        B = b === 255 ? 'none' : String(got?.candy.palette[b]);
      if (A !== B) wrong++;
    }
  if (wrong || got.jacket !== run % 5) {
    bad++;
    if (bad < 4) console.log('run', run, 'kind', kind, 'K', K, 'wrong cells', wrong);
  }
}
Candify.roundOff = real;
console.log(bad ? `FAILED ${bad} of 300` : 'ok: 300 of 300 came back the same');
process.exit(bad ? 1 : 0);
