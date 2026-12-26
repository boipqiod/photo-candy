// Starts a page for a test and gives it hands: press, touch, pick a photo, step the clock, check the layout.
const { open } = require('./browser'),
  { serve, PAGE, PHOTOS } = require('./serve'),
  TESTS = __dirname;
exports.start = async (part, w, h, touch, { hash = '', scale = 0.35 } = {}) => {
  const T = Date.now(),
    port = await serve([PAGE, TESTS]);
  const { b, p } = await open(w, h);
  p.setDefaultTimeout(120000);
  let errs = 0,
    bad = 0;
  p.on('pageerror', () => errs++);
  p.on('requestfailed', (r) => {
    if (!/^blob:/.test(r.url())) {
      const why = r.failure()?.errorText;
      console.log(part, 'request failed', why, r.url());
      if (why !== 'net::ERR_ABORTED') errs++;
    }
  });
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: !!touch, hasTouch: !!touch });
  const url = `http://localhost:${port}/index.html`;
  const go = async (u = url) => {
    await p.goto('about:blank', { timeout: 90000 });
    await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.waitForFunction('window.__candy', { timeout: 60000 });
    await p.evaluate((s) => {
      __candy.setScale(s);
      __candy.step(1 / 30, 20);
    }, scale);
  };
  await go(url + hash);
  const step = (n) => p.evaluate((n) => __candy.step(1 / 30, n), n),
    wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    get = () =>
      p.evaluate(() => {
        const a = __candy.api;
        return {
          v: a.view,
          ph: a.phase,
          left: a.left,
          n: __candy.show.cuts,
          out: __candy.show.out,
          lens: __candy.show.state().slices.map((x) => x.len),
          j: a.jacket,
          d: a.detail,
          c: a.cutOn,
          cr: a.cutReady,
          z: a.zoom,
          m: a.canMake,
          note: a.note,
          pen: a.pen,
          alarm: document.getElementById('alarm').classList.contains('on')
            ? document.getElementById('alarm').textContent
            : '',
          foot: document.querySelector('.foot').hidden ? '' : document.querySelector('.foot').textContent,
        };
      });
  const ok = (n, c, x = '') => {
    if (!c) bad++;
    console.log(part, c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x));
  };
  const el = (l) => `[aria-label="${l}"]`;
  const press = async (l) => {
    await (touch ? p.tap(el(l)) : p.click(el(l)));
    await step(8);
  };
  const cdp = await p.createCDPSession(),
    td = (type, pts) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const pick = async (l, f) => {
    const [c] = await Promise.all([p.waitForFileChooser(), touch ? p.tap(el(l)) : p.click(el(l))]);
    await c.accept([PHOTOS + f]);
    await p.waitForFunction(() => __candy.api.view === 'edit');
  };
  const baked = () => p.waitForFunction(() => __candy.subject && __candy.api.canMake, { timeout: 40000 });
  const put = (f, type) =>
    p.evaluate(
      async (f, type) => {
        const b = await (await fetch('/photos/' + f)).blob();
        await __candy.takeFile(new File([b], f, { type: type || b.type }));
      },
      f,
      type,
    );
  /* every visible control: inside the page, big enough, not covered by another one, only English, no cut text */
  const layout = async (n) => {
    await step(20);
    const o = await p.evaluate(() => {
      const o = [],
        W = innerWidth,
        H = innerHeight,
        bs = [...document.querySelectorAll('.hit')].filter((b) => !b.hidden && !b.getAttribute('aria-hidden'));
      for (const b of bs) {
        const r = b.getBoundingClientRect(),
          x = r.x + r.width / 2,
          y = r.y + r.height / 2,
          l = b.getAttribute('aria-label');
        if (r.x < -4 || r.y < -4 || r.right > W + 4 || r.bottom > H + 4)
          o.push(l + ' off page ' + [r.x, r.y, r.right, r.bottom].map(Math.round));
        if (r.width < 40) o.push(l + ' small ' + Math.round(r.width));
        const h = document.elementFromPoint(x, y);
        if (h !== b) o.push(l + ' covered by ' + (h?.getAttribute('aria-label') || h?.className || h?.id));
      }
      for (const e of document.querySelectorAll('.cap,.foot,#alarm.on')) {
        if (e.hidden || !e.textContent) continue;
        const r = e.getBoundingClientRect();
        if (r.x < 0 || r.right > W || r.y < 0 || r.bottom > H)
          o.push('text off page: ' + e.textContent + ' ' + [r.x, r.y, r.right, r.bottom].map(Math.round));
      }
      if (/[\u0370-\u1FFF\u3000-\uFAFF]/.test(document.documentElement.outerHTML)) o.push('text that is not English');
      return o;
    });
    ok('layout ' + n, !o.length, o);
  };
  const end = async () => {
    ok('no page errors', !errs);
    console.log(part, bad ? bad + ' FAILED' : 'PASS', Math.round((Date.now() - T) / 1000) + 's');
    process.exit(bad ? 1 : 0);
  };
  return { p, b, url, go, step, wait, get, ok, el, press, td, cdp, pick, baked, put, layout, end, w, h };
};
exports.run = (part, f) =>
  f().catch((e) => {
    console.log(part, 'FAILED', e.message.slice(0, 300));
    process.exit(1);
  });
