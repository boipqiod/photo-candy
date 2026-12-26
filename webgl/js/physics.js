/* The tumble: slices are rigid discs that fall into the tray (Rapier, Apache-2.0).
   Nothing is baked, so no two batches land the same way. */
import RAPIER from '../vendor/rapier.es.js';
import { R1, TH, faceTurn, FLOOR, EDGE, TRAY, TAU, lerp, qrot } from './shared.js';

const G = 15,
  STEP = 1 / 120,
  RIM = 0.035;

export async function createPhysics() {
  await RAPIER.init();
  let unseen,
    world,
    bodies,
    prev,
    cur,
    front,
    acc,
    count,
    time,
    slow = 0,
    asleep = false;
  /* a coin on its rim can creep for ever, too little to see but enough to keep the page redrawing: once all are slow they are brought to a stop */
  function calmDown() {
    slow = speed() < 0.7 ? slow + STEP : 0;
    if (slow < 0.35) return;
    if (slow > 1.1) {
      for (const b of bodies) b.sleep();
      asleep = true;
      return;
    }
    for (const b of bodies) {
      const v = b.linvel(),
        w = b.angvel(),
        k = 1 - 5 * STEP;
      b.setLinvel({ x: v.x * k, y: v.y * k, z: v.z * k }, false);
      b.setAngvel({ x: w.x * k, y: w.y * k, z: w.z * k }, false);
    }
  }
  function wake() {
    slow = 0;
    if (asleep) {
      asleep = false;
      for (const b of bodies) b.wakeUp();
    }
  }

  function reset() {
    world?.free();
    world = new RAPIER.World({ x: 0, y: -15, z: 0 });
    world.timestep = STEP;
    world.numSolverIterations = 8;
    slow = 0;
    asleep = false;
    bodies = [];
    prev = [];
    cur = [];
    acc = 0;
    count = 0;
    time = 0;
    const fixed = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const box = (hx, hy, hz, x, y, z, a = 0) =>
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(hx, hy, hz)
          .setTranslation(x, y, z)
          .setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) })
          .setFriction(0.45)
          .setRestitution(0.12),
        fixed,
      );
    box(6, 0.5, 6, 0, FLOOR - 0.5, 2); // tray floor
    box(6, 2, 4, 0, -2.0, EDGE - 4); // slab
    const { cx, cz, hx, hz, rc, lip } = TRAY,
      hi = 3.4,
      t = 0.2; // rims: the sides go on, unseen, above the lip so that nothing leaves the tray
    unseen = new Set();
    const wall = (x, z, half, a, h) => {
      const c = box(half, h / 2, t, x + Math.sin(a) * t, FLOOR + h / 2, z + Math.cos(a) * t, a);
      if (h === hi) unseen.add(c.handle);
    };
    wall(cx, cz - hz, hx - rc + 0.05, Math.PI, lip);
    wall(cx, cz + hz, hx - rc + 0.05, 0, hi);
    wall(cx + hx, cz, hz - rc + 0.05, Math.PI / 2, hi);
    wall(cx - hx, cz, hz - rc + 0.05, -Math.PI / 2, hi);
    // nothing may drop between the table and the tray, or roll off along the edge: a steep chute, and a post on either side
    const chute = Math.atan2(0.25, 0.66);
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(3, 0.36, 0.1)
        .setTranslation(0, -0.55 - 0.1 * Math.sin(chute), 0.175 - 0.1 * Math.cos(chute))
        .setRotation({ x: -Math.sin(chute / 2), y: 0, z: 0, w: Math.cos(chute / 2) })
        .setFriction(0.2),
      fixed,
    );
    for (const sx of [-1, 1]) unseen.add(box(0.1, 1.7, 0.5, cx + sx * (hx + 0.12), FLOOR + 1.7, 0.35).handle);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const a = (((i + 0.5) / 4) * TAU) / 4;
          wall(
            cx + sx * (hx - rc + rc * Math.sin(a)),
            cz + sz * (hz - rc + rc * Math.cos(a)),
            rc * Math.tan(TAU / 32) + 0.02,
            Math.atan2(sx * Math.sin(a), sz * Math.cos(a)),
            sz < 0 ? lip : hi,
          );
        }
    // the end of the rope, which shoves each slice off the slab
    front = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, R1, -1));
    world.createCollider(
      RAPIER.ColliderDesc.cylinder(1, R1 * 0.96)
        .setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 })
        .setFriction(0.1),
      front,
    );
  }
  const pose = (b) => {
    const p = b.translation(),
      q = b.rotation();
    return { p: [p.x, p.y, p.z], q: [q.x, q.y, q.z, q.w] };
  };

  /* a piece, just cut, still standing at the blade. s: where in the rope it was, 0 to 1 */
  function add(rnd, quick, len = TH, s = 0) {
    wake();
    const long = len > 0.55,
      side = count % 2 ? 1 : -1;
    let v, spin;
    if (long) {
      const tx = count ? (((count * 0.382 + rnd() * 0.25) % 1) - 0.5) * 1.9 : 0.35 + rnd() * 0.3; // the first one stays in the middle of a narrow screen
      v = { x: tx / 0.5, y: 0.15 + rnd() * 0.35, z: 0.7 + rnd() * 0.5 + Math.max(0, 1.2 - len) * 1.6 };
      spin = { x: 0.2 + rnd() * 0.7, y: (rnd() - 0.5) * 1.1, z: (rnd() - 0.5) * 2 };
    } // it drops flat, nose first, and comes to lie on its side
    else {
      const sq = 1 - 0.35 * s,
        tx = side * (0.12 + ((count * 0.309 + rnd() * 0.3) % 1) * 0.78) * sq,
        tz = 2.0 + (((count * 0.38 + 0.55 + rnd() * 0.35) % 1) - 0.5) * 2.0 * sq,
        vy = 0.5 + rnd() * 1.4,
        fall = (vy + Math.sqrt(vy * vy + 30 * 1.45)) / 15; // spread over the tray first, then heap towards the middle
      // most of them tip a quarter turn on the way down and land picture up, some with a somersault, a few any old how
      const luck = rnd(),
        neat = luck < 0.55 || s > 0.9;
      spin =
        neat || luck < 0.8
          ? {
              x: (-(Math.PI / 2 + (neat ? 0 : TAU)) / fall) * (0.85 + rnd() * 0.3),
              y: (rnd() - 0.5) * 2,
              z: (rnd() - 0.5) * 1.4,
            }
          : { x: (rnd() - 0.5) * 12, y: (rnd() - 0.5) * 4, z: (rnd() - 0.5) * 5 };
      v = { x: tx / fall, y: vy, z: Math.max(quick ? 3.1 : 2.1, (tz - len / 2) / fall) };
    }
    const b = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(0, R1 + 0.005, len / 2 + 0.01)
        .setLinvel(v.x, v.y, v.z)
        .setAngvel(spin)
        .setCcdEnabled(true)
        .setLinearDamping(0.05)
        .setAngularDamping(long ? 0.8 : 0.35),
    );
    world.createCollider(
      RAPIER.ColliderDesc.roundCylinder(len / 2 - RIM - 0.004, R1 - RIM, RIM)
        .setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 })
        .setFriction(0.42)
        .setRestitution(long ? 0.08 : 0.18)
        .setMass(Math.min(5, len / TH)),
      b,
    );
    b.born = time;
    b.neat = !long && rnd() < 0.8;
    b.len = len;
    b.s = s;
    bodies.push(b);
    const o = pose(b);
    prev.push(o);
    cur.push(o);
    count++;
  }
  function step(dt, ropeFront) {
    if (asleep) {
      if (Math.abs(front.translation().z - (ropeFront - 1 - 0.012)) < 1e-4) return;
      wake();
    }
    acc = Math.min(acc + dt, 0.1);
    const n = Math.floor(acc / STEP),
      z1 = ropeFront - 1 - 0.012;
    let z0 = front.translation().z;
    if (n && z1 < z0 - 0.001) {
      front.setTranslation({ x: 0, y: R1, z: z1 }, true);
      z0 = z1;
    } // after a cut the end of the rope is back at the knife: it must not drag the new piece along
    for (let i = 0; i < n; i++) {
      front.setNextKinematicTranslation({ x: 0, y: R1, z: lerp(z0, z1, (i + 1) / n) });
      right();
      world.step();
      acc -= STEP;
      time += STEP;
      calmDown();
      prev = cur;
      cur = bodies.map(pose);
      knock();
    }
  }
  /* a piece whose speed changes all at once has hit something: [how hard, on the tray?, length] */
  const hits = [];
  let hear = false;
  function knock() {
    if (!hear) return;
    if (hits.length > 200) hits.length = 0;
    bodies.forEach((b, i) => {
      const p = cur[i].p,
        o = prev[i].p,
        v = [0, 1, 2].map((k) => (p[k] - o[k]) / STEP),
        w = b.was;
      b.was = v;
      if (!w || time < b.mute) return;
      const d = [v[0] - w[0], v[1] - w[1] + G * STEP, v[2] - w[2]],
        hard = Math.hypot(...d);
      if (hard < 0.5 || time - (b.rang || -9) < 0.06) return;
      b.rang = time;
      hits.push([hard, d[1] > 0.7 * hard && p[1] < FLOOR + (b.len > 0.55 ? R1 + 0.06 : 0.36), b.len]);
    });
  }
  /* while they fall, most slices lean a little towards landing picture up, so that there is something to see */
  function right() {
    for (const b of bodies) {
      const age = time - b.born;
      if (!b.neat || age > 1.5 || age < 0.12) continue;
      const v = b.linvel();
      if (v.y > -0.4) continue;
      const q = b.rotation(),
        a = qrot([q.x, q.y, q.z, q.w], [0, 0, 1]),
        w = b.angvel(),
        k = (a[1] < -0.2 ? 9 : 26) * STEP,
        f = 1 - 3.2 * STEP;
      b.setAngvel({ x: w.x * f - a[2] * k, y: w.y * f, z: w.z * f + a[0] * k }, true);
    }
  }
  function poses() {
    const k = acc / STEP;
    return cur.map((b, i) => {
      const a = prev[i] || b;
      let d = 0;
      for (let j = 0; j < 4; j++) d += a.q[j] * b.q[j];
      const s = d < 0 ? -1 : 1,
        q = a.q.map((x, j) => lerp(x * s, b.q[j], k)),
        l = Math.hypot(...q);
      return {
        p: a.p.map((x, j) => lerp(x, b.p[j], k)),
        q: q.map((x) => x / l),
        i,
        len: bodies[i].len,
        s: bodies[i].s,
      };
    });
  }
  const speed = () =>
    bodies.reduce((m, b) => {
      const v = b.linvel(),
        w = b.angvel();
      return Math.max(m, Math.hypot(v.x, v.y, v.z), Math.hypot(w.x, w.y, w.z) * 0.3);
    }, 0);

  /* which slice is under the finger */
  function pick({ o, d }) {
    const h = world.castRay(
      new RAPIER.Ray({ x: o[0], y: o[1], z: o[2] }, { x: d[0], y: d[1], z: d[2] }),
      40,
      true,
      undefined,
      undefined,
      undefined,
      undefined,
      (b) => b.parent()?.isDynamic(),
    );
    if (!h) return -1;
    const at = h.collider.parent().handle;
    return bodies.findIndex((b) => b.handle === at);
  }
  function hop(i, rnd) {
    wake();
    const b = bodies[i],
      p = b.translation();
    b.mute = time + 0.03;
    b.setLinvel(
      { x: -p.x * 0.8 + (rnd() - 0.5) * 1.2, y: 4.4 + rnd() * 0.8, z: (2.1 - p.z) * 0.8 + (rnd() - 0.5) * 0.8 },
      true,
    );
    b.setAngvel({ x: (rnd() - 0.5) * 16, y: (rnd() - 0.5) * 8, z: (rnd() - 0.5) * 16 }, true);
    bodies.forEach((c, j) => {
      if (j !== i) {
        const q = c.translation(),
          r = Math.hypot(q.x - p.x, q.z - p.z);
        if (r < 0.75) ((c.mute = time + 0.03), c.applyImpulse({ x: 0, y: 0.7 * (1 - r / 0.75), z: 0 }, true));
      }
    });
  }
  /* the candy on top of the heap jumps up and lands picture up */
  function flip() {
    wake();
    let i = 0,
      m = -1e9;
    cur.forEach((s, j) => {
      const h = s.p[1] - 0.35 * Math.hypot(s.p[0], s.p[2] - 2.1);
      if (h > m) {
        m = h;
        i = j;
      }
    });
    const b = bodies[i],
      p = b.translation(),
      q = cur[i].q,
      a = qrot(q, [0, 0, 1]),
      long = b.len > 0.9;
    let w;
    if (long) {
      // too long to stand: it turns its picture to the front, right way up
      const ph = faceTurn(b.s, b.len),
        up = qrot(q, [-Math.sin(ph), Math.cos(ph), 0]),
        Z = [0, 0.12, 0.993],
        Y = [0, 0.993, -0.12],
        X = qrot(q, [Math.cos(ph), Math.sin(ph), 0]),
        cr = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        A = [cr(X, [1, 0, 0]), cr(up, Y), cr(a, Z)],
        sn = [0, 1, 2].map((k) => (A[0][k] + A[1][k] + A[2][k]) / 2),
        cs = (X[0] + up[1] * Y[1] + up[2] * Y[2] + a[1] * Z[1] + a[2] * Z[2] - 1) / 2,
        l = Math.hypot(...sn) || 1,
        turn = Math.atan2(Math.hypot(...sn), cs);
      w = sn.map((x) => ((x / l) * turn) / 0.5);
    } else {
      const over = Math.acos(Math.max(-1, Math.min(1, a[1]))),
        l = Math.hypot(a[0], a[2]) || 1;
      w = [((-a[2] / l) * over) / 0.68, 0, ((a[0] / l) * over) / 0.68];
    }
    b.setLinvel({ x: -p.x * 0.8, y: long ? 4.3 : 5.4, z: ((long ? 1.65 : 2.1) - p.z) * (long ? 1.6 : 0.8) }, true);
    b.setAngvel({ x: w[0], y: w[1], z: w[2] }, true);
    b.born = time - 0.1;
    b.neat = !long;
    b.mute = time + 0.03;
  }
  /* the hand goes through the pile. Says which candy it has just run into, or -1: a candy counts again once the hand has left it or comes back the other way */
  function sweep([x, z], [vx, vz]) {
    wake();
    let met = -1,
      near = 0.5;
    bodies.forEach((b, i) => {
      const p = b.translation(),
        r = Math.hypot(p.x - x, p.z - z);
      if (r > 0.62) b.met = null;
      else if (r < 0.5 && (!b.met || b.met[0] * vx + b.met[1] * vz < 0)) {
        b.met = [vx, vz];
        if (r < near) {
          near = r;
          met = i;
        }
      }
    });
    const s = Math.min(1, 5 / (Math.hypot(vx, vz) + 1e-6));
    for (const b of bodies) {
      const p = b.translation(),
        r = Math.hypot(p.x - x, p.z - z);
      if (r < 0.62) {
        const k = 0.35 * (1 - r / 0.62),
          v = b.linvel();
        b.mute = time + 0.03;
        b.setLinvel({ x: lerp(v.x, vx * s, k), y: v.y + 0.25 * k, z: lerp(v.z, vz * s, k) }, true);
      }
    }
    return met;
  }

  /* does the lip of the tray stand between a spot and the eye? */
  function overLip(o, e) {
    const { cx, cz, hx, hz, lip } = TRAY,
      top = FLOOR + lip + 0.05;
    for (const [i, at] of [
      [2, cz + hz],
      [0, cx + hx],
      [0, cx - hx],
    ]) {
      const k = (at - o[i]) / (e[i] - o[i]);
      if (k > 0 && k < 1 && o[1] + (e[1] - o[1]) * k < top) return true;
    }
    return false;
  }
  /* the slice that shows the picture best: face up, in plain sight, upright. eyeOf(i): where the camera would go */
  function best(phaseOf, eyeOf) {
    const P = poses();
    let hero = 0,
      top = -1e9;
    P.forEach((s, b) => {
      const ax = qrot(s.q, [0, 0, 1]),
        ph = phaseOf(s),
        up = qrot(s.q, [-Math.sin(ph), Math.cos(ph), 0]),
        eye = eyeOf(b);
      let hidden = 0;
      for (let k = 0; k < 9; k++) {
        const a = (k * TAU) / 8,
          r = k < 8 ? R1 * 0.9 : 0,
          o = qrot(s.q, [Math.cos(a) * r, Math.sin(a) * r, bodies[b].len / 2 + 0.01]).map((x, j) => x + s.p[j]),
          d = eye.map((x, j) => x - o[j]),
          l = Math.hypot(...d);
        if (
          overLip(o, eye) ||
          world.castRay(
            new RAPIER.Ray({ x: o[0], y: o[1], z: o[2] }, { x: d[0] / l, y: d[1] / l, z: d[2] / l }),
            l,
            true,
            undefined,
            undefined,
            undefined,
            bodies[b],
            (c) => !unseen.has(c.handle),
          )
        )
          hidden++;
      }
      const v = bodies[b].linvel(),
        w = bodies[b].angvel(),
        restless = Math.hypot(v.x, v.y, v.z) + Math.hypot(w.x, w.y, w.z) * 0.4;
      const lost = s.p[1] < -2.2 || Math.abs(s.p[0]) > 2.4 || Math.abs(s.p[2] - 2) > 3 ? 40 : 0,
        sc =
          -lost -
          Math.min(6, restless * 5) +
          (bodies[b].len > 0.9 && ax[1] < 0.9
            ? (ax[2] > 0.8 ? 3.2 : ax[2] > 0 ? ax[2] * 3 : -6) + up[1] * 1.2
            : (ax[1] > 0.92 ? 4 : ax[1] > 0 ? ax[1] * 4 : -6) - up[2] * 0.7) -
          hidden * 1.8 -
          Math.hypot(s.p[0], s.p[2] - 2) * 0.7;
      if (sc > top) {
        top = sc;
        hero = b;
        best.hidden = hidden;
        best.level = bodies[b].len > 0.9 && ax[1] < 0.9 ? up[1] : 1;
      }
    });
    best.score = top;
    return hero;
  }
  /* deepest overlap between two slices, for the tests */
  function overlap() {
    let m = 0;
    world.forEachCollider?.((a) => {
      if (!a.parent()?.isDynamic()) return;
      world.contactPairsWith(a, (b) => {
        if (!b.parent()?.isDynamic()) return;
        world.contactPair(a, b, (f) => {
          for (let i = 0; i < f.numContacts(); i++) m = Math.max(m, -f.contactDist(i));
        });
      });
    });
    return m;
  }
  // a few slices fall once before anybody looks, so that the browser has this code ready at the first chop
  reset();
  {
    let x = 0.4;
    const r = () => (x = (x * 7.13 + 0.317) % 1);
    for (let i = 0; i < 5; i++) add(r);
    for (let i = 0; i < 50; i++) {
      step(1 / 60, 0);
      poses();
    }
    best(
      () => 0,
      () => [0, 5, 5],
    );
  }
  reset();
  return {
    hits,
    set hear(v) {
      hear = v;
      if (!v) for (const b of bodies) b.was = null;
    },
    reset,
    add,
    step,
    poses,
    speed,
    pick,
    hop,
    flip,
    sweep,
    best,
    overlap,
    get count() {
      return count;
    },
  };
}
