// inside a sandboxed frame with a strict content policy, by the real clock
const { open } = require('./browser'),
  { serve, PAGE, PHOTOS } = require('./serve');
(async () => {
  const T0 = Date.now();
  let bad = 0;
  const ok = (n, c, x = '') => {
    if (!c) bad++;
    console.log('frame', c ? 'ok  ' : 'FAIL', n, c ? '' : x);
  };
  const csp =
    "default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:";
  const port = await serve(
    [PAGE],
    { 'content-security-policy': csp },
    {
      '/host':
        '<body style="margin:0"><iframe sandbox="allow-scripts allow-same-origin" src="/index.html" style="border:0;width:390px;height:780px"></iframe>',
    },
  );
  const { p } = await open(390, 780);
  await p.goto(`http://localhost:${port}/host`);
  await new Promise((r) => setTimeout(r, 2000));
  const f = p.frames().find((x) => x.url().endsWith('index.html'));
  await f.waitForFunction('window.__candy');
  await f.evaluate(() => __candy.setScale(0.15));
  ok('fonts', await f.evaluate(() => [...document.fonts].filter((x) => x.status === 'loaded').length === 2));
  const [c] = await Promise.all([p.waitForFileChooser(), (await f.$('[aria-label="Add a photo"]')).click()]);
  await c.accept([PHOTOS + 'cat.jpg']);
  await f.waitForFunction(() => __candy.subject && __candy.api.canMake, { timeout: 45000 });
  ok('cutout', true);
  await new Promise((r) => setTimeout(r, 500));
  await (await f.$('[aria-label="Make candy"]')).click();
  await new Promise((r) => setTimeout(r, 600));
  await p.mouse.move(60, 400);
  await p.mouse.down();
  await p.mouse.move(330, 420, { steps: 25 });
  await p.mouse.move(60, 420, { steps: 25 });
  await p.mouse.up();
  for (let i = 0; i < 25 && (await f.evaluate(() => __candy.show.phase !== 'chop')); i++)
    await new Promise((r) => setTimeout(r, 300));
  ok('real clock runs to the blade', await f.evaluate(() => __candy.show.phase === 'chop'));
  await p.mouse.down();
  let o = 0;
  for (let i = 0; i < 40 && o < 0.8; i++) {
    await new Promise((r) => setTimeout(r, 300));
    o = await f.evaluate(() => __candy.show.out);
  }
  const n0 = await f.evaluate(() => __candy.show.cuts);
  await p.mouse.up();
  let n = 0;
  for (let i = 0; i < 30 && !n; i++) {
    await new Promise((r) => setTimeout(r, 300));
    n = await f.evaluate(() => __candy.show.cuts);
  }
  const len = await f.evaluate(() => __candy.show.state().slices[0]?.len);
  ok('real clock: hold, let go, one long piece', !n0 && n === 1 && len > 0.9, [o, n0, n, len]);
  console.log('frame', bad ? bad + ' FAILED' : 'PASS', Math.round((Date.now() - T0) / 1000) + 's');
  process.exit(bad ? 1 : 0);
})().catch((e) => {
  console.log('frame FAILED', e.message);
  process.exit(1);
});
