// a computer: mouse, wheel, keys only: node pc.js <w> <h> <photo>
const { start, run } = require('./lib');
const [w, h] = process.argv.slice(2).map(Number),
  photo = process.argv[4] || 'coffee.jpg',
  N = `mouse ${w}x${h}`;
run(N, async () => {
  const t = await start(N, w, h, 0, { scale: 0.22 }),
    { p, step, get, ok, press, layout } = t;
  await layout('home');
  await t.pick('Add a photo', photo);
  await t.baked();
  await step(25);
  await layout('edit');
  const f = await p.evaluate(() => {
    const c = __candy.api.faceAt();
    return [c.x, c.y, c.r];
  });
  ok('big candy fits', f[1] - f[2] > -6 && f[1] + f[2] < h + 6 && f[0] + f[2] < w + 6, f);
  let a = await get();
  await p.mouse.move(f[0], f[1]);
  await p.mouse.wheel({ deltaY: -240 });
  ok('wheel zooms in', (await get()).z > a.z);
  await t.wait(250);
  await t.baked();
  await p.focus(t.el('Grape rim'));
  await p.keyboard.press('Enter');
  await step(4);
  ok('rim by keyboard', (await get()).j === 3);
  await p.focus(t.el('Make candy'));
  await p.keyboard.press('Space');
  await step(6);
  ok('make by keyboard', (await get()).v === 'play');
  for (let i = 0; i < 14; i++) {
    await p.keyboard.press('Space');
    await step(2);
  }
  await step(45);
  ok('space stretches', (await get()).ph === 'chop', await get());
  await p.keyboard.press('Space');
  await step(15);
  let q = await get();
  ok('space cuts a thin slice', q.n === 1 && q.lens[0] < 0.23, q);
  await p.keyboard.down('Space');
  await step(10);
  await p.keyboard.down('Space');
  await step(16);
  q = await get();
  ok('holding space pulls', q.n === 1 && q.out > 0.5, q);
  await p.keyboard.up('Space');
  await step(12);
  q = await get();
  ok('letting space go cuts', q.n === 2 && q.lens[1] > 0.7, q);
  await p.mouse.move(w / 2, h / 2);
  await p.mouse.down();
  await step(26);
  q = await get();
  ok('mouse hold pulls', q.n === 2 && q.out > 0.5, q);
  await p.mouse.move(w - 3, 3);
  await p.mouse.up();
  await step(12);
  q = await get();
  ok('letting go elsewhere still cuts', q.n === 3 && q.out === 0, q);
  await p.mouse.move(w / 2, h / 2);
  await p.mouse.down();
  await step(20);
  await p.evaluate(() => dispatchEvent(new Event('blur')));
  await step(12);
  q = await get();
  ok('leaving the window lets go', q.n === 4 && q.out === 0, q);
  await p.mouse.up();
  await step(4);
  for (let i = 0; i < 60 && (await get()).ph === 'chop'; i++) {
    await p.mouse.down();
    await step(i % 2 ? 2 : 40);
    await p.mouse.up();
    await step(8);
  }
  for (let i = 0; i < 25 && (await get()).v !== 'done'; i++) await step(15);
  await step(60);
  ok('close-up', (await get()).v === 'done', await get());
  await layout('end');
  const link = await p.evaluate(() => __candy.link());
  ok('link short enough', link.length < 2000, link.length);
  await p.keyboard.press('Escape');
  await step(5);
  ok('Esc from the end', (await get()).v === 'home');
  await t.go(link);
  let g = await get();
  ok('link opens the candy', g.v === 'play' && g.j === 3, g);
  await p.focus(t.el('Go back'));
  await p.keyboard.press('Escape');
  await step(5);
  ok('Esc with a button focused', (await get()).v === 'home');
  /* the notice goes away by itself, so it is written down as it appears */ await p.evaluateOnNewDocument(() => {
    window.said = '';
    addEventListener('DOMContentLoaded', () => {
      const e = document.getElementById('alarm');
      if (e)
        new MutationObserver(() => {
          window.said += e.textContent;
        }).observe(e, { childList: true, characterData: true, subtree: true });
    });
  });
  await t.go(t.url + '#c=abcd');
  g = await get();
  g.said = await p.evaluate(() => window.said);
  ok('broken link says so', /broken/.test(g.said) && g.v === 'home', g);
  await press('Draw your own');
  const c = await p.evaluate(() => {
    const c = __candy.api.faceAt();
    return [c.x, c.y];
  });
  ok('nothing to make yet', !(await get()).m);
  await press('Mint pen');
  await p.mouse.move(c[0] - 40, c[1]);
  await p.mouse.down();
  await p.mouse.move(c[0] + 40, c[1] + 30, { steps: 6 });
  await p.mouse.up();
  await step(5);
  g = await get();
  ok('drawing', g.m && g.pen === 2, g);
  await layout('draw');
  await press('Clear the drawing');
  ok('clear', !(await get()).m);
  await p.mouse.move(c[0] - 40, c[1]);
  await p.mouse.down();
  await p.mouse.move(c[0] + 40, c[1], { steps: 6 });
  await p.mouse.up();
  await step(5);
  await press('Make candy');
  ok('make a drawing', (await get()).v === 'play');
  await t.end();
});
