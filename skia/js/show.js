/* The show: log, pull, chop, tumble, close-up. Knows about time and hands, not about
   pixels: step(dt) moves everything on, state() is what scene.draw() needs. */
import { R0, R1, L0, TH, ROPE, MAXL, faceTurn, clamp, lerp, smooth, smoother, rng, V, qrot } from './shared.js';

const UP = [0, 1, 0];
/* one framing of a candy face, used for the first and the last shot so that the loop is a match cut */
export function faceShot(f, k, dolly = 1, above = 0.25) {
  const d = 6.5 * f.r * dolly,
    dir = V.norm(V.add(V.add(V.mul(f.X, 0.36 * k), V.mul(f.Y, above * k)), f.Z));
  return { e: V.add(f.c, V.mul(dir, d)), t: V.add(f.c, V.mul(f.Y, -0.06 * f.r)), u: f.Y };
}
export const LOG = { c: [0, R0, TH], X: [1, 0, 0], Y: UP, Z: [0, 0, 1], r: R0 };
const KEYS = [
  // camera stops: 0-1 log, 2-3 pulling, 3-5 chopping, 6 looking into the tray
  { ...faceShot(LOG, 1), aper: 0.25 },
  { ...faceShot(LOG, 1.1, 1.02), aper: 0.3 },
  { e: [5.4, 4.2, 7.2], t: [0.35, 0.55, -1.0], u: UP, aper: 0.2 },
  { e: [3.3, 2.7, 7.0], t: [-0.12, -0.08, 0.15], u: UP, aper: 0.3 },
  { e: [1.9, 3.4, 8.6], t: [-0.12, -0.42, 0.85], u: UP, aper: 0.2 },
  { e: [0.7, 6.1, 8.7], t: [0, -0.85, 1.35], u: UP, aper: 0.2 },
  { e: [0.3, 6.3, 8.1], t: [0, -0.95, 1.55], u: UP, aper: 0.2 },
];
/* the wrapped candy is seen from the side, both twists in view; opening it swings the camera round to the cut face */
const MID = [0, R0, TH - L0 / 2],
  TURNS = 2.25 * Math.PI * 2;
const AUTO = [TH, TH, 0.6, TH, 1.3, TH, TH, 0.8, TH, 1.9, TH, TH, 0.5, TH, 1.1, TH]; // lengths of the pieces when it plays by itself

export function createShow(on = {}) {
  let physics = null,
    rnd = rng(Date.now()),
    phase,
    now = 0,
    at = 0,
    auto = false;
  let pull,
    goal,
    done,
    chops = [],
    used = 0,
    extra = 0,
    pressed = 0,
    grown = 0,
    lift = 0,
    reach = 0,
    room = 0,
    next,
    queue,
    held,
    feedT,
    crumbs,
    camX,
    hero,
    g,
    calm,
    flips = 0,
    flipT = -9,
    flat = 0,
    heroF = null,
    un = 0,
    unGoal = 0,
    away = 0,
    side = 0,
    touched = 0;
  const go = (p) => {
    phase = p;
    at = now;
    on.phase?.(p);
  };

  function restart({ play = false, wrap = false } = {}) {
    un = unGoal = away = 0;
    touched = now;
    side = wrap ? 1 : 0;
    auto = play;
    pull = goal = 0;
    done = 0;
    chops = [];
    used = extra = grown = lift = reach = room = 0;
    next = 0;
    queue = 0;
    held = false;
    feedT = [0.06, 0.11];
    crumbs = [];
    camX = 0;
    hero = -1;
    heroF = null;
    g = 0;
    calm = 0;
    flipT = -9;
    physics?.reset();
    go(wrap ? 'wrap' : 'log');
  }

  /* hands */
  const dragPull = (d) => {
    if (phase === 'wrap') {
      touched = now;
      if (!away) unGoal = clamp(unGoal + d, 0, 1);
      return;
    }
    if (phase === 'log') go('pull');
    if (phase === 'pull') goal = clamp(goal + d, 0, 1);
  };
  function letGo() {
    if (phase === 'chop' && held) {
      held = false;
      if (next) queue = Math.min(queue + 1, 3);
      else schedule(0.02);
      return;
    }
    held = false;
    if (phase === 'wrap' && unGoal > 0.6) unGoal = 1;
    if (phase === 'pull' && goal > 0.6) goal = 1;
  }
  /* down: the candy comes forward for as long as the finger stays. up: the knife falls */
  function press() {
    if (phase !== 'chop' || tail()) return;
    held = true;
    pressed = now;
  }
  const fed = () => (chops.length ? lastCut() + feedT[0] + feedT[1] : at),
    left = () => ROPE - used,
    tail = () => left() <= TH * 1.5,
    base = () => (tail() ? left() : TH); // tail: too little is left to cut again, it falls off by itself
  const schedule = (wait) => {
    next = Math.max(now + wait + 0.05, fed() + 0.004);
  };

  function cut() {
    const len = base() + extra,
      t = next,
      s = (used + len / 2) / ROPE;
    chops.push(t);
    used += len;
    extra = grown = 0;
    next = 0;
    const quick = queue > 0;
    feedT = quick ? [0.028, 0.058] : [0.06, 0.11];
    pressed = Math.max(pressed, t);
    physics.add(rnd, quick, len, s);
    on.chop?.(chops.length, len);
    for (let i = 0; i < 8; i++)
      crumbs.push({
        t,
        p: [(rnd() - 0.5) * 0.7, 0.05 + rnd() * 0.75, 0.02],
        v: [(rnd() - 0.5) * 2.8, 0.6 + rnd() * 2.4, 0.7 + rnd() * 2.6],
        s: 0.007 + 0.022 * rnd() * rnd(),
        a: rnd() * 6.28,
        b: rnd() * 6.28,
        w: (rnd() - 0.5) * 30,
        c: rnd() < 0.38 ? 1 : 0,
      });
    if (tail()) {
      held = false;
      queue = 0;
      feedT = [0.1, 0.24];
    } else if (queue > 0) {
      queue--;
      schedule(0);
    }
  }
  function end() {
    const len = left();
    physics.add(rnd, false, len, 1 - len / 2 / ROPE);
    used = ROPE;
    flips = 0;
    go('settle');
  }
  const lastCut = () => (chops.length ? chops[chops.length - 1] : -9);
  const feed = () =>
    left() < 0.001 ? 0 : base() * (chops.length ? smoother((now - lastCut() - feedT[0]) / feedT[1]) : 1) + extra;
  const most = () => Math.max(0, Math.min(MAXL, left() - TH) - base()); // a bit always stays behind the knife: a piece must not hang in the air

  function step(dt) {
    now += dt;
    let t = now - at;
    if (phase === 'wrap') {
      un += (unGoal - un) * (1 - Math.exp(-dt * 7));
      if (!away && un > 0.985) {
        unGoal = 1;
        away = 0.001;
        on.open?.();
      }
      if (away) {
        away = Math.min(1, away + dt / 0.85);
        side = Math.max(0, side - dt / 1.35);
        if (!side && away >= 1) go('log');
      }
    }
    if (phase === 'log' && auto && t > 0.7) go('pull');
    if (phase === 'pull') {
      if (auto) {
        const a = smoother(t / 0.75),
          b = smoother((t - 0.62) / 1.28);
        goal = 0.3 * a + 0.7 * b;
        pull = goal;
      } else pull += (goal - pull) * (1 - Math.exp(-dt * 9));
      if (pull > 0.994 && physics) {
        pull = 1;
        done = now;
        go('chop');
      }
    }
    if (phase === 'chop') {
      t = now - at; // the phase may have begun a line ago
      if (tail()) {
        if (now > fed()) end();
      } else if (auto && !next) {
        if (!held && t > 0.5 && now - fed() > 0.05) press();
        else if (
          held &&
          base() + extra >= Math.min(AUTO[chops.length % AUTO.length], base() + most()) - 0.02 &&
          now - pressed > 0.05
        )
          letGo();
      }
      if (held && !next && now > fed() && t > 0.3 && (auto || now - pressed > 0.17)) {
        grown += dt;
        extra = Math.min(most(), extra + dt * (0.7 + 1.3 * clamp(grown / 0.9)));
      }
      lift += ((held && grown > 0 ? 0.32 : 0) - lift) * (1 - Math.exp(-dt * 14));
      if (next && now >= next && t > 0.45) cut();
    }
    if (physics && (chops.length || extra)) physics.step(dt, left() < 0.001 ? -2 : feed());
    if (phase === 'settle' || phase === 'tray') {
      t = now - at;
      calm = physics.speed() < 0.9 ? calm + dt : Math.min(calm, 0); // one slice may still wobble like a coin; best() leaves that one out
      if (t > (phase === 'tray' ? 2.6 : 0.9) && (calm > 0.2 || t > 7.5)) {
        calm = 0.05;
        const P = physics.poses();
        hero = physics.best(phaseOf, (i) => heroShot(P, i).e);
        const seen = physics.best.score >= 1.6 && physics.best.hidden < 2 && (physics.best.level > 0.8 || flips > 2);
        if (seen || t > 7.5) go('hero');
        else if (flips < 5 && now - flipT > 1.1) {
          flips++;
          flipT = now;
          calm = -0.4;
          physics.flip();
        }
      }
    }
    if (phase === 'hero' && auto && t > 3) on.loop?.();
    // the camera chases its stop
    const x =
      phase === 'log' || phase === 'wrap'
        ? 0
        : phase === 'pull'
          ? 0.9 + 2.1 * pull
          : phase === 'chop'
            ? 3 + ((k) => (k < 0.37 ? k / 0.37 : 1 + (k - 0.37) / 0.63))(used / ROPE)
            : 6;
    if (extra) room = Math.max(room, extra * 0.45);
    reach +=
      ((phase === 'chop' ? Math.max(extra, room) : 0) - reach) *
      (1 - Math.exp(-dt * (phase !== 'chop' ? 5 : extra > reach ? 9 : 1.3)));
    camX += (x - camX) * (1 - Math.exp(-dt * (phase === 'pull' ? 7 : 4.2)));
    g = phase === 'hero' ? clamp(g + dt / 1.5) : clamp(g - dt / 0.7);
    flat += ((on.flat?.() ? 1 : 0) - flat) * (1 - Math.exp(-dt * 6));
  }

  function bladeY() {
    const last = lastCut(),
      dt = now - last;
    let y;
    if (phase === 'log' || phase === 'wrap' || phase === 'pull') return 4;
    if (phase !== 'chop') return 3.6 * smoother((dt - 0.06) / 0.55);
    if (!chops.length) y = lerp(3.4, 1.15, smoother((now - at) / 0.45));
    else {
      const quick = feedT[0] < 0.05,
        rest = quick ? 0.012 : 0.055,
        rise = quick ? 0.07 : 0.17,
        top = quick ? 1.0 : 1.15;
      y = top * Math.sin((clamp((dt - rest) / rise) * Math.PI) / 2);
    }
    y += lift;
    if (next) {
      const fall = 0.06;
      y *= 1 - clamp((now - next + fall) / fall) ** 2;
    }
    return y;
  }

  const phaseOf = (s) => faceTurn(s.s, s.len);
  function heroShot(poses, i = hero) {
    const s = poses[i];
    if (!s) return null;
    const ph = phaseOf(s),
      Z = qrot(s.q, [0, 0, 1]);
    let Y = qrot(s.q, [-Math.sin(ph), Math.cos(ph), 0]);
    if (s.len > 0.9) {
      const k = smooth(0.75, 0.45, Math.abs(Z[1])),
        W = V.norm(V.sub(UP, V.mul(Z, Z[1])));
      if (k > 0) Y = V.norm(V.lerp(Y, W, k * 0.5));
    } // a long piece lies on its side: halfway between a level table and a level picture
    return faceShot(
      { c: V.add(s.p, V.mul(Z, s.len / 2)), X: V.cross(Y, Z), Y, Z, r: R1 },
      on.heroK?.() ?? 1,
      1.06 - 0.06 * smooth(1.5, 2.6, now - at),
      s.len > 0.9 ? lerp(0.25, 0.85, smooth(0.75, 0.45, Math.abs(Z[1]))) : 0.25,
    );
  }
  function camera(poses) {
    const x = clamp(camX, 0, KEYS.length - 1.001),
      i = x | 0,
      f = x - i,
      f2 = f * f,
      f3 = f2 * f,
      K = (j) => KEYS[clamp(j, 0, KEYS.length - 1)],
      mix = (n) =>
        [0, 1, 2].map((j) => {
          const a = K(i)[n][j],
            b = K(i + 1)[n][j],
            m1 = (b - K(i - 1)[n][j]) / 2,
            m2 = (K(i + 2)[n][j] - a) / 2;
          return (2 * f3 - 3 * f2 + 1) * a + (f3 - 2 * f2 + f) * m1 + (3 * f2 - 2 * f3) * b + (f3 - f2) * m2;
        });
    let c = { e: mix('e'), t: mix('t'), u: mix('u'), aper: lerp(K(i).aper, K(i + 1).aper, f) };
    const near = 1 - smooth(0.9, 1.6, camX),
      D = on.dolly?.() || 1,
      look = on.logK?.() ?? 1;
    if (near > 0.001 && (D !== 1 || look !== 1)) {
      const F = faceShot(LOG, look, D);
      c = { e: V.lerp(c.e, F.e, near), t: V.lerp(c.t, F.t, near), u: UP, aper: c.aper };
    }
    if (flat > 0.001) {
      const F = faceShot(LOG, 0, D);
      c = { e: V.lerp(c.e, F.e, flat), t: V.lerp(c.t, F.t, flat), u: UP, aper: c.aper * (1 - flat) };
    }
    if (phase === 'hero') heroF = heroShot(poses) || heroF;
    if (g > 0 && heroF) {
      const k = smoother(g),
        a = smoother(clamp(g * 1.3));
      c = {
        t: V.lerp(c.t, heroF.t, a),
        e: V.lerp(c.e, heroF.e, k),
        u: V.lerp(c.u, heroF.u, smooth(0.25, 1, k)),
        aper: lerp(c.aper, 0.45, k),
        lens: lerp(1, on.lens?.() || 1, k),
      };
    } // a wider lens, not a step back: from further off other slices get in the way
    if (reach > 0.001) {
      const w = on.wide?.();
      c = {
        ...c,
        e: V.add(c.e, w ? [-0.3 * reach, 0.42 * reach, 1.0 * reach] : [-0.38 * reach, 0.28 * reach, 0.42 * reach]),
        t: V.add(c.t, w ? [0, 0.12 * reach, 0.14 * reach] : [0.02 * reach, -0.05 * reach, 0.3 * reach]),
      };
    } // a long piece coming out needs room in the picture
    if (side > 0) {
      const k = smoother(side),
        polar = (e, t) => {
          const d = V.sub(e, t),
            l = Math.hypot(...d);
          return [Math.atan2(d[0], d[2]), Math.asin(d[1] / l), l];
        },
        A = polar(c.e, c.t),
        sway = (on.sway?.() ?? 1) * (1 - smooth(3, 5, now - touched)),
        B = [1.36 + 0.07 * sway * Math.sin(now * 0.55), 0.3 + 0.03 * sway * Math.sin(now * 0.41), on.wrapD?.() || 9],
        P = A.map((x, i) => lerp(x, B[i], k)),
        t = V.lerp(c.t, MID, k);
      c = {
        ...c,
        t,
        e: V.add(t, [
          Math.sin(P[0]) * Math.cos(P[1]) * P[2],
          Math.sin(P[1]) * P[2],
          Math.cos(P[0]) * Math.cos(P[1]) * P[2],
        ]),
        aper: c.aper * (1 - smooth(0, 0.4, k)),
      };
    }
    const d = now - lastCut();
    if (d < 0.3) {
      const s = 0.03 * Math.exp(-d * 18) * Math.sin(d * 75) * (feedT[0] < 0.05 ? 0.35 : 1);
      c.e = V.add(c.e, [0, s, 0]);
      c.t = V.add(c.t, [0, s * 1.6, 0]);
    } // the thud
    return c;
  }

  /* the close-up, whatever the camera is doing now: for the saved picture */
  function portrait() {
    const P = physics?.poses() || [];
    return hero >= 0 && P[hero] ? { ...heroShot(P), aper: 0.45 } : null;
  }
  /* a push without a drag, for the round button and the keys */
  function state() {
    const poses = physics ? physics.poses() : [],
      q = now - done,
      d = now - lastCut();
    return {
      now,
      slices: poses,
      crumbs,
      blade: bladeY(),
      cam: camera(poses),
      wrap: phase === 'wrap' && away < 1 ? { o: un, q: away, turn: (1 - un) * TURNS } : null,
      rope: {
        spin: phase === 'wrap' ? (1 - un) * TURNS : 0,
        pull,
        used,
        gone: left() < 0.001,
        feed: feed() + (held && extra > 0 && extra >= most() - 1e-6 ? 0.006 * Math.sin(now * 55) : 0),
        air: smooth(0, 0.14, pull) * (1 - smooth(0.84, 1, pull)),
        wob: done && q < 1 ? Math.exp(-q * 7) * Math.sin(q * 26) * 0.06 : 0,
        jolt: Math.exp(-d * 38) * 0.03,
      },
    };
  }

  /* playing with the finished pile */
  function poke(ray) {
    if (!['hero', 'tray', 'settle'].includes(phase) || !physics) return false;
    const i = physics.pick(ray);
    if (i < 0) return false;
    physics.hop(i, rnd);
    on.touch?.(i, 1);
    calm = 0;
    flips = 0;
    if (phase !== 'settle') go('tray');
    return true;
  }
  function stir(p, v) {
    if (!['hero', 'tray'].includes(phase)) return;
    const i = physics.sweep(p, v);
    if (i >= 0) on.touch?.(i, Math.hypot(...v) / 5);
    calm = 0;
    if (phase === 'hero') go('tray');
    else at = now;
    flips = 0;
  }

  return {
    restart,
    step,
    state,
    portrait,
    dragPull,
    letGo,
    press,
    poke,
    stir,
    attach(p) {
      physics = p;
    },
    takeOver() {
      auto = false;
      goal = pull;
      held = false;
    },
    snapCamera() {
      camX = 0;
      flat = on.flat?.() ? 1 : 0;
    },
    get phase() {
      return phase;
    },
    get auto() {
      return auto;
    },
    get left() {
      return Math.ceil(left() / TH - 0.01);
    },
    get cuts() {
      return chops.length;
    },
    get out() {
      return extra;
    },
    get held() {
      return held;
    },
    get used() {
      return used / ROPE;
    },
    get pull() {
      return pull;
    },
    get un() {
      return un;
    },
    get wrapped() {
      return phase === 'wrap' && !away;
    },
    get now() {
      return now;
    },
    get hero() {
      return hero;
    },
  };
}
