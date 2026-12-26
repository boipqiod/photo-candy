/* Every sound of the page, worked out from scratch: no recordings. Runs as a worker, so that the picture
   never waits for it. A hard candy, a tray, a board and a blade are each a handful of dying tones; the
   crack of sugar, the pull and the cellophane are shaped noise. */
self.Tones = (() => {
  const RATE = 44100,
    TAU = Math.PI * 2,
    rng = (s) => () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  const room = (sec) => new Float32Array(Math.ceil(sec * RATE));
  /* tones that die away: [pitch, loudness, seconds to fall to a third] */
  function ring(o, at, modes, gain = 1) {
    const s = (at * RATE) | 0;
    for (const [f, a, tau] of modes) {
      const w = (TAU * f) / RATE,
        k = Math.exp(-1 / (tau * RATE)),
        c = 2 * k * Math.cos(w);
      let y1 = 0,
        y2 = 0,
        x = Math.sin(w) * a * gain;
      for (let i = s, n = Math.min(o.length, (s + tau * RATE * 8) | 0); i < n; i++) {
        const y = x + c * y1 - k * k * y2;
        x = 0;
        y2 = y1;
        y1 = y;
        o[i] += y;
      }
    }
  }
  /* a burst of noise. lo, hi: what is left of it, in Hz */
  function burst(o, at, tau, lo, hi, gain, r) {
    const s = (at * RATE) | 0,
      a = 1 - Math.exp((-TAU * hi) / RATE),
      b = 1 - Math.exp((-TAU * lo) / RATE),
      k = Math.exp(-1 / (tau * RATE));
    let l = 0,
      h = 0,
      e = gain;
    for (let i = s, n = Math.min(o.length, (s + tau * RATE * 8) | 0); i < n; i++) {
      l += (r() * 2 - 1 - l) * a;
      h += (l - h) * b;
      o[i] += (l - h) * e;
      e *= k;
    }
  }
  /* same loudness for every take; ends without a click */
  function finish(o, peak) {
    let m = 0,
      d = 0;
    for (const v of o) d += v;
    d /= o.length;
    for (let i = 0; i < o.length; i++) {
      o[i] -= d;
      m = Math.max(m, Math.abs(o[i]));
    }
    const n = Math.min(o.length, (RATE * 0.02) | 0);
    for (let i = 0; i < o.length; i++) o[i] *= (peak / m) * Math.min(1, (o.length - 1 - i) / n);
    return o;
  }
  /* a loop: the end runs over into the beginning */
  function loop(o, over, peak) {
    const n = (over * RATE) | 0,
      L = o.length - n,
      out = o.slice(0, L);
    for (let i = 0; i < n; i++) {
      const k = i / n;
      out[i] = o[i] * Math.sqrt(k) + o[L + i] * Math.sqrt(1 - k);
    }
    let m = 0;
    for (const v of out) m = Math.max(m, Math.abs(v));
    for (let i = 0; i < L; i++) out[i] *= peak / m;
    return out;
  }

  /* candy on candy: short, dry, glassy */
  function clack(seed) {
    const r = rng(seed),
      o = room(0.14),
      f = 2350 * (0.93 + 0.14 * r());
    ring(o, 0, [
      [f, 1, 0.017],
      [f * 1.53, 0.8, 0.012],
      [f * 2.29, 0.5, 0.008],
      [f * 3.2, 0.3, 0.005],
      [f * 0.46, 0.35, 0.012],
    ]);
    burst(o, 0, 0.0011, 1500, 9000, 1.6, r);
    return finish(o, 0.8);
  }
  /* candy on the enamel tray: the sheet rings a little */
  function tray(seed) {
    const r = rng(seed),
      o = room(0.42),
      k = 0.95 + 0.1 * r();
    ring(o, 0, [
      [610 * k, 0.55, 0.06],
      [1130 * k, 0.7, 0.05],
      [1870 * k, 0.6, 0.034],
      [2740 * k, 0.42, 0.022],
      [4020 * k, 0.25, 0.012],
    ]);
    ring(o, 0, [
      [2500 * k, 0.55, 0.012],
      [3900 * k, 0.35, 0.008],
    ]);
    burst(o, 0, 0.0014, 1200, 8000, 1.3, r);
    return finish(o, 0.8);
  }
  /* the knife: sugar cracks, the blade meets the board, a few crumbs hop */
  function chop(seed) {
    const r = rng(seed),
      o = room(0.55);
    burst(o, 0, 0.006, 1100, 9000, 3.4, r);
    for (let i = 0; i < 6; i++) burst(o, 0.003 + r() * 0.024, 0.0014 + r() * 0.003, 1600, 11000, 1.2 + r() * 1.8, r); // most of it is crack: a phone plays nothing below 400 Hz
    ring(o, 0.004, [
      [205, 0.3, 0.036],
      [430, 0.42, 0.03],
      [690, 0.55, 0.022],
      [1080, 0.55, 0.016],
      [1690, 0.4, 0.011],
    ]);
    ring(o, 0.003, [
      [3180, 0.05, 0.085],
      [4730, 0.04, 0.055],
      [6950, 0.025, 0.03],
    ]);
    for (let i = 0; i < 6; i++) {
      const f = 4200 + r() * 3800;
      ring(o, 0.07 + r() * 0.28, [
        [f, 0.05 + 0.09 * r(), 0.004],
        [f * 1.6, 0.04, 0.002],
      ]);
    }
    return finish(o, 0.9);
  }
  /* the weight behind a long piece */
  function thud(seed) {
    const r = rng(seed),
      o = room(0.45);
    let p = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / RATE;
      p += (TAU * (74 + 70 * Math.exp(-t / 0.03))) / RATE;
      o[i] = Math.sin(p) * Math.exp(-t / 0.085) * Math.min(1, t / 0.002);
    }
    ring(o, 0, [
      [228, 0.5, 0.05],
      [371, 0.3, 0.03],
    ]);
    burst(o, 0, 0.02, 80, 700, 0.9, r);
    return finish(o, 0.9);
  }
  /* what a small speaker can still play of that weight */
  function body(seed) {
    const r = rng(seed),
      o = room(0.35);
    ring(o, 0, [
      [455, 0.8, 0.048],
      [640, 0.7, 0.04],
      [905, 0.45, 0.028],
      [1380, 0.2, 0.015],
    ]);
    burst(o, 0, 0.012, 400, 1600, 1.2, r);
    return finish(o, 0.8);
  }
  /* sugar dragged along: it sticks and slips, some thirty times a second */
  function pull(seed) {
    const r = rng(seed),
      o = room(2.2);
    let at = 0;
    while (at < 2.15) {
      const f = 760 + r() * 240,
        g = 0.45 + 0.55 * r();
      ring(o, at, [
        [f, 0.3 * g, 0.009],
        [f * 1.83, 0.22 * g, 0.006],
        [f * 2.9, 0.12 * g, 0.004],
      ]);
      burst(o, at, 0.0022 + r() * 0.002, 900, 5200, 0.55 * g, r);
      at += 0.026 + r() * 0.018;
    }
    burst(o, 0, 1e3, 700, 2400, 0.035, r);
    return loop(o, 0.2, 0.7);
  }
  /* cellophane: hundreds of tiny creases snapping, in gusts */
  function foil(seed) {
    const r = rng(seed),
      o = room(2.7);
    let at = 0,
      gust = 0.5;
    while (at < 2.65) {
      gust += (r() - 0.5) * 0.5;
      gust = Math.max(0.12, Math.min(1, gust));
      {
        const deep = r() < 0.3;
        burst(
          o,
          at,
          (deep ? 0.0012 : 0.0004) + r() * r() * 0.0026,
          deep ? 800 + r() * 700 : 1900 + r() * 2300,
          deep ? 3400 : 4600,
          (0.12 + r() ** 5 * 1.6) * (0.3 + gust) * (deep ? 1.3 : 1),
          r,
        );
      }
      at += -Math.log(1 - r() * 0.999) / (120 + 300 * gust);
    }
    burst(o, 0, 1e3, 2500, 7000, 0.017, r);
    return loop(o, 0.2, 0.7);
  }

  /* a stick of hard candy struck like a glockenspiel bar. Played faster or slower it gives the notes */
  function note(seed) {
    const r = rng(seed),
      o = room(0.62),
      f = 784;
    ring(o, 0, [
      [f, 0.9, 0.115],
      [f * 1.004, 0.35, 0.15],
      [f * 2.756, 0.3, 0.04],
      [f * 5.404, 0.12, 0.012],
    ]);
    burst(o, 0, 0.001, 1500, 7000, 0.5, r);
    return finish(o, 0.8);
  }

  /* a chip of hard candy flicked with a nail: high, thin, gone at once */
  function ting(seed) {
    const r = rng(seed),
      o = room(0.34),
      f = 1568;
    ring(o, 0, [
      [f, 0.8, 0.06],
      [f * 1.006, 0.35, 0.085],
      [f * 2.71, 0.26, 0.022],
      [f * 4.9, 0.08, 0.008],
    ]);
    burst(o, 0, 0.0007, 2500, 9000, 0.35, r);
    return finish(o, 0.8);
  }

  const LIST = [
    ['clack', clack, [11, 12, 13, 14]],
    ['tray', tray, [21, 22, 23]],
    ['chop', chop, [31, 32, 33]],
    ['thud', thud, [41]],
    ['body', body, [42]],
    ['pull', pull, [51]],
    ['foil', foil, [61]],
    ['note', note, [71]],
    ['ting', ting, [81, 82]],
  ];
  return { RATE, LIST };
})();
if (typeof importScripts === 'function') {
  for (const [name, make, seeds] of self.Tones.LIST)
    seeds.forEach((s) => {
      const o = make(s);
      postMessage({ name, o }, [o.buffer]);
    });
  postMessage({ done: self.Tones.RATE });
}
