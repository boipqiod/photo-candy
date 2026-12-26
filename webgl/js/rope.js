/* The shape of the log while it is pulled into a rope and eaten up by the blade.
   Everything follows from "pull" (0 thick log .. 1 finished rope): the ends keep
   their size longest, the middle thins first, the volume never changes. */
import { R0, L0, LAM, ROPE, TWIST, clamp, lerp, smooth } from './shared.js';
import { RINGS } from './shaders.js';

export function createRope() {
  const data = new Float32Array(RINGS * 2 * 4); // row 0: x,y,z,radius   row 1: twist angle, material s, warp, twist rate
  function shape({ pull: u, used, feed, air, wob, jolt, spin = 0 }) {
    const tw = smooth(0.12, 1, u) * TWIST,
      s0 = Math.min(used / ROPE, 0.9999),
      reach = air * 0.55;
    const lam = (s) => {
      const e = Math.pow(Math.abs(2 * s - 1), 1.6),
        sp = 0.42;
      const us = smooth(0, 1, clamp(u * (1 + sp) - sp * e));
      return Math.pow(LAM, lerp(us, u, 0.25));
    };
    let z = feed + reach,
      s = s0;
    const ds = (1 - s0) / (RINGS - 1);
    for (let i = 0; i < RINGS; i++) {
      const l = lam(s),
        r = R0 / Math.sqrt(l),
        o = i * 4,
        o2 = (RINGS + i) * 4;
      if (i) z -= lam(s - ds * 0.5) * L0 * ds;
      const d = reach + feed - z; // distance from the front end
      const lift =
        air * (0.55 * Math.exp(-d * 0.55) + 0.35 * smooth(4, 11, d)) +
        Math.abs(wob) * Math.exp(-d * 0.4) +
        jolt * Math.exp(-d * 1.2);
      data[o] = 0.05 * Math.sin(d * 0.8) * air + 0.035 * Math.sin(d * 1.1) * smooth(0, 3, d) * u;
      data[o + 1] = r + lift;
      data[o + 2] = z;
      data[o + 3] = r;
      data[o2] = -tw * s - spin;
      data[o2 + 1] = s;
      data[o2 + 2] = smooth(1.2, 4.5, l);
      data[o2 + 3] = tw / (l * L0);
      s += ds;
    }
  }
  return { data, shape };
}
