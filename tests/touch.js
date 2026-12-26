// a phone, by touch, the whole way: node touch.js <w> <h> <photo>
const { start, run } = require('./lib');
const [w, h] = process.argv.slice(2).map(Number),
  photo = process.argv[4] || 'cat.jpg',
  N = `touch ${w}x${h}`;
run(N, async () => {
  const t = await start(N, w, h, 1),
    { p, step, get, ok, press, td, layout } = t;
  await layout('home');
  ok('privacy line', /never leaves/.test((await get()).foot), await get());
  await t.pick('Add a photo', photo);
  await layout('edit, busy');
  await t.baked();
  await t.wait(300);
  await step(20);
  await layout('edit');
  let a = await get();
  await press('Tangerine rim');
  await press('Fine detail');
  let b = await get();
  ok('rim, detail', b.j === 1 && b.d === 2, b);
  const c0 = b.c;
  await press('Cut out the background');
  ok('cutout', (await get()).c === !c0);
  await t.baked();
  a = await get();
  await press('Zoom in');
  ok('zoom candy', (await get()).z > a.z);
  const f = await p.evaluate(() => {
    const c = __candy.api.faceAt();
    return [c.x, c.y];
  });
  a = await get();
  await td('touchStart', [
    [f[0] - 40, f[1]],
    [f[0] + 40, f[1]],
  ]);
  for (let i = 1; i < 6; i++)
    await td('touchMove', [
      [f[0] - 40 + i * 4, f[1]],
      [f[0] + 40 - i * 4, f[1]],
    ]);
  await td('touchEnd', []);
  ok('pinch', (await get()).z < a.z - 0.02);
  const fr = () => p.evaluate(() => __candy.frame.cx);
  const x0 = await fr();
  await td('touchStart', [f]);
  for (let i = 1; i < 6; i++) await td('touchMove', [[f[0] + i * 6, f[1]]]);
  await td('touchEnd', []);
  ok('drag the photo', Math.abs((await fr()) - x0) > 1);
  await t.wait(250);
  await t.baked();
  await step(8);
  await press('Make candy');
  ok('make', (await get()).v === 'play');
  await layout('play');
  await td('touchStart', [[w * 0.2, h * 0.5]]);
  for (let i = 1; i < 14; i++) {
    await td('touchMove', [[i % 2 ? w * 0.8 : w * 0.2, h * 0.5]]);
    await step(2);
  }
  await td('touchEnd', []);
  await step(45);
  ok('swipe stretches', (await get()).ph === 'chop', await get());
  await layout('chop');
  await p.touchscreen.tap(w / 2, h * 0.45);
  await step(20);
  let g = await get();
  ok('one tap, one thin slice', g.n === 1 && g.lens[0] < 0.23, g);
  const O = [[w / 2, h * 0.45]];
  ok(
    'no menu on a long press',
    await p.evaluate(() => {
      const c = document.getElementById('gl'),
        t = (n) => {
          const e = new Event(n, { bubbles: true, cancelable: true });
          return !c.dispatchEvent(e);
        };
      return t('touchstart') && t('contextmenu') && getComputedStyle(c).userSelect === 'none';
    }),
  );
  await td('touchStart', O);
  await step(26);
  g = await get();
  ok('holding pulls the candy out, no cut yet', g.n === 1 && g.out > 0.5 && g.out < 1.6, g);
  await td('touchEnd', []);
  await step(12);
  g = await get();
  ok('letting go cuts a longer piece', g.n === 2 && g.lens[1] > 0.7 && g.out === 0, g);
  await td('touchStart', O);
  await step(200);
  g = await get();
  ok('holding on stops at the longest piece and waits', g.n === 2 && g.ph === 'chop' && g.out > 2 && g.out < 2.5, g);
  await td('touchEnd', []);
  await step(12);
  g = await get();
  ok('the longest piece', g.n === 3 && g.lens[2] > 2.3, g);
  for (let i = 0; i < 3; i++) {
    await td('touchStart', O);
    await td('touchEnd', []);
    await step(1);
  }
  await step(30);
  g = await get();
  ok('three fast taps, three slices', g.n === 6, g);
  for (let i = 0; i < 60 && (await get()).ph === 'chop'; i++) {
    await td('touchStart', O);
    await step(i % 3 ? 2 : 24);
    await td('touchEnd', []);
    await step(8);
  }
  g = await get();
  ok(
    'cut to the very end',
    g.ph !== 'chop' && g.left === 0 && Math.abs(g.lens.reduce((x, y) => x + y) - 9.6372) < 0.01,
    g,
  );
  for (let i = 0; i < 25 && (await get()).v !== 'done'; i++) await step(15);
  await step(60);
  b = await get();
  ok('close-up', b.v === 'done' && b.ph === 'hero' && b.left === 0, b);
  await layout('end');
  const s = await p.evaluate(() => {
    const S = __candy.show.state(),
      q = S.slices[__candy.show.hero];
    const [a, b, c, w] = q.q,
      Z = [2 * (a * c + w * b), 2 * (b * c - w * a), 1 - 2 * (a * a + b * b)];
    const [x, y] = __candy.api.scene.project(q.p.map((v, i) => v + (Z[i] * q.len) / 2));
    return [x / innerWidth, y / innerHeight, q.len, ...__candy.api.scene.project(q.p)];
  });
  console.log('hero', JSON.stringify(s));
  ok('candy in the middle of the close-up', s[0] > 0.25 && s[0] < 0.75 && s[1] > 0.2 && s[1] < 0.7, s);
  const face = await p.evaluate(() => __candy.api.faceAt());
  await p.touchscreen.tap(face.x, face.y);
  await step(6);
  ok('tap makes it jump', (await get()).ph === 'tray', await get());
  await p.evaluate(() => {
    window.saved = 0;
    const o = URL.createObjectURL;
    URL.createObjectURL = (b) => {
      window.saved = b.size;
      return o(b);
    };
    navigator.share = undefined;
    navigator.canShare = undefined;
  });
  await press('Save the picture');
  for (let i = 0; i < 20 && !(await p.evaluate(() => window.saved)); i++) await t.wait(300);
  const sv = await p.evaluate(() => window.saved);
  ok('save', sv > 5000, [sv, await get()]);
  await press('Chop again');
  ok('again', (await get()).v === 'play');
  await press('Go back');
  await step(20);
  ok('back', (await get()).v === 'home');
  await press('Draw your own');
  await layout('draw');
  await t.end();
});
