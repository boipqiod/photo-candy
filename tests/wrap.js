// the wrapper, by hand: node wrap.js <w> <h> <touch 0|1>
const { start, run } = require('./lib');
const [w, h, T] = process.argv.slice(2).map(Number),
  N = `wrap ${w}x${h}${T ? ' touch' : ''}`;
run(N, async () => {
  const t = await start(N, w, h, T, { scale: 0.25 }),
    { p, step, get, ok, press, td, layout } = t;
  const un = () => p.evaluate(() => __candy.show.un);
  // chop the cat to the end, wrap it
  await p.evaluate(() => {
    const C = __candy;
    C.api.draw();
    C.api.setPen(0);
  });
  await step(5);
  const f = await p.evaluate(() => {
    const c = __candy.api.faceAt();
    return [c.x, c.y, c.r];
  });
  if (T) {
    await td('touchStart', [[f[0] - 30, f[1]]]);
    await td('touchMove', [[f[0] + 30, f[1] + 10]]);
    await td('touchEnd', []);
  } else {
    await p.mouse.move(f[0] - 30, f[1]);
    await p.mouse.down();
    await p.mouse.move(f[0] + 30, f[1] + 10, { steps: 4 });
    await p.mouse.up();
  }
  /* emulated taps right after a drag get lost, on a bare page too */ await p.evaluate(() =>
    document.querySelector('[aria-label="Make candy"]').click(),
  );
  await step(8);
  ok('make', (await get()).v === 'play');
  await p.evaluate(() => {
    const C = __candy;
    const real = C.api.scene.draw;
    C.api.scene.draw = () => {};
    /* fast forward: hundreds of pictures nobody looks at would only queue up */ C.setScale(0.05);
    C.show.dragPull(1);
    for (let i = 0; i < 5; i++) C.step(1 / 30, 10);
    const _s = C.step;
    C.step = (dt, n) => {
      for (let i = 0; i < n; i += 2) {
        if (C.show.phase === 'chop') {
          C.show.press();
          _s(dt, 1);
          C.show.letGo();
          _s(dt, 1);
        } else _s(dt, Math.min(2, n - i));
      }
    };
    for (let i = 0; i < 300 && C.view !== 'done'; i++) C.step(1 / 30, 5);
    C.step = _s;
    C.api.scene.draw = real;
    C.setScale(0.25);
  });
  await step(30);
  ok('reaches the end', (await get()).v === 'done', await get());
  await layout('end with Wrap');
  await press('Wrap it up');
  await step(20);
  let g = await get();
  ok('wrapped', g.ph === 'wrap' && g.v === 'play', g);
  ok('says how to open', /apart to unwrap/.test(g.foot), g.foot);
  await layout('wrapped');
  ok('Send is there', await p.evaluate(() => !document.querySelector('[aria-label="Send to a friend"]').hidden));
  const link = await p.evaluate(() => __candy.link());
  await p.evaluate(() => {
    navigator.share = undefined;
    window.copied = '';
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (s) => {
          window.copied = s;
        },
      },
      configurable: true,
    });
  });
  await press('Send to a friend');
  ok(
    'Send copies this candy',
    await p.evaluate((l) => window.copied === l, link),
    await p.evaluate(() => window.copied.slice(0, 60)),
  );
  // a small tug, let go, then all the way
  const y = h * 0.4;
  if (T) {
    await td('touchStart', [
      [w * 0.45, y],
      [w * 0.55, y],
    ]);
    await td('touchMove', [
      [w * 0.4, y],
      [w * 0.6, y],
    ]);
    await td('touchEnd', []);
  } else {
    await p.mouse.move(w * 0.6, y);
    await p.mouse.down();
    await p.mouse.move(w * 0.66, y);
    await p.mouse.up();
  }
  await step(20);
  const a = await un();
  ok('a small tug loosens it', a > 0.02 && a < 0.9, a);
  ok('still wrapped', (await get()).ph === 'wrap');
  if (T) {
    await td('touchStart', [
      [w * 0.45, y],
      [w * 0.55, y],
    ]);
    for (let i = 1; i < 9; i++) {
      await td('touchMove', [
        [w * (0.45 - i * 0.05), y],
        [w * (0.55 + i * 0.05), y],
      ]);
      await step(2);
    }
    await td('touchEnd', []);
  } else {
    await p.mouse.move(w * 0.55, y);
    await p.mouse.down();
    await p.mouse.move(w * 0.97, y, { steps: 10 });
    await p.mouse.up();
    await p.mouse.move(w * 0.5, y);
    await p.mouse.down();
    await p.mouse.move(w * 0.9, y, { steps: 8 });
    await p.mouse.up();
  }
  await step(60);
  g = await get();
  ok('opens, candy turns to us', g.ph === 'log', [g, await un()]);
  ok('then the usual way', /stretch/.test(g.foot), g.foot);
  await layout('unwrapped');
  // as a friend
  await t.go(link);
  await step(10);
  g = await get();
  ok('a link opens wrapped', g.v === 'play' && g.ph === 'wrap', g);
  await layout('friend');
  for (let i = 0; i < 14; i++) await p.keyboard.press(' ');
  await step(70);
  g = await get();
  ok('keys unwrap', g.ph === 'log' || g.ph === 'pull', g);
  await p.keyboard.press('Escape');
  await step(5);
  ok('Esc goes home', (await get()).v === 'home');
  await t.end();
});
