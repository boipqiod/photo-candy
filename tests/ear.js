// sound: silent until a touch, wakes with it, the button and the key switch it off and on, remembered, recordings within bounds. node ear.js w h touch
const { start, run } = require('./lib');
const [w, h, touch] = [+process.argv[2] || 390, +process.argv[3] || 760, +(process.argv[4] ?? 1)];
run('sound', async () => {
  const t = await start('sound ' + w + 'x' + h, w, h, touch),
    { p, step, wait, get, ok, press, layout } = t;
  const st = () =>
    p.evaluate(() => ({
      ...__candy.sound.state,
      q: __candy.sound.quiet,
      on: __candy.sound.on,
      pic: document.querySelector('[aria-label="Sound"]')?.getAttribute('aria-pressed'),
    }));
  await wait(800);
  let s = await st();
  ok('silent and asleep before the first touch', !s.ctx, s);
  await (touch ? p.touchscreen.tap(w / 2, h * 0.45) : p.mouse.click(w / 2, h * 0.45));
  await step(4);
  await wait(500);
  s = await st();
  ok('awake after the first touch, all sounds there', s.ctx === 'running' && s.ready === 17, s);
  await layout('play');
  await p.evaluate(() => {
    const C = __candy;
    C.show.dragPull(0.3);
    C.step(1 / 30, 3);
    C.show.dragPull(0.3);
    C.step(1 / 30, 2);
  });
  s = await st();
  ok('stretching is heard', s.loops.includes('pull'), s);
  await p.evaluate(() => __candy.show.dragPull(1));
  await step(60);
  await wait(700);
  await step(20);
  s = await st();
  ok('quiet again when nothing moves', !s.loops.length, s);
  ok('ready to chop', (await get()).ph === 'chop');
  await p.evaluate(() => {
    __candy.show.press();
  });
  await step(20);
  s = await st();
  ok('pulling is heard while holding', s.loops.includes('pull'), s);
  await p.evaluate(() => __candy.show.letGo());
  await step(5);
  s = await st();
  ok('the chop is heard', s.voices >= 1, s);
  await press('Sound');
  await wait(200);
  s = await st();
  ok('button: off', s.q && s.pic === 'false' && !s.loops.length, s);
  const n0 = (await get()).n;
  await p.evaluate(() => {
    __candy.show.press();
  });
  await step(2);
  await p.evaluate(() => __candy.show.letGo());
  await step(8);
  ok('chops without sound', (await get()).n === n0 + 1);
  await wait(200);
  s = await st();
  ok('asleep while off', s.ctx === 'suspended', s);
  if (!touch) {
    await p.keyboard.press('m');
    await wait(300);
    s = await st();
    ok('key M works while the button has the focus', s.on, s);
    await p.keyboard.press('m');
    await wait(300);
  }
  await t.go();
  s = await st();
  ok('still off after a reload', s.q, s);
  await p.keyboard.press('m');
  await step(2);
  await wait(300);
  s = await st();
  ok('key M: on', !s.q && s.ctx === 'running', s);
  ok('sound button on the home screen', await p.evaluate(() => !document.querySelector('[aria-label="Sound"]').hidden));
  await layout('home');
  await press('Go back').catch(() => {});
  await t.go();
  s = await st();
  ok('button tells the truth before the first touch', !s.on, s);
  await p.evaluate(() => {
    __candy.show.restart({ play: true });
  });
  await p.mouse.move(5, h - 5);
  await p.keyboard.press('Shift');
  await wait(300);
  await wait(900);
  await p.evaluate(() => {
    __candy.sound.log = [];
  });
  await step(260);
  s = await st();
  s.log = await p.evaluate(() => __candy.sound.log);
  ok('the demo plays without a sound', !s.loops.length && !s.log.length, s);
  for (const how of ['a', 'b']) {
    const r = await p.evaluate(async (how) => {
      const C = __candy,
        S = C.show;
      C.api.scene.draw = () => {};
      let t = 0;
      const go = (n) => {
        for (let i = 0; i < n; i++) {
          t += 1 / 60;
          C.step(1 / 60, 1);
        }
      };
      C.setScale(0.02);
      S.takeOver();
      C.api.again();
      C.step(1 / 60, 2);
      const x = new OfflineAudioContext(1, 44100 * 14, 44100);
      C.sound.use(x, () => t);
      C.sound.wake();
      S.dragPull(1);
      go(110);
      for (let i = 0; i < 90 && S.phase === 'chop' && t < 12; i++) {
        S.press();
        go(how === 'a' ? 4 : i % 2 ? 4 : 70);
        S.letGo();
        go(how === 'a' ? 5 : 12);
      }
      const d = (await x.startRendering()).getChannelData(0);
      let m = 0,
        e = 0,
        bad = 0;
      for (const v of d) {
        m = Math.max(m, Math.abs(v));
        e += v * v;
        if (!Number.isFinite(v)) bad++;
      }
      return { peak: m, rms: Math.sqrt(e / d.length), bad, t };
    }, how);
    ok(
      'recording ' + how + ': loud enough, never over the top',
      r.peak < 0.98 && r.peak > 0.3 && r.rms > 0.01 && !r.bad,
      r,
    );
  }
  await t.end();
});
