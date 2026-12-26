/* What is heard, and when. Browsers stay silent until the first touch, so the ear opens there: wake(). */
import { TH, clamp } from './shared.js';
const KEY = 'photo-candy-quiet',
  LOUD = 0.74;
const STEPS = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3, 10 / 3],
  step = (i) => STEPS[((i % 10) + 10) % 10]; // five notes that always sound well together
export function createSound({ changed = () => {}, first = () => {} } = {}) {
  let ctx = null,
    out = null,
    low = null,
    rate = 0,
    quiet = false,
    resting = false,
    was = false,
    back = false,
    ends = [],
    lastHit = -9,
    idle = 0,
    loops = {},
    turn = 0,
    bank = {},
    record = null,
    clock = null;
  const made = [],
    playing = new Set();
  let begun = 0,
    waiting = [];
  try {
    quiet = localStorage.getItem(KEY) === '1';
  } catch {} // some frames have no storage
  /* the samples come from a worker, or, where workers are refused, from the page itself, one at a time */
  {
    let plan = false;
    const here = () => {
      if (plan || rate) return;
      plan = true;
      made.length = 0;
      const s = document.createElement('script');
      s.src = 'js/tones.js';
      s.onload = () => {
        const T = self.Tones,
          todo = T.LIST.flatMap(([name, make, seeds]) => seeds.map((x) => [name, make, x]));
        const next = () => {
          const j = todo.shift();
          if (!j) {
            rate = T.RATE;
            fill();
            flush();
            return;
          }
          made.push({ name: j[0], o: j[1](j[2]) });
          setTimeout(next, 60);
        };
        next();
      };
      document.head.append(s);
    };
    try {
      const w = new Worker('js/tones.js');
      w.onmessage = ({ data: d }) => {
        if (plan) return;
        if (d.done) {
          rate = d.done;
          w.terminate();
          fill();
          flush();
        } else made.push(d);
      };
      w.onerror = (e) => {
        e.preventDefault?.();
        here();
      };
    } catch {
      here();
    }
  }
  function fill() {
    if (!ctx || !rate) return;
    bank = {};
    for (const { name, o } of made) {
      const b = ctx.createBuffer(1, o.length, rate);
      b.copyToChannel(o, 0);
      (bank[name] ||= []).push(b);
    }
  }
  const now = () => (clock ? clock() : ctx.currentTime),
    hidden = () => !record && document.hidden;
  function open() {
    try {
      ctx = record || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    } catch {
      ctx = null;
      return;
    }
    loops = {};
    ends = [];
    playing.clear();
    const c = ctx.createDynamicsCompressor();
    c.threshold.value = -9;
    c.knee.value = 6;
    c.ratio.value = 10;
    c.attack.value = 0.002;
    c.release.value = 0.12;
    out = ctx.createGain();
    out.gain.value = LOUD;
    out.connect(c);
    low = ctx.createGain();
    low.gain.value = 1; // low: the thud goes round the limiter, or it would hold down the crack that a phone can play
    c.connect(low);
    low.connect(ctx.destination);
    if (!record) ctx.onstatechange = () => changed();
    fill();
  }
  /* called at every touch. Some phones only count a tap, so it keeps trying */
  function wake(e) {
    if (e?.type === 'pointerdown' || e?.type === 'keydown') was = on();
    if (quiet || hidden()) return;
    idle = 0;
    if (!ctx) open();
    if (!ctx || record) return;
    const mine = ctx;
    begun ||= performance.now();
    if (ctx.state !== 'running')
      ctx
        .resume?.()
        ?.then(() => {
          resting = false;
          if ((quiet || hidden()) && ctx === mine) ctx.suspend();
          changed();
          flush();
        })
        .catch(() => {});
    else {
      flush();
      if (back) {
        back = false;
        const t = ctx.currentTime;
        setTimeout(() => {
          if (ctx !== mine || ctx.state !== 'running' || ctx.currentTime > t) return;
          ctx.close?.()?.catch?.(() => {});
          ctx = null;
          back = true;
          changed();
        }, 300);
      }
    }
  } // back from another app, a phone may say it plays while its clock stands still: then start afresh at the next touch
  const live = () => !quiet && ctx && (record || ctx.state === 'running'),
    on = () => !quiet && !!ctx && (ctx.state === 'running' || resting);
  /* the very touch that opens the ear should be heard too: what it asked for waits a moment for the sound to be ready */
  function soon(f, late = 700) {
    if (quiet) return;
    if (live() && rate) f();
    else {
      const t = performance.now();
      waiting = waiting.filter((w) => w[1] > t);
      waiting.push([f, t + late]);
    }
  }
  function flush() {
    if (!live() || !rate) return;
    const t = performance.now();
    if (begun !== Infinity && !record) {
      if (t - begun < 900) setTimeout(first, 0);
      begun = Infinity;
    }
    for (const [f, till] of waiting.splice(0)) if (t < till) f();
  } // first() a moment later: by then the page knows what the touch was for
  const busy = () => (ends = ends.filter((t) => t > now())).length;
  function start(name, gain, speed, at, to = out) {
    const l = bank[name];
    if (!l) return null;
    const s = ctx.createBufferSource(),
      g = ctx.createGain();
    s.buffer = l[turn++ % l.length];
    s.playbackRate.value = speed;
    g.gain.value = gain;
    s.connect(g);
    g.connect(to);
    const p = { s, g };
    playing.add(p);
    api.log?.push(name);
    s.onended = () => {
      playing.delete(p);
      g.disconnect();
    };
    s.start(at);
    return p;
  }
  function play(name, gain, speed = 1, late = 0, to) {
    if (busy() >= 12 && name !== 'note') return;
    const t = now() + late,
      p = start(name, gain, speed, t, to);
    if (p) {
      ends.push(t + p.s.buffer.duration / speed);
      idle = 0;
    }
  }

  /* the knife. A long piece is heavier: lower, louder, with a thud */
  const chop = (len) => soon(() => knife(len), 200);
  function knife(len) {
    const w = clamp((len - TH) / 2.2);
    play('chop', 0.46 + 0.34 * w, 1.06 - 0.3 * Math.sqrt(w) + Math.random() * 0.06);
    if (w > 0.08) {
      play('body', 0.2 + 0.55 * w, 1.1 - 0.25 * w);
      play('thud', 0.05 + 0.14 * w, 1.15 - 0.3 * w, 0, low);
    }
  }
  /* the page itself: buttons are candies, so they click like candies; the rest is a few struck notes */
  const tap = (size = 36) => soon(() => ting(0.13, step(size > 58 ? 1 : size > 36 ? 2 : size > 24 ? 4 : 5)));
  /* high and thin, on top of whatever else is heard: it takes no voice away from the knife or the tumble */
  function ting(gain, speed) {
    if (start('ting', gain, speed * (0.995 + 0.01 * Math.random()), now())) idle = 0;
  }
  /* a candy brushed by the hand. i: which one, so that each has its own pitch; how: 0 slow .. 1 fast. A wild sweep
     rings some ten times a second at most, and softer the longer it goes on */
  let rang = -9,
    gap = 0,
    run = 0,
    lastNote = -1;
  const brush = (i, how = 0.5) =>
    soon(() => {
      const t = now(),
        d = t - rang;
      if (d >= 0 && d < gap) return;
      run = d >= 0 && d < 0.35 ? Math.min(run + 1, 6) : 0;
      rang = t;
      gap = 0.095 + 0.04 * Math.random();
      let k = 1 + ((i * 3) % 6);
      if (k === lastNote) k = 1 + (k % 6);
      lastNote = k;
      ting((0.075 + 0.04 * clamp(how)) * (1 - 0.06 * run), step(k));
    }, 150);
  const tune = (list, gain = 0.13, gap = 0.085) =>
    soon(() => list.forEach((n, i) => play('note', gain * (1 - 0.06 * i), step(n) * (n > 9 ? 2 : 1), i * gap)));
  const cues = {
    hello: () => tune([0, 2, 3, 5], 0.18, 0.09),
    photo: () =>
      soon(() => {
        play('tray', 0.26, 0.95);
        play('clack', 0.15, 1, 0.13);
        play('clack', 0.08, 1.08, 0.21);
      }),
    ready: () => tune([3, 5], 0.1, 0.1),
    make: () => tune([0, 3], 0.13, 0.08),
    stretched: () => {
      soon(() => play('clack', 0.22, 0.7));
      tune([2, 4], 0.1, 0.09);
    },
    done: () => tune([0, 2, 3, 5, 7], 0.17, 0.075),
    wrap: () => burst(),
    kept: () => tune([5, 8], 0.1, 0.09),
    no: () =>
      soon(() => {
        play('clack', 0.16, 0.55);
        play('clack', 0.13, 0.5, 0.12);
      }),
  };
  const cue = (name) => cues[name]?.(),
    letter = (i) => tune([i], 0.14);
  /* pieces that hit something since the last picture: [how hard, on the tray?, length]. Only the hardest few are heard */
  function hits(list) {
    if (!live() || !list.length) return;
    const t = now();
    list.sort((a, b) => b[0] - a[0]);
    let n = 0;
    for (const [v, tray, len] of list) {
      if (n >= (t - lastHit < 0.045 ? 1 : 2) || busy() > 9) break;
      const big = clamp((len - TH) / 2.2),
        g = Math.min(1, v / 5.5) ** 1.3 * (0.4 + 0.25 * big),
        sp = (1.12 - 0.5 * Math.sqrt(big)) * (0.94 + 0.12 * Math.random());
      if (g < 0.012) break;
      play(tray ? 'tray' : 'clack', g * (tray ? 0.9 : 0.8), sp, n * 0.011);
      n++;
    }
    if (n) lastHit = t;
  }
  /* sounds that last as long as the hand moves. how: 0 still .. 1 fast */
  function glide(name, how, speed = 1, from = name) {
    let L = loops[name];
    if (!bank[from]) return;
    const t = now();
    if (how > 0.02) {
      idle = 0;
      if (!L) {
        const p = start(from, 0, speed, t);
        p.s.loop = true;
        L = loops[name] = { ...p, off: 0, how: 0, speed };
      }
      L.off = 0;
      if (Math.abs(how - L.how) > 0.01 || !L.how) {
        L.how = how;
        L.g.gain.setTargetAtTime(how, t, 0.03);
      }
      if (Math.abs(speed - L.speed) > 0.01) {
        L.speed = speed;
        L.s.playbackRate.setTargetAtTime(speed, t, 0.05);
      }
    } else if (L) {
      if (!L.off) {
        L.off = t;
        L.how = 0;
        L.g.gain.setTargetAtTime(0, t, 0.035);
      } else if (t - L.off > 0.4) {
        L.s.stop(t);
        delete loops[name];
      }
    }
  }
  /* once a picture. moved: {pull, out, un, rub}, how far each went, per second */
  function frame(dt, m) {
    if (!live()) return;
    idle += dt;
    glide('pull', Math.min(0.42, m.pull * 0.2 + m.out * 0.2), 0.8 + 0.6 * m.at);
    glide('foil', Math.min(1, m.un * 1.2), 1);
    glide('rub', m.rub > 0.02 ? Math.min(0.13, 0.05 + m.rub * 0.05) : 0, 1.45, 'pull');
    if (!record && idle > 25 && !resting) {
      resting = true;
      ctx.suspend();
    }
  }
  /* the wrapper springs open: one last rush of film */
  const burst = () => soon(rush, 200);
  function rush() {
    const t = now(),
      p = start('foil', 0, 1, t);
    if (!p) return;
    p.g.gain.setTargetAtTime(1.1, t, 0.01);
    p.g.gain.setTargetAtTime(0, t + 0.05, 0.11);
    p.s.stop(t + 0.8);
  }
  /* off without a click: down in a moment, then everything ends, so that nothing half played comes back later */
  function hush() {
    if (!ctx || record) return;
    const mine = ctx,
      o = out;
    resting = !quiet;
    o.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
    setTimeout(() => {
      if (ctx !== mine) return;
      for (const p of [...playing]) {
        try {
          p.s.stop();
        } catch {}
        p.g.disconnect();
      }
      playing.clear();
      loops = {};
      ends = [];
      o.gain.cancelScheduledValues(0);
      o.gain.value = LOUD;
      if (quiet || hidden()) ctx.suspend();
    }, 60);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hush();
    else {
      back = true;
      if (ctx && !quiet && !resting)
        ctx
          .resume?.()
          ?.then(() => {
            changed();
            flush();
          })
          .catch(() => {});
    }
  }); // back from the photo picker: what has been chosen should be heard
  for (const n of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'])
    addEventListener(n, wake, { capture: true, passive: true });
  function set(v) {
    quiet = !!v;
    resting = false;
    try {
      localStorage.setItem(KEY, quiet ? '1' : '0');
    } catch {}
    if (quiet) {
      waiting = [];
      hush();
    } else {
      wake();
      tap();
    }
    changed();
  }
  const api = {
    log: null,
    chop,
    hits,
    brush,
    frame,
    burst,
    wake,
    tap,
    cue,
    letter,
    use(c, t) {
      record = c;
      clock = t;
      ctx = null;
    }, // use: for the tests, write into a recording instead
    /* the button: what counts is what it showed before this very press woke anything up */
    toggle() {
      set(!quiet && was);
    },
    get on() {
      return on();
    },
    get live() {
      return !!live();
    },
    get quiet() {
      return quiet;
    },
    get state() {
      return {
        ctx: ctx?.state,
        ready: Object.values(bank).reduce((a, l) => a + l.length, 0),
        voices: ctx ? busy() : 0,
        loops: Object.keys(loops),
      };
    },
  };
  return api;
}
