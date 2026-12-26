/* Sizes everybody agrees on, and a tiny vector / matrix kit. */
export const TAU = Math.PI * 2;
export const R0 = 1,
  L0 = 1.7; // thick log: radius, length
export const R1 = 0.42; // radius once pulled
export const LAM = (R0 * R0) / (R1 * R1); // total stretch: the volume stays the same, so longer means thinner
export const TH = 0.2; // thickness of a piece cut with a quick tap
export const MAXL = 2.5; // the longest piece: more would not lie in the tray
export const ROPE = L0 * LAM; // length of the finished rope
export const NS = 50; // most pieces one rope can give
export const TWIST = 8.5; // twist put in while pulling (rad)
export const FLOOR = -1.25; // tray floor; the slab top is y = 0
export const EDGE = 0.05; // z of the slab's front edge
export const TRAY = { cx: 0, cz: 2.05, hx: 1.52, hz: 1.8, rc: 0.55, lip: 0.34 };
export const CORE = 0.8; // the picture lives inside this share of the radius

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
/* how far the picture has turned on the front face of a piece */
export const faceTurn = (s, len) => -TWIST * (s - len / 2 / ROPE);
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => {
  x = clamp((x - a) / (b - a));
  return x * x * (3 - 2 * x);
};
export const smoother = (x) => {
  x = clamp(x);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* tiny vector / matrix kit (column-major) */
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  lerp: (a, b, k) => a.map((x, i) => lerp(x, b[i], k)),
};
export function mat4mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  return o;
}
export function lookAt(e, t, up) {
  const z = V.norm(V.sub(e, t)),
    x = V.norm(V.cross(up, z)),
    y = V.cross(z, x);
  return new Float32Array([
    x[0],
    y[0],
    z[0],
    0,
    x[1],
    y[1],
    z[1],
    0,
    x[2],
    y[2],
    z[2],
    0,
    -V.dot(x, e),
    -V.dot(y, e),
    -V.dot(z, e),
    1,
  ]);
}
export function persp(ty, as, n, f) {
  const k = 1 / ty;
  return new Float32Array([k / as, 0, 0, 0, 0, k, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]);
}
export function ortho(w, h, n, f) {
  return new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
}
export function qrot(q, v) {
  const [x, y, z, w] = q,
    a = y * v[2] - z * v[1] + w * v[0],
    b = z * v[0] - x * v[2] + w * v[1],
    c = x * v[1] - y * v[0] + w * v[2];
  return [v[0] + 2 * (y * c - z * b), v[1] + 2 * (z * a - x * c), v[2] + 2 * (x * b - y * a)];
}
