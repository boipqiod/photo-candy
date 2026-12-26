// sounds where the worker is refused
const { open } = require('./browser'),
  { serve, PAGE } = require('./serve');
(async () => {
  const port = await serve([PAGE]);
  const { p } = await open(390, 700);
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.evaluateOnNewDocument(() => {
    const W = window.Worker;
    window.Worker = function (u) {
      if (/tones/.test(u)) throw new Error('refused');
      return new W(u);
    };
  });
  await p.goto(`http://localhost:${port}/index.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction('window.__candy', { timeout: 50000 });
  await p.evaluate(() => {
    __candy.setScale(0.1);
    __candy.step(1 / 30, 2);
  });
  await p.keyboard.press('Shift');
  await new Promise((r) => setTimeout(r, 9000));
  const s = await p.evaluate(() => ({
    ...__candy.sound.state,
    T: !!self.Tones,
    tag: [...document.scripts].map((x) => x.src.split('/').pop()).join(),
  }));
  console.log('no worker', s.ready === 17 ? 'PASS' : 'FAIL', JSON.stringify(s));
  process.exit(s.ready === 17 ? 0 : 1);
})().catch((e) => {
  console.log('no worker FAILED', e.message);
  process.exit(1);
});
