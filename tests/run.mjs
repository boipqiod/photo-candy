// Plays both pages from the first tap to the last slice, in a headless Chrome.
//   node tests/run.mjs [rounds] [webgl|skia] [name of one test]
import { spawn } from 'node:child_process';
import path from 'node:path';

const here = import.meta.dirname;
const [rounds, versions, only] = [
  Number(process.argv[2]) || 1,
  ['webgl', 'skia'].filter((v) => !['webgl', 'skia'].includes(process.argv[3]) || v === process.argv[3]),
  process.argv.slice(3).find((a) => !['webgl', 'skia'].includes(a)),
];
/* [file, ...arguments]: width, height, then a photo or whether it is a touch screen */
const PARTS = [
  ['touch.js', 820, 1180, 'cat.jpg'],
  ['pc.js', 1920, 1080, 'coffee.jpg'],
  ['touch.js', 390, 844, 'cat.jpg'],
  ['touch.js', 844, 390, 'coffee.jpg'],
  ['touch.js', 360, 640, 'coffee.jpg'],
  ['pc.js', 1280, 800, 'cat.jpg'],
  ['wrap.js', 390, 760, 1],
  ['wrap.js', 1280, 760, 0],
  ['wrap.js', 740, 360, 1],
  ['ear.js', 390, 760, 1],
  ['ear.js', 1280, 800, 0],
  ['cues.js', 390, 760, 1],
  ['cues.js', 1280, 800, 0],
  ['odd.js'],
  ['frame.js'],
  ['noworker.js'],
  ['rest.mjs'],
  ['link.mjs'],
];
const LIMIT = 240e3;

const running = new Set();
const stop = (child) => {
  child.kill('SIGTERM'); // puppeteer closes its browser on this
};
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () => {
    running.forEach(stop);
    setTimeout(() => process.exit(1), 1000);
  });

const play = (version, [file, ...args]) =>
  new Promise((done) => {
    const child = spawn(process.execPath, [path.join(here, file), ...args], {
      env: { ...process.env, VERSION: version },
    });
    running.add(child);
    let text = '';
    child.stdout.on('data', (d) => (text += d));
    child.stderr.on('data', (d) => (text += d));
    const timer = setTimeout(() => {
      text += `\nstopped after ${LIMIT / 1000} s`;
      stop(child);
    }, LIMIT);
    child.on('close', (code) => {
      clearTimeout(timer);
      running.delete(child);
      done({ good: code === 0, text, checks: (text.match(/ ok {3}/g) || []).length });
    });
  });

let bad = 0;
for (let round = 1; round <= rounds; round++) {
  const queue = PARTS.filter(([f]) => !only || f.startsWith(only)).flatMap((part) => versions.map((v) => [v, part]));
  if (!queue.length) {
    console.log(`there is no test called ${only}`);
    process.exit(1);
  }
  const t0 = Date.now();
  let checks = 0;
  let failed = 0;
  const worker = async () => {
    for (let job; (job = queue.shift());) {
      const [version, part] = job;
      const t = Date.now();
      const r = await play(version, part);
      checks += r.checks;
      console.log(
        r.good ? 'pass' : 'FAIL',
        version.padEnd(5),
        part.join(' '),
        `${Math.round((Date.now() - t) / 1000)}s`,
      );
      if (!r.good) {
        failed++;
        console.log(
          r.text
            .split('\n')
            .filter((l) => !/ ok {3}/.test(l))
            .join('\n'),
        );
      }
    }
  };
  await Promise.all(Array.from({ length: Number(process.env.JOBS) || 2 }, worker));
  bad += failed;
  console.log(
    `round ${round}: ${failed ? failed + ' failed' : 'all passed'}, ${checks} checks, ${Math.round((Date.now() - t0) / 1000)}s\n`,
  );
}
process.exit(bad ? 1 : 0);
