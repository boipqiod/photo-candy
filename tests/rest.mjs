// after the last cut everything must come to rest, or the page would never stop redrawing
import { createRequire } from 'module';
import { pathToFileURL } from 'url';
const { PAGE } = createRequire(import.meta.url)('./serve.js');
const { createShow } = await import(pathToFileURL(PAGE + '/js/show.js').href),
  { createPhysics } = await import(pathToFileURL(PAGE + '/js/physics.js').href);
const ph = await createPhysics();
let bad = 0;
for (let r = 0; r < 14; r++) {
  const s0 = Date.now;
  Date.now = () => 1000 + r * 77;
  const s = createShow({});
  s.attach(ph);
  s.restart({});
  s.dragPull(1);
  let t = 0;
  while (s.phase !== 'chop' && t < 9) {
    s.step(1 / 60);
    t += 1 / 60;
  }
  s.press();
  while (s.phase !== 'hero' && t < 40) {
    s.step(1 / 60);
    t += 1 / 60;
  }
  for (let i = 0; i < 180; i++) s.step(1 / 60);
  let quiet = 0,
    prev = null,
    when = null,
    moved = {};
  for (let i = 0; i < 900; i++) {
    s.step(1 / 60);
    const S = s.state(),
      v = [
        ...S.cam.e,
        ...S.cam.t,
        ...S.cam.u,
        S.cam.aper,
        S.cam.lens || 1,
        ...S.slices.flatMap((x) => [...x.p, ...x.q]),
      ];
    if (prev) {
      let m = 0,
        w = -1;
      v.forEach((x, j) => {
        const d = Math.abs(x - prev[j]);
        if (d > m) {
          m = d;
          w = j;
        }
      });
      if (m < 4e-4) {
        if (++quiet === 18 && when === null) when = i / 60;
      } else {
        quiet = 0;
        prev = v;
        const k = w < 11 ? 'camera' : 'slice' + (((w - 11) / 7) | 0);
        moved[k] = (moved[k] || 0) + 1;
      }
    } else prev = v;
  }
  if (when === null) bad++;
  console.log(
    'run',
    r,
    'quiet after',
    when === null ? 'NEVER in 15 s' : when.toFixed(1) + ' s',
    'moves',
    JSON.stringify(
      Object.fromEntries(
        Object.entries(moved)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4),
      ),
    ),
    'speed',
    ph.speed().toFixed(3),
  );
}
console.log(bad ? `FAILED: ${bad} of 14 games never came to rest` : 'PASS: 14 of 14 games came to rest');
process.exit(bad ? 1 : 0);
