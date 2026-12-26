/* A whole candy inside a web address, so that sending one to a friend needs no server.
   The picture is already just a few flat colours, so it is shrunk to a small grid and
   squeezed with an adaptive binary coder: every cell is guessed from its neighbours and
   only the surprises cost space. Only the finished candy picture is in the link, never
   the photo it was made from. */
import { JACKETS } from './look.js';

const GRID = 112,
  VERSION = 1;
const inside = (x, y, N) => Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2) < N / 2;

function coder(bytes) {
  // bytes given: read them. none: write
  const out = [],
    P = new Uint16Array(4096).fill(32768);
  let lo = 0,
    hi = 0xffffffff,
    x = 0,
    at = 0;
  const reading = !!bytes;
  const next = () => (at < bytes.length ? bytes[at++] : 0);
  if (reading) for (let i = 0; i < 4; i++) x = ((x << 8) | next()) >>> 0;
  function bit(ctx, y) {
    const mid = lo + Math.floor((hi - lo) / 65536) * Math.min(65000, Math.max(500, P[ctx]));
    if (reading) y = x <= mid ? 1 : 0;
    if (y) hi = mid;
    else lo = mid + 1;
    P[ctx] += y ? (65535 - P[ctx]) >> 4 : -(P[ctx] >> 4);
    while ((lo ^ hi) >>> 24 === 0) {
      if (!reading) out.push(hi >>> 24);
      lo = (lo << 8) >>> 0;
      hi = ((hi << 8) | 255) >>> 0;
      if (reading) x = ((x << 8) | next()) >>> 0;
    }
    return y;
  }
  return {
    bit,
    end() {
      out.push(lo >>> 24, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
      while (out.length && out[out.length - 1] === 0) out.pop();
      return out;
    },
  };
}
/* walk the grid once; the same walk writes and reads */
function walk(c, g, N, reading) {
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      if (!inside(x, y, N)) continue;
      const at = (dx, dy) => (x + dx < 0 || x + dx >= N || y + dy < 0 ? 15 : g[i + dx + dy * N]),
        w = at(-1, 0),
        n = at(0, -1),
        nw = at(-1, -1),
        ne = at(1, -1),
        ww = x > 1 ? g[i - 2] : 15,
        nn = y > 1 ? g[i - 2 * N] : 15;
      const shape =
          (w === n) | ((w === nw) << 1) | ((n === ne) << 2) | ((w === ww) << 3) | ((n === nn) << 4) | ((nw === n) << 5),
        tried = [];
      let v = reading ? -1 : g[i],
        k = 0;
      for (const guess of [w, n, ne, nw]) {
        if (tried.includes(guess)) continue;
        tried.push(guess);
        if (c.bit(k * 64 + shape, reading ? 0 : v === guess ? 1 : 0)) {
          v = guess;
          k = -1;
          break;
        }
        k++;
      }
      if (k !== -1) {
        let t = 1;
        for (let b = 3; b >= 0; b--) t = t * 2 + c.bit(1024 + w * 16 + t, reading ? 0 : (v >> b) & 1);
        v = t - 16;
      }
      g[i] = v;
    }
}

export function pack(candy, jacket) {
  const { N, labels, palette } = candy,
    g = new Uint8Array(GRID * GRID).fill(15),
    S = 5;
  const used = [...new Set(labels)].filter((l) => l !== 255 && l < palette.length).slice(0, 15),
    slot = new Map(used.map((l, i) => [l, i]));
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) {
      if (!inside(x, y, GRID)) continue; // never written, so the reader must not depend on it either
      const vote = new Float32Array(16);
      for (let q = 0; q < S * S; q++) {
        const u = (((x + ((q % S) + 0.5) / S) / GRID) * N) | 0,
          v = (((y + (((q / S) | 0) + 0.5) / S) / GRID) * N) | 0,
          l = labels[v * N + u],
          k = slot.has(l) ? slot.get(l) : 15;
        vote[k] += l === palette.length - 1 ? 1.25 : 1;
      } // thin chocolate lines must survive the shrinking
      let b = 15;
      for (let k = 0; k < 16; k++) if (vote[k] > vote[b]) b = k;
      g[y * GRID + x] = b;
    }
  const c = coder();
  walk(c, g, GRID, false);
  const bytes = [VERSION, (used.length << 4) | jacket, ...used.flatMap((l) => palette[l]), ...c.end()];
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function unpack(text) {
  try {
    if (!/^[\w-]{20,9000}$/.test(text)) return null;
    const b = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    if (b[0] !== VERSION) return null;
    const K = b[1] >> 4,
      jacket = Math.min(b[1] & 15, JACKETS.length - 1),
      palette = [];
    for (let i = 0; i < K; i++) palette.push([b[2 + i * 3], b[3 + i * 3], b[4 + i * 3]]);
    const g = new Uint8Array(GRID * GRID).fill(15);
    walk(coder(b.subarray(2 + K * 3)), g, GRID, true);
    const M = GRID * 4,
      big = new Uint8Array(M * M);
    for (let y = 0; y < M; y++)
      for (let x = 0; x < M; x++) {
        const l = g[(y >> 2) * GRID + (x >> 2)];
        big[y * M + x] = l >= K ? 255 : l;
      }
    return { candy: { N: M, K, labels: Candify.roundOff(big, M, K, M * 0.0072), palette }, jacket };
  } catch {
    return null;
  }
}
