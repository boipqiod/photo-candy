/* Turns a photo into a picture that candy makers could build: a few flat sugar
   colours, soft shapes, dark chocolate lines. Plain functions on arrays, no DOM.

   candify(rgba, N, mask, opt) -> { N, K, labels: Uint8Array(N*N), palette: [[r,g,b]..] }
   label 255 = no picture there (the cream sugar shows). */
'use strict';
const Candify = (() => {
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const toLin = Float32Array.from({ length: 256 }, (_, i) => {
    const c = i / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const toSrgb = (c) => Math.round(255 * clamp(c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055, 0, 1));
  function rgb2lab(R, G, B) {
    // OKLab
    const r = toLin[R],
      g = toLin[G],
      b = toLin[B];
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
      m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
      s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  }
  function lab2lin([L, a, b]) {
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3,
      m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3,
      s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
  }
  const lab2rgb = (c) => lab2lin(c).map(toSrgb),
    inGamut = (c) => lab2lin(c).every((v) => v > -0.002 && v < 1.002); // outside it, colours would clip and drift to another hue

  /* box blur, three passes look like a gaussian */
  function blur(src, N, sigma, out = new Float32Array(src.length)) {
    const r = Math.max(1, Math.round(Math.sqrt(sigma * sigma * 4 + 1) / 2 - 0.5)),
      t = new Float32Array(src.length),
      w = 1 / (2 * r + 1);
    out.set(src);
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 0; y < N; y++) {
        let s = 0,
          o = y * N;
        for (let x = -r; x <= r; x++) s += out[o + clamp(x, 0, N - 1)];
        for (let x = 0; x < N; x++) {
          t[o + x] = s * w;
          s += out[o + Math.min(N - 1, x + r + 1)] - out[o + Math.max(0, x - r)];
        }
      }
      for (let x = 0; x < N; x++) {
        let s = 0;
        for (let y = -r; y <= r; y++) s += t[x + N * clamp(y, 0, N - 1)];
        for (let y = 0; y < N; y++) {
          out[x + N * y] = s * w;
          s += t[x + N * Math.min(N - 1, y + r + 1)] - t[x + N * Math.max(0, y - r)];
        }
      }
    }
    return out;
  }

  /* Kuwahara filter: each spot takes the average of its calmest neighbourhood, so
   skin and fur turn into flat areas while the outlines stay sharp */
  function kuwahara(ch, N, r) {
    const M = N + 1,
      sat = ch.map(() => new Float64Array(M * M)),
      sq = new Float64Array(M * M);
    for (let y = 0; y < N; y++) {
      const run = ch.map(() => 0);
      let rq = 0;
      for (let x = 0; x < N; x++) {
        const i = y * N + x,
          j = (y + 1) * M + x + 1;
        ch.forEach((c, k) => {
          run[k] += c[i];
          sat[k][j] = sat[k][j - M] + run[k];
        });
        rq += ch[0][i] ** 2 + ch[1][i] ** 2 + ch[2][i] ** 2;
        sq[j] = sq[j - M] + rq;
      }
    }
    const out = ch.map(() => new Float32Array(N * N)),
      m = [0, 0, 0];
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        let W = 0;
        const acc = [0, 0, 0];
        for (let q = 0; q < 4; q++) {
          const x0 = Math.max(0, q & 1 ? x : x - r),
            x1 = Math.min(N, (q & 1 ? x + r : x) + 1),
            y0 = Math.max(0, q & 2 ? y : y - r),
            y1 = Math.min(N, (q & 2 ? y + r : y) + 1),
            n = (x1 - x0) * (y1 - y0);
          const a = y1 * M + x1,
            b = y0 * M + x1,
            c = y1 * M + x0,
            d = y0 * M + x0;
          let v = (sq[a] - sq[b] - sq[c] + sq[d]) / n;
          for (let k = 0; k < 3; k++) {
            m[k] = (sat[k][a] - sat[k][b] - sat[k][c] + sat[k][d]) / n;
            v -= m[k] * m[k];
          }
          const w = 1 / (1e-5 + Math.max(0, v)) ** 2;
          W += w;
          for (let k = 0; k < 3; k++) acc[k] += w * m[k];
        }
        const i = y * N + x;
        for (let k = 0; k < 3; k++) out[k][i] = acc[k] / W;
      }
    return out;
  }

  function kmeans(P, K, seed = 7) {
    // P: [[L,a,b,weight]..], k-means++ start, then Lloyd
    let s = seed;
    const rnd = () => ((s = (Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5) | 0) >>> 0) / 4294967296,
      C = [P[P.length >> 1].slice(0, 3)],
      D = new Float64Array(P.length).fill(1e9);
    const d2 = (p, c) => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2;
    while (C.length < K) {
      let sum = 0;
      P.forEach((p, i) => {
        D[i] = Math.min(D[i], d2(p, C[C.length - 1]));
        sum += D[i] * p[3];
      });
      let t = rnd() * sum,
        i = 0;
      while (i < P.length - 1 && (t -= D[i] * P[i][3]) > 0) i++;
      C.push(P[i].slice(0, 3));
    }
    for (let it = 0; it < 24; it++) {
      const A = C.map(() => [0, 0, 0, 0]);
      for (const p of P) {
        let b = 0,
          bd = 1e9;
        C.forEach((c, k) => {
          const d = d2(p, c);
          if (d < bd) {
            bd = d;
            b = k;
          }
        });
        const a = A[b];
        a[0] += p[0] * p[3];
        a[1] += p[1] * p[3];
        a[2] += p[2] * p[3];
        a[3] += p[3];
      }
      A.forEach((a, k) => {
        if (a[3]) C[k] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]];
      });
    }
    return C;
  }

  /* give islands that are too small to build out of sugar to the neighbour they touch most */
  function dropSpecks(lab, N, K, minArea) {
    const seen = new Int32Array(N * N).fill(-1),
      st = [];
    let id = 0;
    for (let i0 = 0; i0 < N * N; i0++) {
      if (seen[i0] >= 0 || lab[i0] === 255) continue;
      const L = lab[i0],
        cells = [i0],
        touch = new Map();
      seen[i0] = id;
      st.push(i0);
      while (st.length) {
        const i = st.pop(),
          x = i % N;
        for (const j of [x ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) {
          if (j < 0 || j >= N * N) continue;
          if (lab[j] !== L) {
            if (lab[j] !== 255) touch.set(lab[j], (touch.get(lab[j]) || 0) + 1);
          } else if (seen[j] < 0) {
            seen[j] = id;
            cells.push(j);
            st.push(j);
          }
        }
      }
      id++;
      const need = typeof minArea === 'function' ? minArea(L) : minArea;
      if (cells.length < need && !touch.size) {
        for (const i of cells) lab[i] = 255;
      } else if (cells.length < need) {
        let b = 0,
          bn = 0;
        touch.forEach((n, l) => {
          if (n > bn) {
            bn = n;
            b = l;
          }
        });
        for (const i of cells) lab[i] = b;
      }
    }
  }

  /* smooth, rounded borders: every colour spreads a little, the strongest wins */
  function roundOff(lab, N, K, sigma) {
    const best = new Float32Array(N * N),
      out = new Uint8Array(N * N).fill(255),
      t = new Float32Array(N * N),
      b = new Float32Array(N * N);
    for (let k = 0; k <= K; k++) {
      const L = k === K ? 255 : k;
      let any = 0;
      for (let i = 0; i < N * N; i++) {
        t[i] = lab[i] === L ? 1 : 0;
        any |= t[i];
      }
      if (!any) continue;
      blur(t, N, sigma, b);
      for (let i = 0; i < N * N; i++)
        if (b[i] > best[i]) {
          best[i] = b[i];
          out[i] = L;
        }
    }
    return out;
  }

  const DEFAULTS = { colours: 8, smooth: 0.0085, line: 1, round: 0.0036, speck: 0.0008, outline: 0.0105, pop: 0.8 };

  function candify(rgba, N, mask, opt = {}) {
    const o = { ...DEFAULTS, ...opt },
      n = N * N,
      L = new Float32Array(n),
      A = new Float32Array(n),
      B = new Float32Array(n),
      on = new Uint8Array(n);
    let count = 0;
    for (let y = 0, i = 0; y < N; y++)
      for (let x = 0; x < N; x++, i++) {
        const c = rgb2lab(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]);
        L[i] = c[0];
        A[i] = c[1];
        B[i] = c[2];
        const r = Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2) / (N / 2);
        on[i] = r < 1 && rgba[i * 4 + 3] > 127 && (!mask || mask[i] > 127) ? 1 : 0;
        count += on[i];
      }
    if (count < n * 0.004) return { N, K: 0, labels: new Uint8Array(n).fill(255), palette: [] };

    /* 1. light: stretch the tones of the subject, then lift local contrast so a dim face still has eyes */
    const h = new Uint32Array(1024);
    for (let i = 0; i < n; i++) if (on[i]) h[clamp((L[i] * 1023) | 0, 0, 1023)]++;
    const pct = (q) => {
      let s = 0,
        k = 0;
      while (k < 1023 && (s += h[k]) < q * count) k++;
      return k / 1023;
    };
    const lo = pct(0.015),
      hi = pct(0.985),
      mid = pct(0.5),
      span = Math.max(hi - lo, 0.16),
      gam = clamp(Math.log(0.56) / Math.log(clamp((mid - lo) / span, 0.12, 0.9)), 0.62, 1.25);
    const floor = 0.16 + 0.6 * clamp(lo - 0.22, 0, 0.3); // a bright flower keeps bright shadows
    for (let i = 0; i < n; i++) L[i] = floor + (0.93 - floor) * clamp((L[i] - lo) / span, 0, 1) ** gam;
    const wide = blur(L, N, N * 0.07);
    for (let i = 0; i < n; i++) L[i] = clamp(L[i] + (L[i] - wide[i]) * 0.45 * o.pop, 0.08, 0.99);
    const gain = 1 / Math.max(0.9, Math.min(1.3, span / 0.62));
    for (let i = 0; i < n; i++) {
      A[i] *= gain;
      B[i] *= gain;
    }

    /* 2. flatten */
    const r = Math.max(2, Math.round(N * o.smooth));
    let ch = [L, A, B];
    ch = kuwahara(ch, N, r);
    ch = kuwahara(ch, N, r);

    /* 3. a handful of colours. Chroma counts more than lightness, so a red scarf keeps a colour of its own */
    const S = [],
      cw = 1.9;
    for (let y = 1; y < N; y += 3)
      for (let x = 1; x < N; x += 3) {
        const i = y * N + x;
        if (!on[i]) continue;
        const c = 1 - 0.55 * Math.hypot(x / N - 0.5, y / N - 0.5) * 2;
        S.push([ch[0][i], ch[1][i] * cw, ch[2][i] * cw, c]);
      }
    let C = kmeans(S, Math.min(o.colours, S.length));
    C.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < C.length; i++)
      for (let j = C.length - 1; j > i; j--)
        if (Math.hypot(C[i][0] - C[j][0], C[i][1] - C[j][1], C[i][2] - C[j][2]) < 0.055) C.splice(j, 1);
    const K = C.length + 1,
      line = K - 1;
    let lab = new Uint8Array(n).fill(255);
    for (let i = 0; i < n; i++)
      if (on[i]) {
        let b = 0,
          bd = 1e9;
        for (let k = 0; k < C.length; k++) {
          const d = (ch[0][i] - C[k][0]) ** 2 + (ch[1][i] * cw - C[k][1]) ** 2 + (ch[2][i] * cw - C[k][2]) ** 2;
          if (d < bd) {
            bd = d;
            b = k;
          }
        }
        lab[i] = b;
      }
    dropSpecks(lab, N, K, n * o.speck);
    lab = roundOff(lab, N, K, N * o.round);

    /* 4. chocolate lines where the photo has a dark crease: eyes, mouth, whiskers (difference of gaussians) */
    if (o.line) {
      const ink = new Uint8Array(n).fill(255);
      for (const [s, need, dark] of [
        [N * 0.0062, 0.036, 0.66],
        [N * 0.0036, 0.042, 0.74],
      ]) {
        // broad creases, then fine ones such as lips and lids
        const g1 = blur(L, N, s),
          g2 = blur(L, N, s * 2.6);
        for (let i = 0; i < n; i++) if (on[i] && g2[i] - g1[i] > need / o.line && g1[i] < dark) ink[i] = 0;
      }
      dropSpecks0(ink, N, n * o.speck * 0.7);
      const soft = roundOff(ink, N, 1, N * 0.0026);
      for (let i = 0; i < n; i++) if (on[i] && soft[i] === 0) lab[i] = line;
    }
    /* 5. an outline round a cut-out subject keeps it apart from the cream */
    if (o.outline && mask) {
      const t = new Float32Array(n);
      for (let i = 0; i < n; i++) t[i] = lab[i] === 255 ? 0 : 1;
      const w = N * o.outline,
        d = blur(t, N, w);
      for (let y = 0, i = 0; y < N; y++)
        for (let x = 0; x < N; x++, i++) {
          const r = Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2) / (N / 2);
          if (r < 0.985 && d[i] > 0.2 && d[i] < 0.62) lab[i] = line;
        }
    }

    /* 6. sugar colours: brighter and purer than the photo, but the same hue */
    const palette = C.map((c) => {
      let l = c[0],
        a = c[1] / cw,
        b = c[2] / cw;
      const ch = Math.hypot(a, b),
        want = ch < 0.018 ? ch : Math.min(0.2, ch * 1.34 + 0.01);
      let k = want / (ch || 1);
      l = l < 0.3 ? l * 0.9 + 0.03 : l + (1 - l) * 0.06;
      for (let t = 0; t < 40 && !inGamut([l, a * k, b * k]); t++) {
        k *= 0.988;
        l += (0.72 - l) * 0.035;
      }
      return lab2rgb([l, a * k, b * k]);
    });
    palette.push([58, 24, 20]);
    return { N, K, labels: lab, palette };
  }
  function dropSpecks0(ink, N, area) {
    // remove line crumbs outright
    const seen = new Uint8Array(N * N),
      st = [];
    for (let i0 = 0; i0 < N * N; i0++) {
      if (ink[i0] || seen[i0]) continue;
      const cells = [i0];
      seen[i0] = 1;
      st.push(i0);
      while (st.length) {
        const i = st.pop(),
          x = i % N;
        for (const j of [x ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N])
          if (j >= 0 && j < N * N && !ink[j] && !seen[j]) {
            seen[j] = 1;
            cells.push(j);
            st.push(j);
          }
      }
      if (cells.length < area) for (const i of cells) ink[i] = 255;
    }
  }

  /* labels -> RGBA at any size, with smooth edges */
  function paint({ N, labels, palette, K }, M = 512) {
    const out = new Uint8ClampedArray(M * M * 4),
      S = 3;
    for (let y = 0; y < M; y++)
      for (let x = 0; x < M; x++) {
        let r = 0,
          g = 0,
          b = 0,
          a = 0;
        for (let q = 0; q < S * S; q++) {
          const u = clamp((((x + ((q % S) + 0.5) / S) / M) * N) | 0, 0, N - 1),
            v = clamp((((y + (((q / S) | 0) + 0.5) / S) / M) * N) | 0, 0, N - 1),
            l = labels[v * N + u];
          if (l !== 255) {
            const c = palette[l];
            r += c[0];
            g += c[1];
            b += c[2];
            a++;
          }
        }
        if (a) {
          const i = (y * M + x) * 4;
          out[i] = r / a;
          out[i + 1] = g / a;
          out[i + 2] = b / a;
          out[i + 3] = (a / (S * S)) * 255;
        }
      }
    return out;
  }
  return { candify, paint, rgb2lab, lab2rgb, blur, kuwahara, kmeans, roundOff, dropSpecks };
})();
if (typeof module !== 'undefined') module.exports = Candify;
