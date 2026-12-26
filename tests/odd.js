// odd files, and doing things while others are under way
const { start, run } = require('./lib');
const N = 'odd';
run(N, async () => {
  const t = await start(N, 390, 844, 1, { scale: 0.25 }),
    { p, step, get, ok, put, wait, press } = t;
  const file = (txt, n, type) => p.evaluate((x, n, type) => __candy.takeFile(new File([x], n, { type })), txt, n, type);
  await file('nope', 'a.pdf', 'application/pdf');
  ok('not a photo', /not a photo/.test((await get()).alarm));
  await file('nope', 'a.jpg', 'image/jpeg');
  let g = await get();
  ok('broken photo', /can’t open/.test(g.alarm) && g.v === 'home', g);
  await put('star.png');
  await p.waitForFunction(() => __candy.api.canMake, { timeout: 20000 });
  ok('see-through logo', await p.evaluate(() => __candy.api.cutBefore));
  await p.evaluate(() => {
    const n = document.createElement('canvas');
    n.width = 640;
    n.height = 400;
    const x = n.getContext('2d');
    x.fillStyle = '#777';
    x.fillRect(0, 0, 640, 400);
    for (let i = 0; i < 4000; i++) {
      x.fillStyle = 'hsl(' + Math.random() * 360 + ' 60% 60%)';
      x.fillRect(Math.random() * 640, Math.random() * 400, 9, 9);
    }
    return new Promise((r) =>
      n.toBlob(async (b) => {
        await __candy.takeFile(new File([b], 'n.png', { type: 'image/png' }));
        r();
      }),
    );
  });
  await p.waitForFunction(() => __candy.api.cutReady && __candy.api.canMake, { timeout: 30000 });
  g = await get();
  ok('pure noise', g.v === 'edit' && g.m, g);
  await p.waitForFunction(() => !document.getElementById('alarm').classList.contains('on'), { timeout: 9000 });
  await t.layout('edit with a note');
  put('cat.jpg').catch(() => {});
  await p
    .waitForFunction(() => __candy.api.canMake && /Cutting/.test(__candy.api.note), { timeout: 20000 })
    .catch(() => {});
  await step(5);
  await p.evaluate(() => __candy.api.make());
  const v0 = (await get()).v;
  await wait(3500);
  await step(3);
  g = await get();
  ok('make before the cutout is ready', v0 === 'play' && g.v === 'play', [v0, g]);
  put('cat.jpg').catch(() => {});
  put('coffee.jpg').catch(() => {});
  await p.waitForFunction(() => __candy.api.view === 'edit', { timeout: 20000 });
  await wait(300);
  await p.evaluate(() => __candy.api.home());
  await wait(1800);
  await step(3);
  g = await get();
  ok('cancel at once', g.v === 'home' && !g.note, g);
  await p.evaluate(async () => {
    const b = await (await fetch('/photos/coffee.jpg')).blob();
    __candy.takeFile(new File([b], 'c.jpg', { type: 'image/jpeg' }));
    __candy.api.draw();
  });
  await wait(1500);
  ok('draw while a photo opens', (await get()).v === 'draw');
  await put('cat.jpg');
  await t.baked();
  await wait(1500);
  await p.setViewport({ width: 844, height: 390, isMobile: true, hasTouch: true });
  await wait(200);
  await t.layout('turned sideways');
  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await wait(200);
  await t.layout('turned back');
  await p.evaluate(() => {
    window.mark = 1;
    const e = document.getElementById('gl').getContext('webgl2').getExtension('WEBGL_lose_context');
    e.loseContext();
    setTimeout(() => e.restoreContext(), 200);
  });
  await wait(3000);
  ok(
    'comes back after the graphics chip was lost',
    await p.evaluate(() => !!window.__candy && !window.mark && __candy.view === 'home'),
  );
  await t.end();
});
