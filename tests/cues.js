// the sounds round the game: first tap, buttons, drawing, making, finished, wrapping, photo; and nothing at all when switched off. node cues.js w h touch
const { start, run } = require('./lib');
const [w, h, touch] = [+process.argv[2] || 390, +process.argv[3] || 760, +(process.argv[4] ?? 1)];
run('cues', async () => {
  const t = await start('cues ' + w + 'x' + h, w, h, touch),
    { p, step, wait, get, ok, press, layout } = t;
  const st = () => p.evaluate(() => __candy.sound.state);
  let s;
  await wait(800);
  const heard = () =>
    p.evaluate(() => {
      const l = __candy.sound.log.splice(0);
      return l;
    });
  await p.evaluate(() => {
    __candy.sound.log = [];
  });
  await press('Draw your own');
  await wait(500);
  let l = await heard();
  ok('first tap: hello and the button', l.filter((x) => x === 'note').length === 4 && l.includes('ting'), l);
  await layout('draw');
  const f = await p.evaluate(() => {
    const c = __candy.api.faceAt();
    return [c.x, c.y];
  });
  if (touch) {
    await t.td('touchStart', [[f[0] - 40, f[1]]]);
    for (let i = 0; i < 6; i++) {
      await t.td('touchMove', [[f[0] - 40 + i * 14, f[1] + i * 3]]);
      await step(1);
    }
  } else {
    await p.mouse.move(f[0] - 40, f[1]);
    await p.mouse.down();
    for (let i = 0; i < 6; i++) {
      await p.mouse.move(f[0] - 40 + i * 14, f[1] + i * 3);
      await step(1);
    }
  }
  s = await st();
  ok('the pen is heard', s.loops.includes('rub'), s);
  await (touch ? t.td('touchEnd', []) : p.mouse.up());
  await step(20);
  await wait(600);
  await step(5);
  s = await st();
  ok('and stops with the hand', !s.loops.length, s);
  await heard();
  await press('Make candy');
  l = await heard();
  ok('make', l.filter((x) => x === 'note').length === 2 && l.includes('ting'), l);
  await p.evaluate(() => {
    __candy.show.dragPull(1);
  });
  await step(50);
  l = await heard();
  ok('stretched', (await get()).ph === 'chop' && l.filter((x) => x === 'note').length === 2, l);
  await p.evaluate(() => {
    const C = __candy;
    const real = C.api.scene.draw;
    C.api.scene.draw = () => {};
    /* fast forward: hundreds of pictures nobody looks at would only queue up */ for (
      let i = 0;
      i < 90 && C.show.phase === 'chop';
      i++
    ) {
      C.show.press();
      C.step(1 / 30, i % 2 ? 30 : 2);
      C.show.letGo();
      C.step(1 / 30, 6);
    }
    C.api.scene.draw = real;
  });
  await heard();
  for (let i = 0; i < 25 && (await get()).v !== 'done'; i++) await step(15);
  l = await heard();
  ok('finished', l.filter((x) => x === 'note').length === 5, l);
  await wait(900);
  const through = async () => {
    await step(60);
    const c = [w * 0.5, h * 0.45];
    const at = (i) => {
      const k = i % 28 < 14 ? (i % 14) / 14 : 1 - (i % 14) / 14;
      return [c[0] - w * 0.22 + w * 0.44 * k, c[1] + h * 0.12 * Math.sin(i * 0.23)];
    };
    await heard();
    if (touch) await t.td('touchStart', [at(0)]);
    else {
      await p.mouse.move(...at(0));
      await wait(150);
      const over = await heard();
      ok('a mouse that only passes by, not pressed, is silent', !over.length, over);
      await p.mouse.down();
    }
    for (let i = 1; i < 43; i++) {
      await (touch ? t.td('touchMove', [at(i)]) : p.mouse.move(...at(i)));
      await step(1);
      await wait(40);
    }
    await (touch ? t.td('touchEnd', []) : p.mouse.up());
    return (await heard()).filter((x) => x === 'ting').length;
  };
  let n = await through();
  ok('brushed candies ting, not too often', n >= 2 && n <= 42, n);
  await press('Sound');
  await wait(200);
  n = await through();
  ok('and are silent when switched off', !n, n);
  await press('Sound');
  await wait(300);
  await heard();
  n = await through();
  ok('and ting again when it is back on', n >= 2, n);
  console.log('tings', n);
  await press('Wrap it up');
  l = await heard();
  ok('wrapping', l.includes('foil'), l);
  await press('Go back');
  await heard();
  await press('Draw your own');
  await press('Go back');
  await step(300);
  await (touch ? p.touchscreen.tap(w * 0.5, h * 0.45) : p.mouse.click(w * 0.6, h * 0.5));
  await step(4);
  l = await heard();
  ok('touching the demo sets off no wrong note', !l.includes('note'), [l, await get()]);
  if ((await get()).v !== 'home') await press('Go back');
  await t.pick('Add a photo', 'cat.jpg');
  await wait(300);
  await t.baked();
  for (let i = 0; i < 20 && /Cutting/.test((await get()).note); i++) await wait(300);
  await wait(700);
  await t.baked();
  await wait(300);
  l = await heard();
  ok(
    'photo lands, candy ready once the cutting out is over',
    l.includes('tray') && l.filter((x) => x === 'note').length === 2,
    l,
  );
  await press('Zoom in');
  await wait(400);
  await t.baked();
  await wait(200);
  l = await heard();
  ok('zoom: only the click', l.length === 1 && l[0] === 'ting', l);
  await layout('edit');
  await press('Grape rim');
  l = await heard();
  ok('buttons click', l.length === 1 && l[0] === 'ting', l);
  await press('Sound');
  await wait(200);
  await heard();
  await press('Mint rim').catch(() => {});
  await press('Make candy');
  await p.evaluate(() => {
    __candy.show.dragPull(1);
  });
  await step(50);
  await press('Go back');
  l = await heard();
  ok('off means off, everywhere', !l.length && (await st()).ctx === 'suspended', l);
  await t.end();
});
