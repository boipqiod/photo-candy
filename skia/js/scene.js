/* Draws one moment of the show with React Native Skia, and nothing else: paths for the outlines, SkSL inside them
   (sksl.js), offscreen Skia surfaces for shadow, corner shade, nearness and the picture before the lens.
   Everything it needs comes in through draw(S); it remembers nothing but the pictures. */
import { TAU, R0, R1, L0, LAM, TH, TWIST, FLOOR, EDGE, TRAY, clamp, lerp, smooth, rng, V, qrot } from './shared.js';
import * as SK from './sksl.js';
import { startSkia, BlendMode, TileMode, FilterMode, MipmapMode, ColorType, AlphaType, VertexMode } from './skia.js';
import { createRope } from './rope.js';
const { RINGS, LDIR, LC, LX, LY, SHN, TOPW, TOPH } = SK,
  HT = 0.2; // HT: tan(half horizontal angle) in portrait

export async function createScene(cv) {
  const on = await startSkia(cv);
  if (!on) return null;
  const { Skia, gl, greatest } = on,
    rope = createRope();

  /* a shader and the names of what it wants. make(U,V): V's values go before U's */
  function effect(src) {
    const e = Skia.RuntimeEffect.Make(src),
      names = [],
      kids = [...src.matchAll(/uniform shader ([^;]+);/g)].flatMap((m) => m[1].split(',').map((s) => s.trim()));
    let size = 0;
    for (let i = 0; i < e.getUniformCount(); i++) {
      const u = e.getUniform(i),
        n = u.columns * u.rows;
      names.push([e.getUniformName(i), n]);
      size += n;
    }
    return (U, V = {}, K = kid) => {
      const a = [];
      for (const [k, n] of names) {
        const v = V[k] ?? U[k];
        if (v === undefined) throw new Error('no value for ' + k);
        if (n === 1) a.push(v);
        else for (let i = 0; i < n; i++) a.push(v[i]);
      }
      return e.makeShaderWithChildren(
        a,
        kids.map((k) => {
          const s = K[k] ?? kid[k];
          if (!s) throw new Error('no picture for ' + k);
          return s;
        }),
      );
    };
  }
  const P = {
    rope: effect(SK.fsCandy('rope')),
    piece: effect(SK.fsCandy('piece')),
    prop: effect(SK.fsCandy('prop')),
    table: effect(SK.fsTable(false)),
    rim: effect(SK.fsTable(true)),
    blade: effect(SK.FS_BLADE),
    grip: effect(SK.FS_GRIP),
    film: effect(SK.FS_FILM),
    crumb: effect(SK.FS_CRUMB),
    cut: effect(SK.FS_CUT),
    lens: effect(SK.FS_LENS),
    shade: effect(SK.FS_SHADE),
    sun: {
      rope: effect(SK.fsHeight('rope', 'sun')),
      piece: effect(SK.fsHeight('piece', 'sun')),
      pile: effect(SK.fsHeight('pile', 'sun')),
      blade: effect(SK.FS_BLADESUN),
    },
    top: {
      rope: effect(SK.fsHeight('rope', 'top')),
      piece: effect(SK.fsHeight('piece', 'top')),
      pile: effect(SK.fsHeight('pile', 'top')),
      table: effect(SK.FS_TABLETOP),
    },
    near: {
      rope: effect(SK.fsNear('rope')),
      piece: effect(SK.fsNear('piece')),
      pile: effect(SK.fsNear('pile')),
      table: effect(SK.FS_TABLENEAR),
      blade: effect(SK.fsKnifeNear(false)),
      grip: effect(SK.fsKnifeNear(true)),
    },
  };

  /* pictures the shaders look things up in */
  const kid = {},
    asShader = (im, rep) =>
      im.makeShaderOptions(
        rep ? TileMode.Repeat : TileMode.Clamp,
        rep ? TileMode.Repeat : TileMode.Clamp,
        FilterMode.Linear,
        MipmapMode.None,
      );
  const pixels = (w, h, type, bytes, row) =>
    Skia.Image.MakeRaster(
      { width: w, height: h, colorType: type, alphaType: AlphaType.Opaque },
      Skia.Data.fromBytes(bytes),
      row,
    );
  {
    const r = rng(5),
      n1 = new Uint8Array(256 * 256 * 4),
      n2 = new Uint8Array(256 * 256 * 4);
    for (let i = 0; i < n1.length; i++) {
      const v = r() * 256;
      if (i % 4 < 3) n1[i] = v;
      else {
        n2[i - 3] = n2[i - 2] = n2[i - 1] = v;
        n1[i] = n2[i] = 255;
      }
    }
    kid.uN = asShader(pixels(256, 256, ColorType.RGBA_8888, n1, 1024), true);
    kid.uNa = asShader(pixels(256, 256, ColorType.RGBA_8888, n2, 1024), true);
  }
  const off = (w, h) => Skia.Surface.MakeOffscreen(w, h),
    BLACK = Skia.Color('black'),
    CLEAR = Skia.Color('transparent'),
    rect = (x, y, w, h) => Skia.XYWHRect(x, y, w, h);
  const paint = Skia.Paint(),
    tris = Skia.Paint(),
    dab = Skia.Paint(),
    most = Skia.Paint(),
    white = Skia.Paint();
  most.setAntiAlias(false);
  most.setBlendMode(BlendMode.Plus);
  white.setAntiAlias(true);
  white.setBlendMode(BlendMode.Plus);
  white.setColor(Skia.Color('white'));
  paint.setAntiAlias(true);
  tris.setAntiAlias(false);
  const old = [],
    later = (...a) => {
      old.push(...a);
    },
    tidy = () => {
      paint.setShader(null);
      tris.setShader(null);
      most.setShader(null);
      for (const o of old) o.dispose();
      old.length = 0;
      kid.uSh = kid.uTop = kid.uDep = kid.uRope = kid.uMask = kid.uPile = kid.uN;
    }; // let go of this frame's shaders and pictures
  const fill = (c, sh, w, h) => {
    paint.setShader(sh);
    paint.setBlendMode(BlendMode.Src);
    c.drawRect(rect(0, 0, w, h), paint);
    paint.setBlendMode(BlendMode.SrcOver);
    later(sh);
  };
  /* Skia draws a bulging shape quickly, but one dent, even of a hundredth of a dot, sends the whole outline to the processor. So dents and straight corners go */
  const plump = (q) => {
    const o = [],
      turn = (a, b, c) => (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x),
      ok = (a, b, c) => turn(a, b, c) > 0.004 * (Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(c.x - b.x, c.y - b.y));
    for (const p of q) {
      while (o.length > 1 && !ok(o[o.length - 2], o[o.length - 1], p)) o.pop();
      o.push(p);
    }
    for (let go = true; go && o.length > 3;) {
      go = false;
      if (!ok(o[o.length - 2], o[o.length - 1], o[0])) {
        o.pop();
        go = true;
      } else if (!ok(o[o.length - 1], o[0], o[1])) {
        o.shift();
        go = true;
      }
    }
    return o;
  };
  const b = Skia.PathBuilder.Make(),
    path = (polys) => {
      for (const d of polys) {
        const q = plump(d);
        if (q.length < 3) continue;
        b.moveTo(q[0].x, q[0].y);
        for (let i = 1; i < q.length; i++) b.lineTo(q[i].x, q[i].y);
        b.close();
      }
      const p = b.detach();
      later(p);
      return p;
    };
  const put = (c, p, sh) => {
    paint.setShader(sh);
    c.drawPath(p, paint);
    later(sh);
  };
  /* into a map the nearer one wins, dot by dot (see greatest in skia.js) */
  const mark = (c, p, sh) => {
    most.setShader(sh);
    c.drawPath(p, most);
    later(sh);
  };
  const spread = (c, xy, at, sh, pen = tris) => {
    if (!xy.length) return;
    const v = Skia.MakeVertices(VertexMode.Triangles, xy, at, undefined, undefined);
    pen.setShader(sh);
    c.drawVertices(v, BlendMode.Dst, pen);
    later(v, sh);
  };
  const fans = (hulls) => {
    let n = 0;
    for (const h of hulls) n += h.length - 2;
    const a = new Float32Array(n * 6);
    let k = 0;
    for (const h of hulls)
      for (let i = 2; i < h.length; i++) {
        a[k++] = h[0].x;
        a[k++] = h[0].y;
        a[k++] = h[i - 1].x;
        a[k++] = h[i - 1].y;
        a[k++] = h[i].x;
        a[k++] = h[i].y;
      }
    return a;
  };
  /* One convex shape is quick to draw; a bent outline Skia would first paint with the processor. So the rope and the log get a simple shape
   a little too big around them, and the true outline comes from a cover picture: many simple shapes, plain white, laid over each other */
  const roomy = (pts) => {
    const h = hull(pts);
    let x = 0,
      y = 0;
    for (const p of h) {
      x += p.x / h.length;
      y += p.y / h.length;
    }
    return h.map((p) => {
      const a = p.x - x,
        b = p.y - y,
        k = 1.004 + 3 / (Math.hypot(a, b) || 1);
      return { x: x + a * k, y: y + b * k };
    });
  };
  const shot = (s) => {
      s.flush();
      const im = s.makeImageSnapshot();
      later(im);
      return im;
    },
    look = (s) => {
      const sh = asShader(shot(s));
      later(sh);
      return sh;
    };
  const once = (w, h, sh) => {
    const s = off(w, h);
    fill(s.getCanvas(), sh, w, h);
    s.flush();
    const im = s.makeImageSnapshot();
    s.dispose();
    return im;
  };
  const tableTop = once(TOPW, TOPH, P.top.table({})),
    sSun = off(SHN, SHN),
    sTop = off(TOPW, TOPH); // the table never moves, so from above it is drawn once

  /* The cross-section of a candy: worked out once per picture and rim colour, with ever smaller copies beside it for when it is far away */
  function bake(im, jacket, size) {
    const mine = { uDoodle: asShader(im) };
    let lv = once(size, size, P.cut({ uJacket: jacket, uSize: size }, {}, mine));
    const s = off(size * 1.5, size),
      c = s.getCanvas();
    c.clear(CLEAR);
    c.drawImage(lv, 0, 0);
    let y = 0;
    for (let i = 1, n = size; i < 6; i++) {
      const h = off(n / 2, n / 2),
        hc = h.getCanvas();
      hc.clear(CLEAR);
      hc.drawImageRectOptions(lv, rect(0, 0, n, n), rect(0, 0, n / 2, n / 2), FilterMode.Linear, MipmapMode.None);
      h.flush();
      lv.dispose();
      lv = h.makeImageSnapshot();
      h.dispose();
      n /= 2;
      c.drawImage(lv, size, y);
      y += n;
    }
    s.flush();
    const all = s.makeImageSnapshot(),
      sh = asShader(all);
    lv.dispose();
    s.dispose();
    mine.uDoodle.dispose();
    return {
      uCut: sh,
      uSize: size,
      drop() {
        sh.dispose();
        all.dispose();
      },
    };
  }
  function soften(im) {
    const s = off(256, 256),
      c = s.getCanvas(),
      t = off(128, 128),
      d = t.getCanvas();
    c.clear(CLEAR);
    c.drawImageRectOptions(im, rect(0, 0, 512, 512), rect(0, 0, 256, 256), FilterMode.Linear, MipmapMode.None);
    s.flush();
    const m = s.makeImageSnapshot();
    d.clear(CLEAR);
    d.drawImageRectOptions(m, rect(0, 0, 256, 256), rect(0, 0, 128, 128), FilterMode.Linear, MipmapMode.None);
    t.flush();
    const r = t.makeImageSnapshot(),
      sh = asShader(r);
    m.dispose();
    s.dispose();
    t.dispose();
    return {
      sh,
      drop() {
        sh.dispose();
        r.dispose();
      },
    };
  }
  function to512(im) {
    if (im.width() === 512 && im.height() === 512) return im;
    const s = off(512, 512),
      c = s.getCanvas();
    c.clear(CLEAR);
    c.drawImageRectCubic(im, rect(0, 0, im.width(), im.height()), rect(0, 0, 512, 512), 0, 0.5);
    s.flush();
    const r = s.makeImageSnapshot();
    s.dispose();
    im.dispose();
    return r;
  }
  function picture(src) {
    const im = to512(Skia.Image.MakeFromNativeBuffer(src)),
      soft = soften(im),
      cuts = new Map();
    return {
      cut(jacket, size) {
        const key = jacket.join() + size;
        let c = cuts.get(key);
        if (!c) {
          if (cuts.size > 1) {
            const [k, o] = cuts.entries().next().value;
            o.drop();
            cuts.delete(k);
          }
          cuts.set(key, (c = bake(im, jacket, size)));
          c.uSoftPic = soft.sh;
        }
        return c;
      },
      drop() {
        for (const c of cuts.values()) c.drop();
        soft.drop();
        im.dispose();
      },
    };
  }
  let main = null,
    fresh = 0,
    fine0 = 0;
  const extra = {}; // fresh: when the picture last changed
  function setPicture(src) {
    const p = picture(src);
    main?.drop();
    main = p;
    calm = 0;
    held = 0;
    fresh = frameNo;
  }
  /* loose candies: buttons and samples made of the same sugar. Each has its own coat and picture */
  function setExtra(name, src) {
    const p = picture(src);
    extra[name]?.drop();
    extra[name] = p;
  }

  /* outlines */
  const lump = (a, s) =>
      1 + 0.012 * Math.sin(2 * a + s * 9) + 0.008 * Math.sin(3 * a - s * 13) + 0.003 * Math.sin(7 * a + s * 17),
    RIM = [
      [0.972, 0.004],
      [1, 0.034],
    ];
  const wheel = {},
    spokes = (n) =>
      wheel[n] ||
      (wheel[n] = Array.from({ length: n }, (_, i) => [
        Math.cos((i / n) * TAU),
        Math.sin((i / n) * TAU),
        (i / n) * TAU,
      ])),
    lumps = new Map();
  const radii = (s, n) => {
    const k = s + ' ' + n;
    let r = lumps.get(k);
    if (!r) {
      if (lumps.size > 600) lumps.clear();
      lumps.set(k, (r = spokes(n).map((q) => lump(q[2], s))));
    }
    return r;
  };
  /* A view as numbers: where p lands is (a.p)/(c.p), (b.p)/(c.p). For the eye, the lamp and straight down alike */
  const land = (M, x, y, z) => {
    const w = M[8] * x + M[9] * y + M[10] * z + M[11];
    return { x: (M[0] * x + M[1] * y + M[2] * z + M[3]) / w, y: (M[4] * x + M[5] * y + M[6] * z + M[7]) / w };
  };
  const eye = (e, x, y, z, tx, ty, sx, sy, w, h) => {
    const M = [
      ...x.map((v, i) => (v * 0.5 * w) / tx - z[i] * (sx * 0.5 + 0.5) * w),
      0,
      ...y.map((v, i) => (-v * 0.5 * h) / ty - z[i] * (0.5 - sy * 0.5) * h),
      0,
      ...z.map((v) => -v),
      0,
    ];
    for (const i of [3, 7, 11]) M[i] = -(M[i - 3] * e[0] + M[i - 2] * e[1] + M[i - 1] * e[2]);
    return M;
  };
  /* one ring of a candy as it lands: n corners, and how they lie round the middle. c middle, X,Y its plane, r radius, s share */
  function ring(M, c, X, Y, r, s, n, keep) {
    const w = spokes(n),
      l = keep ? radii(s, n) : w.map((q) => lump(q[2], s)),
      o = new Float64Array(n * 2 + 4);
    for (let i = 0; i < n; i++) {
      const a = w[i][0] * r * l[i],
        b = w[i][1] * r * l[i],
        x = c[0] + X[0] * a + Y[0] * b,
        y = c[1] + X[1] * a + Y[1] * b,
        z = c[2] + X[2] * a + Y[2] * b,
        q = M[8] * x + M[9] * y + M[10] * z + M[11];
      o[i * 2] = (M[0] * x + M[1] * y + M[2] * z + M[3]) / q;
      o[i * 2 + 1] = (M[4] * x + M[5] * y + M[6] * z + M[7]) / q;
    }
    const h = n,
      q = n / 2;
    o[n * 2] = o[0] - o[h];
    o[n * 2 + 1] = o[1] - o[h + 1];
    o[n * 2 + 2] = o[q] - o[q + h];
    o[n * 2 + 3] = o[q + 1] - o[q + h + 1];
    return o;
  }
  /* The outline round a few rings. Going round the compass, each direction is asked which corner lies furthest that way: the corners come out in order, with nothing to sort */
  function round(rings, n) {
    const w = spokes(n),
      out = [];
    let lx = NaN,
      ly = NaN;
    for (let k = 0; k < n; k++) {
      const u = w[k][0],
        v = w[k][1];
      let best = -1e9,
        bx = 0,
        by = 0;
      for (const o of rings) {
        const m =
          Math.round((Math.atan2(o[n * 2 + 2] * u + o[n * 2 + 3] * v, o[n * 2] * u + o[n * 2 + 1] * v) / TAU) * n) + n;
        for (let d = -1; d < 2; d++) {
          const i = ((m + d) % n) * 2,
            h = o[i] * u + o[i + 1] * v;
          if (h > best) {
            best = h;
            bx = o[i];
            by = o[i + 1];
          }
        }
      }
      if (bx !== lx || by !== ly) out.push({ x: (lx = bx), y: (ly = by) });
    }
    const a = out[0],
      z = out[out.length - 1];
    if (out.length > 1 && a.x === z.x && a.y === z.y) out.pop();
    return out;
  }
  /* The same, exact: every corner counts. A round face seen nearly edge-on bends almost wholly between two directions of the compass, and would come out sliced flat */
  const exact = (rings, n) => {
    const p = [];
    for (const o of rings) for (let i = 0; i < n; i++) p.push({ x: o[i * 2], y: o[i * 2 + 1] });
    return hull(p);
  };
  /* the outline of a piece: q turn, p middle, r radius, h half length. Its rims are a little rounded */
  function around(M, p, q, r, h, s, n, how = exact) {
    const X = qrot(q, [1, 0, 0]),
      Y = qrot(q, [0, 1, 0]),
      Z = qrot(q, [0, 0, 1]),
      o = [],
      k0 = r / R1;
    for (const [k, dz] of RIM)
      for (const e of [h - dz * k0, dz * k0 - h])
        o.push(ring(M, [p[0] + Z[0] * e, p[1] + Z[1] * e, p[2] + Z[2] * e], X, Y, r * k, s, n, true));
    return how(o, n);
  }
  const hull = (pts) => {
    pts.sort((a, b) => a.x - b.x || a.y - b.y);
    const half = (from, to, d) => {
      const o = [];
      for (let i = from; i !== to; i += d) {
        const p = pts[i];
        while (o.length > 1) {
          const a = o[o.length - 2],
            b = o[o.length - 1];
          if ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) <= 0) o.pop();
          else break;
        }
        o.push(p);
      }
      o.pop();
      return o;
    };
    return half(0, pts.length, 1).concat(half(pts.length - 1, -1, -1));
  };

  /* Which of two pieces is in front? Along a line that meets both, the one it meets first */
  const enter = (s, o, d) => {
    const i = [-s.q[0], -s.q[1], -s.q[2], s.q[3]],
      a = qrot(i, V.sub(o, s.p)),
      b = qrot(i, d),
      h = s.len / 2,
      A = b[0] * b[0] + b[1] * b[1] || 1e-9,
      B = a[0] * b[0] + a[1] * b[1],
      C = a[0] * a[0] + a[1] * a[1] - R1 * R1;
    return Math.max(
      (-B - Math.sqrt(Math.max(B * B - A * C, 0))) / A,
      (-Math.sign(b[2] || 1) * h - a[2]) / (b[2] || 1e-9),
    );
  };
  const clip = (a, b) => {
    let o = a;
    for (let i = 0; i < b.length && o.length; i++) {
      const p = b[i],
        q = b[(i + 1) % b.length],
        sd = (x) => (q.x - p.x) * (x.y - p.y) - (q.y - p.y) * (x.x - p.x),
        r = [];
      for (let j = 0; j < o.length; j++) {
        const u = o[j],
          v = o[(j + 1) % o.length],
          su = sd(u),
          sv = sd(v);
        if (su >= 0) r.push(u);
        if (su >= 0 !== sv >= 0) {
          const k = su / (su - sv);
          r.push({ x: u.x + (v.x - u.x) * k, y: u.y + (v.y - u.y) * k });
        }
      }
      o = r;
    }
    return o;
  };
  const few = (h) => (h.length <= 14 ? h : h.filter((_, i) => i % Math.ceil(h.length / 14) === 0));
  /* far ones first. Three can lie in a ring, each over the next: then no order is right, and the nearness picture settles it dot by dot */
  function order(list, lookAt) {
    const n = list.length,
      over = list.map(() => []),
      rough = list.map((x) => few(x.hull)),
      box = list.map((x) => {
        let a = 1e9,
          b = 1e9,
          c = -1e9,
          d = -1e9;
        for (const p of x.hull) {
          a = Math.min(a, p.x);
          b = Math.min(b, p.y);
          c = Math.max(c, p.x);
          d = Math.max(d, p.y);
        }
        return [a, b, c, d];
      });
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const a = box[i],
          b = box[j];
        if (a[0] > b[2] || b[0] > a[2] || a[1] > b[3] || b[1] > a[3]) continue;
        const c = clip(rough[i], rough[j]);
        if (c.length < 3) continue;
        let mx = 0,
          my = 0,
          gap = 0;
        for (const p of c) {
          mx += p.x / c.length;
          my += p.y / c.length;
        }
        for (let q = -1; q < c.length; q += Math.max(1, c.length >> 1)) {
          const [o, d] = lookAt(q < 0 ? mx : mx + (c[q].x - mx) * 0.6, q < 0 ? my : my + (c[q].y - my) * 0.6),
            g = enter(list[i].s, o, d) - enter(list[j].s, o, d);
          if (Math.abs(g) > Math.abs(gap)) gap = g;
        }
        if (gap < 0) over[i].push(j);
        else over[j].push(i);
      }
    const far = list.map((_, i) => i).sort((a, b) => list[b].d - list[a].d),
      done = new Set(),
      out = [];
    while (out.length < n) {
      let k = far.find((i) => !done.has(i) && over[i].every((j) => done.has(j)));
      if (k === undefined) k = far.find((i) => !done.has(i));
      done.add(k);
      out.push(list[k]);
    }
    return out;
  }

  /* the rope for the shaders: 256 even steps along z. 16-bit floats, three to a dot */
  const NZ = 256,
    half1 = new Float32Array(1),
    bits = new Int32Array(half1.buffer),
    f16 = (x) => {
      half1[0] = x;
      const b = bits[0],
        s = (b >> 16) & 0x8000,
        e = ((b >> 23) & 255) - 112,
        m = b & 0x7fffff;
      return e <= 0 ? s : e >= 31 ? s | 0x7bff : s | (e << 10) | (m >> 13);
    },
    ropeBuf = new Uint16Array(NZ * 4 * 4);
  function ropePicture() {
    const D = rope.data,
      zf = D[2],
      zb = D[(RINGS - 1) * 4 + 2],
      arc = [];
    for (let i = 0; i < RINGS; i++) arc.push(Math.hypot(D[i * 4] - D[0], D[i * 4 + 1] - D[1], D[i * 4 + 2] - D[2]));
    let j = 0;
    const set = (row, i, a, b, c) => {
      const o = (row * NZ + i) * 4;
      ropeBuf[o] = f16(a);
      ropeBuf[o + 1] = f16(b);
      ropeBuf[o + 2] = f16(c);
      ropeBuf[o + 3] = 0x3c00;
    };
    for (let i = 0; i < NZ; i++) {
      const z = zf + ((zb - zf) * i) / (NZ - 1);
      while (j < RINGS - 2 && D[(j + 1) * 4 + 2] > z) j++;
      const a = j * 4,
        b = a + 4,
        e = (RINGS + j) * 4,
        g = e + 4,
        k = clamp((D[a + 2] - z) / (D[a + 2] - D[b + 2] || 1e-9)),
        m = (p, q) => D[p] + (D[q] - D[p]) * k,
        T = V.norm([D[a] - D[b], D[a + 1] - D[b + 1], D[a + 2] - D[b + 2]]);
      set(0, i, m(a, b), m(a + 1, b + 1), m(a + 3, b + 3));
      set(1, i, m(e, g), m(e + 1, g + 1), m(e + 2, g + 2));
      set(2, i, m(e + 3, g + 3), arc[j] + (arc[j + 1] - arc[j]) * k, 0);
      set(3, i, T[0], T[1], m(e + 1, g + 1));
    }
    const im = pixels(NZ, 4, ColorType.RGBA_F16, new Uint8Array(ropeBuf.buffer), NZ * 8),
      sh = asShader(im);
    later(im, sh);
    kid.uRope = sh;
    return [zf, zb, NZ];
  }
  const NP = 96,
    pileBuf = new Uint16Array(NP * 4 * 4);
  function pilePicture(list) {
    list.forEach((q, i) => {
      const { uPos: p, uQ: t, uM: m } = q.own,
        set = (row, a, b, c) => {
          const o = (row * NP + i) * 4;
          pileBuf[o] = f16(a);
          pileBuf[o + 1] = f16(b);
          pileBuf[o + 2] = f16(c);
          pileBuf[o + 3] = 0x3c00;
        },
        hi = p.map((x) => Math.round(x * 16) / 16);
      set(0, ...hi);
      set(1, p[0] - hi[0], p[1] - hi[1], p[2] - hi[2]);
      set(2, t[0], t[1], t[2]);
      set(3, t[3], m[0], m[2]);
    });
    const im = pixels(NP, 4, ColorType.RGBA_F16, new Uint8Array(pileBuf.buffer), NP * 8),
      sh = asShader(im);
    later(im, sh);
    kid.uPile = sh;
  }
  /* seen from the lamp or from above there is no perspective, so a snug box round each piece will do. to2: place, a: how a step along each axis lands on the map */
  function boxes(list, to2, dot) {
    const xy = new Float32Array(list.length * 12),
      at = new Float32Array(list.length * 12);
    let n = 0;
    list.forEach((q, i) => {
      const p = q.s.p,
        z = qrot(q.s.q, [0, 0, 1]),
        c = to2(p),
        t = to2([p[0] + z[0], p[1] + z[1], p[2] + z[2]]);
      let a = (t.x - c.x) / dot,
        b = (t.y - c.y) / dot;
      const l = Math.hypot(a, b);
      if (l > 1e-4) {
        a /= l;
        b /= l;
      } else {
        a = 1;
        b = 0;
      }
      const h = dot * (q.own.uM[0] * l + R1 * 1.02 * Math.sqrt(Math.max(0, 1 - l * l))) + 1.5,
        w = dot * R1 * 1.025 + 1.5;
      for (const [u, v] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const X = c.x + a * h * u - b * w * v,
          Y = c.y + b * h * u + a * w * v;
        xy[n] = X;
        at[n++] = X + i * 8192;
        xy[n] = Y;
        at[n++] = Y;
      }
    });
    return [xy, at];
  }
  /* the rope as a chain of simple shapes, each from one ring to the next. Where it bends or swells the rings stand closer. fine: how far (in the scene) a straight piece may stray */
  function chain(M, n, fine) {
    const D = rope.data,
      out = [];
    let last = null,
      i = 0;
    const at = (i, k = 1, dz = 0) => {
      const o = i * 4,
        a = Math.max(i - 1, 0) * 4,
        b = Math.min(i + 1, RINGS - 1) * 4,
        Z = V.norm([D[a] - D[b], D[a + 1] - D[b + 1], D[a + 2] - D[b + 2]]),
        X = V.norm(V.cross([0, 1, 0], Z));
      return ring(
        M,
        [D[o] - Z[0] * dz, D[o + 1] - Z[1] * dz, D[o + 2] - Z[2] * dz],
        X,
        V.cross(Z, X),
        D[o + 3] * k,
        D[(RINGS + i) * 4 + 1],
        n,
      );
    };
    const stray = (i, j) => {
        const m = (i + j) >> 1,
          k = (m - i) / (j - i);
        let e = 0;
        for (let c = 0; c < 4; c++)
          e = Math.max(e, Math.abs(D[m * 4 + c] - D[i * 4 + c] - (D[j * 4 + c] - D[i * 4 + c]) * k));
        return e;
      },
      r = D[3];
    out.push(exact([at(0, 0.966, 0.008 * r), at(0, 0.989, 0.03 * r), (last = at(0, 1, 0.066 * r))], n));
    while (i < RINGS - 1) {
      let j = Math.min(i + 24, RINGS - 1);
      while (j > i + 1 && stray(i, j) > fine) j = i + ((j - i) >> 1);
      const next = at(j);
      out.push((j === RINGS - 1 || !i ? exact : round)([last, next], n));
      last = next;
      i = j;
    }
    return out;
  }

  /* the wrapper's corners, bent in JS (the same formula as in FS_FILM). They only change while it is twisted or thrown off */
  const FA = 132,
    FB = 84,
    filmAt = new Float32Array((FA + 1) * (FB + 1) * 2),
    filmP = new Float32Array((FA + 1) * (FB + 1) * 3),
    filmXY = new Float32Array(filmAt.length),
    filmF = new Uint16Array(FA * FB * 6),
    filmB = new Uint16Array(FA * FB * 6);
  let filmOf = '';
  for (let j = 0, k = 0; j <= FB; j++)
    for (let i = 0; i <= FA; i++) {
      filmAt[k++] = i / FA;
      filmAt[k++] = (j / FB) * 2 - 1;
    }
  /* what never changes for a corner of the film is worked out once */
  const filmK = [];
  for (let k = 0; k < filmAt.length; k += 2) {
    const { sin, PI } = Math,
      fy = filmAt[k + 1],
      e = Math.sign(fy),
      t = Math.abs(fy) * 2.34,
      a = filmAt[k] * TAU - PI,
      k1 = smooth(0.87, 1.56, t),
      k2 = smooth(1.62, 2.34, t),
      ple = (sin(a * 8 + e * 1.3) + 0.62 * sin(a * 13 + 2 * e) + 0.45 * sin(a * 21 + 4)) * 0.42;
    filmK.push(
      a,
      e,
      t,
      k1,
      k2,
      ple,
      1 + 0.1 * sin(a * 5 + e),
      0.01 * sin(a * 3 + fy * 5) * (1 - k1),
      0.05 * sin(a * 4 + fy * 3) * k1,
      (ple * 0.1 + 0.03 * sin(a * 17)) * k2,
      1 - smooth(1.05, 1.8, t),
      fy * 4,
    );
  }
  const filmC = new Float64Array(filmK);
  function bendFilm([o, q, tw, now], M) {
    const key = [o, q, tw, q ? now : 0].join();
    if (key === filmOf) return;
    filmOf = key;
    const { sin, cos, PI } = Math,
      C = filmC,
      open = smooth(0.25, 1, o),
      shut = 1 - open,
      op = 1 - smooth(0, 0.75, q) * 0.88,
      so = 0.1 * sin(o * PI),
      lag = 0.16 * q;
    for (let c = 0, n = 0; c < C.length; c += 12, n += 3) {
      const e = C[c + 1],
        k1 = C[c + 3],
        k2 = C[c + 4],
        ple = C[c + 5],
        nk = k1 * shut;
      let a = C[c];
      let r = lerp(1.065, 0.13, nk) + 0.7 * k2 * k2 * shut * C[c + 6] + 0.1 * k2 * open;
      r *= 1 + ple * (nk * lerp(0.34, 0.3, k2) + 0.01);
      r += C[c + 7] + open * C[c + 8];
      let z = e * (C[c + 2] - 0.42 * nk - C[c + 9] * shut + so * k1);
      a += tw * C[c + 10];
      let x, y;
      if (q <= 0.0001) {
        x = sin(a) * r;
        y = cos(a) * r;
      } else {
        x = (sin(a * op) * r) / op;
        y = 1.065 + ((cos(a * op) - 1) * r) / op + q * q * 4.6 + lag * sin(a * 3 + now * 9 + C[c + 11]);
      }
      x *= lerp(1, 0.42, k2 * shut);
      x -= q * q * 1.2;
      z *= 1 + 0.12 * q;
      filmP[n] = M[0] + x;
      filmP[n + 1] = M[1] + Math.max(y, -0.985);
      filmP[n + 2] = M[2] + z;
    }
  }

  /* sizes. The canvas keeps its size; "part" says how fine the scene is drawn before it is stretched over it, so quality can change from one frame to the next */
  let W = 0,
    H = 0,
    Aw = 0,
    Ah = 0,
    cssW = 1,
    cssH = 1,
    view = null,
    frameNo = 0,
    screen = null,
    sMain,
    sNear,
    sRest,
    sKeep,
    sOut,
    sMask;
  const fences = [];
  function resize(w, h, scale, part = 1) {
    cssW = w;
    cssH = h;
    const w0 = Math.max(1, Math.round(w * scale)),
      h0 = Math.max(1, Math.round(h * scale)),
      iw = Math.max(1, Math.min(w0, Math.round(w0 * part))),
      ih = Math.max(1, Math.min(h0, Math.round(h0 * part)));
    if (iw !== W || ih !== H) {
      held = 0;
      W = iw;
      H = ih;
    }
    if (w0 === Aw && h0 === Ah) return;
    held = 0;
    Aw = 0;
    screen = on.screen(w0, h0);
    for (const s of [sMain, sNear, sRest, sKeep, sOut, sMask]) s?.dispose();
    [sMain, sNear, sRest, sKeep, sOut, sMask] = Array.from({ length: 6 }, () => off(w0, h0));
    Aw = w0;
    Ah = h0;
  }

  /* When nothing but the buttons moves, the scene behind them is kept. REST frames of it, each with its own sampling noise,
   are averaged first, so a resting candy also looks cleaner than a single frame would. */
  const REST = 6,
    DONE = 99;
  let calm = 0,
    quiet = 0,
    held = 0,
    keepIm = null,
    moment = new Float32Array(0),
    next = new Float32Array(600);
  function resting(S) {
    let n = 0;
    const add = (a) => {
        for (const x of a) next[n++] = x;
      },
      c = S.cam,
      R = S.rope,
      late = S.crumbs.length ? Math.max(0, 3 - (S.now - S.crumbs[S.crumbs.length - 1].t)) : 0;
    add([
      W,
      H,
      cssW,
      cssH,
      ...c.e,
      ...c.t,
      ...c.u,
      c.aper || 0,
      c.lens || 1,
      ...(c.shift || [0, 0]),
      R.pull,
      R.used,
      R.feed,
      R.air,
      R.wob,
      R.jolt,
      R.spin || 0,
      Math.min(S.blade, 3.6),
      ...S.jacket,
      S.warp,
      late,
      S.crumbs.length,
      S.slices.length,
      ...(S.wrap ? [S.wrap.o, S.wrap.q, S.wrap.turn, S.wrap.q ? S.now : 0] : [9]),
    ]);
    for (const s of S.slices) {
      add(s.p);
      add(s.q);
      next[n++] = s.len;
    }
    const alike = (from) => {
        if (n !== moment.length) return false;
        for (let i = from; i < n; i++) if (!(Math.abs(next[i] - moment[i]) < 4e-4)) return false;
        return true;
      },
      same = alike(0);
    quiet = same || alike(2) ? quiet + 1 : 0; // the first two say how fine it is drawn
    if (same) calm++;
    else {
      calm = 0;
      held = 0;
      moment = next.slice(0, n);
    }
  }

  const toneOf = (c) =>
      c.map((x) => {
        x *= 0.92;
        x = (x * (1 + x * 0.1)) / (1 + x * 0.62 + x * x * 0.03);
        return Math.pow(clamp(x * 1.14), 1 / 2.2);
      }),
    OCT = [
      [1, 0, 0],
      [0, 0.55, 0],
      [0, 0, 0.8],
      [-1, 0, 0],
      [0, -0.55, 0],
      [0, 0, -0.8],
    ],
    FACES = [
      [0, 1, 2],
      [1, 3, 2],
      [3, 4, 2],
      [4, 0, 2],
      [1, 0, 5],
      [3, 1, 5],
      [4, 3, 5],
      [0, 4, 5],
    ];
  /* crumbs fly on a curve and stay where they land. Little triangles, sorted by colour, those on the ground apart from those in the air */
  function crumbs(S, to, e, uNear) {
    const heap = {},
      G = 11;
    for (const c of S.crumbs) {
      const d = S.now - c.t;
      if (d <= 0) continue;
      const fl = FLOOR + c.s * 0.4,
        hit = (c.v[1] + Math.sqrt(c.v[1] * c.v[1] + 2 * G * (c.p[1] - fl))) / G;
      let td = d,
        y = c.p[1] + c.v[1] * d - (G * d * d) / 2;
      if (d > hit) {
        td = hit + 0.1 * (1 - Math.exp(-(d - hit) * 9));
        y = fl;
      }
      const at = [c.p[0] + c.v[0] * td, y, Math.max(c.p[2] + c.v[2] * td, EDGE + 0.03)],
        a = c.a + c.w * td,
        b = c.b + c.w * 0.7 * td,
        ca = Math.cos(a),
        sa = Math.sin(a),
        cb = Math.cos(b),
        sb = Math.sin(b);
      const P3 = OCT.map((p) => {
          const x = ca * p[0] + sa * p[1],
            y1 = -sa * p[0] + ca * p[1],
            y2 = cb * y1 + sb * p[2],
            z = -sb * y1 + cb * p[2];
          return [x * c.s, y2 * c.s, z * c.s];
        }),
        P2 = P3.map((p) => to([at[0] + p[0], at[1] + p[1], at[2] + p[2]])),
        near = Math.min(65535, Math.round((65535 * uNear) / Math.hypot(at[0] - e[0], at[1] - e[1], at[2] - e[2]))),
        kx = (near >> 8) * 8192,
        ky = (near & 255) * 8192;
      for (const [i, j, k] of FACES) {
        const A = P2[i],
          B = P2[j],
          C = P2[k];
        if ((B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) >= 0) continue;
        const N = V.norm(V.cross(V.sub(P3[j], P3[i]), V.sub(P3[k], P3[i]))),
          l = Math.round(clamp(Math.abs(V.dot(N, LDIR))) * 3);
        const o = (heap[(d > hit ? 0 : 8) + (c.c ? 4 : 0) + l] ||= { xy: [], at: [] });
        o.xy.push(A.x, A.y, B.x, B.y, C.x, C.y);
        o.at.push(A.x + kx, A.y + ky, B.x + kx, B.y + ky, C.x + kx, C.y + ky);
      }
    }
    return heap;
  }
  function sprinkle(g, heap, air, jacket, U) {
    for (const k in heap) {
      if (+k >= 8 !== air) continue;
      const red = k & 4,
        l = (k & 3) / 3,
        base = red ? jacket : [0.96, 0.9, 0.82],
        sun = 0.35 + 0.4 * l,
        c = toneOf([0, 1, 2].map((i) => base[i] * ([1.4, 1.316, 1.19][i] * sun + [0.8, 0.89, 0.95][i] * 0.45) + 0.02));
      spread(g, new Float32Array(heap[k].xy), new Float32Array(heap[k].at), P.crumb(U, { uC: c }));
    }
  }

  let hadProps = false;
  /* S: { rope:{pull,used,feed,air,wob,jolt,gone}, slices:[{p,q,len,s}], crumbs:[..], now, blade, cam:{e,t,u,aper,shift}, warp, jacket, still } */
  function draw(S) {
    frameNo++;
    const size = S.still || frameNo - fresh > 12 ? 2048 : 1024;
    if (size !== fine0) {
      fine0 = size;
      calm = held = 0;
    } // while a picture is still being drawn, dragged or blended it is laid out at half the size
    if (!S.still) resting(S);
    const keep = !S.still && calm > 1;
    if (keep && held === DONE && !S.props?.length && !hadProps) return;
    hadProps = !!S.props?.length;
    const c = S.cam,
      as = W / H,
      ty = (as < 0.72 ? HT / as : HT / 0.72) * (c.lens || 1),
      shift = c.shift || [0, 0],
      z = V.norm(V.sub(c.e, c.t)),
      x = V.norm(V.cross(c.u, z)),
      y = V.cross(z, x),
      win = (q) => V.norm(V.add(V.add(V.mul(x, q), V.mul(y, 0.5)), V.mul(z, 0.8)));
    view = { e: c.e, x, y, z, ty, as, shift };
    const taps = S.taps || [9, 12, 9],
      far = Math.hypot(...V.sub(c.t, c.e)),
      lens = (c.aper || 0) > 0.01,
      blur = [lens ? Math.max(Math.min(W, H * 0.72), H * 0.46) * 0.024 : 0, S.taps ? 11 : 20];
    const U = {
      uRes: [W, H],
      uPr: [ty * as, ty, ...shift],
      uCam: c.e,
      uX: x,
      uY: y,
      uZ: z,
      uK: win(-0.42),
      uK2: win(-0.31),
      uFr: S.still ? 0 : frameNo % 64,
      uTaps: taps,
      uSoft: lerp(0.011, 0.0045, smooth(0, 1, S.rope.pull)),
      uJacket: S.jacket,
      uWarp: S.warp,
      uDull: 0,
    };
    if (!(keep && held === DONE)) {
      scenery(S, U);
      const T = look(sMain),
        foc = { uFoc: [far, c.aper || 0, U.uNear], uBlur: blur };
      if (!keep) finish(P.lens(foc, U, { uT: T, uDep: kid.uDep }));
      else {
        const g = sRest.getCanvas();
        held++;
        const im = shot(sMain);
        dab.setAlphaf(1 / held);
        if (held === 1) g.clear(BLACK);
        g.drawImage(im, 0, 0, dab);
        dab.setAlphaf(1);
        const R = look(sRest);
        if (held >= REST) {
          const k = sKeep.getCanvas();
          k.clear(BLACK);
          fill(k, P.lens(foc, U, { uT: R, uDep: kid.uDep }), W, H);
          held = DONE;
        } else finish(P.lens(foc, U, { uT: R, uDep: kid.uDep }));
      }
    }
    if (keep && held === DONE) {
      const g = screen.getCanvas(),
        im = shot(sKeep);
      if (W === Aw && H === Ah) g.drawImage(im, 0, 0);
      else g.drawImageRectCubic(im, rect(0, 0, W, H), rect(0, 0, Aw, Ah), 0, 0.5);
    } // at rest the finished picture is only copied
    if (S.props?.length) buttons(S, U);
    screen.flush();
    tidy();
    if (!S.still) {
      fences.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0));
      gl.flush();
    }
  }
  /* the edges of the tray as the eye sees them: both sides of the round lip, and where the wall meets the table. A ribbon of triangles along each */
  const LOOP = [];
  {
    const { cx, cz, hx, hz, rc } = TRAY;
    for (let c = 0; c < 4; c++)
      for (let i = 0; i <= 12; i++) {
        const a = ((c + i / 12) * TAU) / 4,
          sx = c === 0 || c === 3 ? 1 : -1,
          sz = c < 2 ? 1 : -1;
        LOOP.push([cx + sx * (hx - rc), cz + sz * (hz - rc), Math.cos(a), Math.sin(a)]);
      }
  }
  function rims(e, to) {
    const at = (q, o, y) => [q[0] + q[2] * (TRAY.rc + o), y, q[1] + q[3] * (TRAY.rc + o)],
      y = FLOOR + TRAY.lip - 0.045,
      one = [],
      two = [],
      foot = [];
    for (const q of LOOP) {
      const m = at(q, 0.062, y),
        v = V.norm(V.sub(m, e)),
        s = V.mul(V.norm(V.cross([-q[3], 0, q[2]], v)), 0.045);
      one.push(to(V.add(m, s)));
      two.push(to(V.sub(m, s)));
      foot.push(to(at(q, 0.06, FLOOR - 0.06)));
    }
    const v = [];
    for (const l of [one, two, foot])
      l.forEach((p, i) => {
        const q = l[(i + 1) % l.length],
          a = q.x - p.x,
          b = q.y - p.y,
          n = Math.hypot(a, b);
        if (n < 0.01) return;
        const X = (a / n) * 1.8,
          Y = (b / n) * 1.8,
          A = [p.x - X - Y, p.y - Y + X],
          B = [p.x - X + Y, p.y - Y - X],
          C = [q.x + X - Y, q.y + Y + X],
          D = [q.x + X + Y, q.y + Y - X];
        v.push(...A, ...B, ...C, ...C, ...B, ...D);
      });
    return new Float32Array(v);
  }
  /* onto the page, stretched if it was drawn smaller */
  function finish(sh) {
    const g = screen.getCanvas();
    if (W === Aw && H === Ah) return fill(g, sh, W, H);
    const o = sOut.getCanvas();
    o.clear(BLACK);
    fill(o, sh, W, H);
    g.drawImageRectCubic(shot(sOut), rect(0, 0, W, H), rect(0, 0, Aw, Ah), 0, 0.5);
  }

  let maps = null;
  const SUN = [
      ...LX.map((v) => (v * SHN) / 10.4),
      (0.5 - V.dot(LX, LC) / 10.4) * SHN,
      ...LY.map((v) => (-v * SHN) / 10.4),
      (0.5 + V.dot(LY, LC) / 10.4) * SHN,
      0,
      0,
      0,
      1,
    ],
    TOP = [TOPW / 6.4, 0, 0, TOPW / 2, 0, 0, TOPH / 12.8, (0.125 + 0.5) * TOPH, 0, 0, 0, 1];
  function scenery(S, U) {
    const { uCam: e, uX: x, uY: y, uZ: z } = U,
      [tx, ty, sx, sy] = U.uPr,
      D = rope.data,
      R = S.rope,
      gone = R.gone,
      knife = S.blade < 3.55,
      by = S.blade;
    rope.shape(R);
    const CAM = eye(e, x, y, z, tx, ty, sx, sy, W, H);
    const toCam = (p) => land(CAM, p[0], p[1], p[2]);
    const toSun = (p) => land(SUN, p[0], p[1], p[2]),
      toTop = (p) => land(TOP, p[0], p[1], p[2]);
    const eyeLine = (px, py) => [
      e,
      V.norm(
        V.add(V.add(V.mul(x, ((px / W) * 2 - 1 - sx) * tx), V.mul(y, (1 - (py / H) * 2 - sy) * ty)), V.mul(z, -1)),
      ),
    ];
    const log = !gone && R.pull === 0 && !R.air && !R.used && Math.abs(R.wob) + Math.abs(R.jolt) < 1e-4; // still the plain log: a piece like the others, only bigger
    if (!gone && !log) U.uEnds = ropePicture();
    U.uUp = by;
    Object.assign(kid, main.cut(S.jacket, fine0));
    U.uSize = kid.uSize;
    U.uNear = clamp(
      Math.min(
        4,
        ...S.slices.map((s) => Math.hypot(...V.sub(s.p, e)) - s.len / 2 - 0.5),
        gone ? 4 : Math.hypot(e[0], e[1] - D[1], e[2] - D[2]) - D[3] - 0.3,
      ),
      0.3,
      4,
    );
    const list = S.slices.map((s) => {
      const h = s.len / 2 - 0.004,
        d = Math.hypot(...V.sub(s.p, e)),
        rad = ((R1 / d / ty) * H) / 2,
        n = Math.min(24, Math.max(4, Math.ceil(Math.sqrt(rad)))) * 4;
      return {
        s,
        d,
        hull: around(CAM, s.p, s.q, R1, h, s.s, n),
        own: { uPos: s.p, uQ: s.q, uM: [h, -TWIST * s.s, s.s, TWIST / (LAM * L0)], uR: R1, uAlong: 0, uDull: 0.86 },
      };
    });
    for (let i = list.length; i--;) if (!(list[i].hull.length > 2)) list.splice(i, 1);
    const low = !gone && !log;
    const whole = log
      ? {
          s: {},
          own: {
            uPos: [D[0], D[1], R.feed - L0 / 2],
            uQ: [0, 0, 0, 1],
            uM: [L0 / 2, -(R.spin || 0), 0, 0],
            uR: R0,
            uAlong: 1 / L0,
            uDull: 0,
            uWarp: 0,
          },
        }
      : null;
    if (log) {
      const P0 = whole.own.uPos,
        at = (k, z) => ring(CAM, [P0[0], P0[1], P0[2] + z], [1, 0, 0], [0, 1, 0], R0 * k, (L0 / 2 - z) / L0, 72);
      let last = at(1, L0 / 2 - 0.066);
      whole.tube = [exact([at(0.966, L0 / 2 - 0.008), at(0.989, L0 / 2 - 0.03), last], 72)];
      for (let i = 1; i <= 16; i++) {
        const next = at(1, L0 / 2 - (L0 * i) / 16);
        whole.tube.push((i === 1 || i === 16 ? exact : round)([last, next], 72));
        last = next;
      }
    }
    const skin = gone ? null : log ? whole.tube : chain(CAM, 72, 0.003),
      body0 = skin && path([roomy(skin.flat())]); // the big one: its true outline, and a simple shape round it
    let edge = null,
      grip = null;
    if (knife) {
      edge = path([
        hull(
          [
            [-1.02, by, 0.02],
            [1.02, by, 0.02],
            [1.02, by + 1.15, 0.02],
            [-1.02, by + 1.15, 0.02],
          ].map(toCam),
        ),
      ]);
      const o = [];
      for (const [a, b] of spokes(28)) for (const s of [-1.05, 1.05]) o.push(toCam([s, by + 1.2 + a * 0.13, b * 0.13]));
      grip = path([hull(o)]);
    }
    for (const q of list) q.path = path([q.hull]);
    if (list.length) pilePicture(list);
    /* the maps from the lamp and from above know nothing of the camera: while only that moves, the last ones will do */
    const now = [gone ? 1 : 0, log ? 1 : 0, knife ? by : 9, R.pull, R.used, R.feed, R.air, R.wob, R.jolt, R.spin || 0];
    for (const q of S.slices) now.push(...q.p, ...q.q, q.len);
    const same = maps && now.length === maps.of.length && now.every((v, i) => v === maps.of[i]);
    if (!same) {
      if (maps) later(...maps.all);
      maps = null;
    }
    const hold = (s) => {
      s.flush();
      const im = s.makeImageSnapshot(),
        sh = asShader(im);
      return [sh, im];
    };
    greatest(() => {
      if (skin) {
        const g = sMask.getCanvas();
        g.clear(BLACK);
        for (const h of skin) g.drawPath(path([h]), white);
        kid.uMask = look(sMask);
      }
      if (!same) {
        const g = sSun.getCanvas();
        g.clear(BLACK);
        if (low) spread(g, fans(chain(SUN, 16, 0.03)), null, P.sun.rope(U), most);
        if (log)
          mark(
            g,
            path([around(SUN, whole.own.uPos, [0, 0, 0, 1], R0, L0 / 2, 0, 24, round)]),
            P.sun.piece(U, whole.own),
          );
        if (list.length) spread(g, ...boxes(list, toSun, SHN / 10.4), P.sun.pile(U), most);
        if (knife)
          mark(
            g,
            path([
              hull(
                [
                  [-1.02, by, 0],
                  [1.02, by, 0],
                  [1.05, by + 1.07, 0],
                  [-1.05, by + 1.07, 0],
                  [1.05, by + 1.33, 0],
                  [-1.05, by + 1.33, 0],
                ].map(toSun),
              ),
            ]),
            P.sun.blade(U),
          );
        maps = { of: now, all: hold(sSun) };
      }
      if (!same) {
        const g = sTop.getCanvas();
        g.clear(BLACK);
        g.drawImage(tableTop, 0, 0);
        if (low) spread(g, fans(chain(TOP, 16, 0.03)), null, P.top.rope(U), most);
        if (log)
          mark(
            g,
            path([around(TOP, whole.own.uPos, [0, 0, 0, 1], R0, L0 / 2, 0, 24, round)]),
            P.top.piece(U, whole.own),
          );
        if (list.length) spread(g, ...boxes(list, toTop, TOPW / 6.4), P.top.pile(U), most);
        maps.all.push(...hold(sTop));
      }
      kid.uSh = maps.all[0];
      kid.uTop = maps.all[2];
      {
        const g = sNear.getCanvas();
        g.clear(BLACK);
        fill(g, P.near.table(U), W, H);
        if (skin) mark(g, body0, log ? P.near.piece(U, whole.own) : P.near.rope(U));
        if (knife) {
          mark(g, edge, P.near.blade(U));
          mark(g, grip, P.near.grip(U));
        }
        if (list.length) {
          const xy = fans(list.map((q) => q.hull)),
            at = xy.slice();
          let k = 0;
          list.forEach((q, i) => {
            for (let n = (q.hull.length - 2) * 3; n-- > 0; k += 2) at[k] += i * 8192;
          });
          spread(g, xy, at, P.near.pile(U), most);
        }
        kid.uDep = look(sNear);
      }
    });
    const g = sMain.getCanvas(),
      heap = crumbs(S, toCam, e, U.uNear);
    let film = null;
    g.clear(BLACK);
    fill(g, P.table(U), W, H);
    spread(g, rims(e, toCam), null, P.rim(U));
    sprinkle(g, heap, false, S.jacket, U);
    if (S.wrap) {
      const uF = [S.wrap.o, S.wrap.q, S.wrap.turn, S.now % 60],
        uMid = [0, R0, TH - L0 / 2];
      bendFilm(uF, uMid);
      const X = filmXY,
        xe = V.dot(x, e),
        ye = V.dot(y, e),
        ze = V.dot(z, e);
      for (let k = 0, n = 0; n < filmP.length; n += 3) {
        const a = filmP[n],
          b = filmP[n + 1],
          c = filmP[n + 2],
          w = ze - a * z[0] - b * z[1] - c * z[2];
        X[k++] = (((a * x[0] + b * x[1] + c * x[2] - xe) / w / tx + sx) * 0.5 + 0.5) * W;
        X[k++] = (0.5 - ((a * y[0] + b * y[1] + c * y[2] - ye) / w / ty + sy) * 0.5) * H;
      }
      let nf = 0,
        nb = 0;
      for (let j = 0; j < FB; j++)
        for (let i = 0; i < FA; i++) {
          const a = j * (FA + 1) + i,
            b = a + FA + 1;
          for (let h = 0; h < 2; h++) {
            const u = h ? a + 1 : a,
              v = b,
              w = h ? b + 1 : a + 1;
            if (
              (X[v * 2] - X[u * 2]) * (X[w * 2 + 1] - X[u * 2 + 1]) -
                (X[v * 2 + 1] - X[u * 2 + 1]) * (X[w * 2] - X[u * 2]) <
              0
            ) {
              filmF[nf++] = u;
              filmF[nf++] = v;
              filmF[nf++] = w;
            } else {
              filmB[nb++] = u;
              filmB[nb++] = v;
              filmB[nb++] = w;
            }
          }
        }
      film = (ix) => {
        if (!ix.length) return;
        const v = Skia.MakeVertices(VertexMode.Triangles, X, filmAt, undefined, ix),
          sh = P.film(U, { uF, uMid });
        tris.setShader(sh);
        g.drawVertices(v, BlendMode.Dst, tris);
        later(v, sh);
      };
      film.front = filmF.subarray(0, nf);
      film(filmB.subarray(0, nb));
    } // the far side first, then the candy, then the near side
    /* the end of the rope that sticks out takes its place among the pieces */
    const out = Math.max(0.08, R.feed),
      rest = [...list];
    if (!gone && list.length)
      rest.push({
        rope: 1,
        d: 0,
        s: { p: [0, D[1], out / 2], q: [0, 0, 0, 1], len: out },
        hull: around(CAM, [0, D[1], out / 2], [0, 0, 0, 1], R1, out / 2, 0, 16),
      });
    const body = () => {
      if (skin) put(g, body0, log ? P.piece(U, whole.own) : P.rope(U));
      if (knife) {
        put(g, edge, P.blade(U));
        put(g, grip, P.grip(U));
      }
    };
    if (gone || !list.length) body();
    for (const q of order(rest, eyeLine)) q.rope ? body() : put(g, q.path, P.piece(U, q.own));
    film?.(film.front);
    sprinkle(g, heap, true, S.jacket, U);
  }

  /* The buttons. p.at: [x,y] in page pixels, p.size: radius in pixels, p.tilt: [turn,nod,roll] */
  function buttons(S, U) {
    const g = screen.getCanvas(),
      k = Aw / cssW,
      e = U.uCam,
      { uX: x, uY: y, uZ: z } = U,
      as = Aw / Ah,
      ty = U.uPr[1],
      tx = ty * as,
      d = 1.5,
      unit = (d * ty * 2) / cssH,
      pos = V.add(e, V.mul(z, -d)),
      Z = z,
      X0 = x,
      Y0 = y;
    paint.setBlendMode(BlendMode.Modulate);
    for (const p of S.props)
      if (p.size > 2) {
        const r = p.size * 1.42 * k,
          a = (p.at[0] + p.size * 0.1) * k,
          b = (p.at[1] + p.size * 0.2) * k,
          sh = P.shade({ uC: [a, b, r] });
        paint.setShader(sh);
        g.drawRect(rect(a - r, b - r, 2 * r, 2 * r), paint);
        later(sh);
      }
    paint.setBlendMode(BlendMode.SrcOver);
    for (const p of S.props) {
      if (p.size < 0.5) continue;
      const r = p.size * unit,
        h = r * (p.thick || 0.3),
        s = 0.31 + (p.seed || 0) * 0.013,
        sx = (p.at[0] / cssW) * 2 - 1,
        sy = 1 - (p.at[1] / cssH) * 2; // each is seen as if it lay mid-picture, so none is stretched near the edge
      const [a, b, c] = p.tilt || [0, 0, 0],
        ca = Math.cos(a),
        sa = Math.sin(a),
        cb = Math.cos(b),
        sb = Math.sin(b),
        cg = Math.cos(c),
        sg = Math.sin(c),
        loc = (u, v, w) => {
          const X = u * cg - v * sg,
            Y = u * sg + v * cg,
            y2 = Y * cb - w * sb,
            z2 = Y * sb + w * cb,
            x3 = X * ca + z2 * sa,
            z3 = -X * sa + z2 * ca;
          return V.add(V.add(V.mul(X0, x3), V.mul(Y0, y2)), V.mul(Z, z3));
        };
      const A = loc(1, 0, 0),
        B = loc(0, 1, 0),
        C = loc(0, 0, 1),
        m = [A[0], B[1], C[2]],
        tr = m[0] + m[1] + m[2];
      let q;
      if (tr > 0) {
        const s = Math.sqrt(tr + 1) * 2;
        q = [(B[2] - C[1]) / s, (C[0] - A[2]) / s, (A[1] - B[0]) / s, s / 4];
      } else if (m[0] > m[1] && m[0] > m[2]) {
        const s = Math.sqrt(1 + m[0] - m[1] - m[2]) * 2;
        q = [s / 4, (B[0] + A[1]) / s, (C[0] + A[2]) / s, (B[2] - C[1]) / s];
      } else if (m[1] > m[2]) {
        const s = Math.sqrt(1 + m[1] - m[0] - m[2]) * 2;
        q = [(B[0] + A[1]) / s, s / 4, (C[1] + B[2]) / s, (C[0] - A[2]) / s];
      } else {
        const s = Math.sqrt(1 + m[2] - m[0] - m[1]) * 2;
        q = [(C[0] + A[2]) / s, (C[1] + B[2]) / s, s / 4, (A[1] - B[0]) / s];
      }
      const n = Math.min(24, Math.max(5, Math.ceil(1.05 * Math.sqrt(p.size * k)))) * 4,
        pic = extra[p.pic] || main,
        cut = pic === main ? pic.cut(p.jacket, kid.uSize || 2048) : pic.cut(p.jacket, 512);
      put(
        g,
        path([around(eye(e, x, y, z, tx, ty, sx, sy, Aw, Ah), pos, q, r, h, s, n)]),
        P.prop(
          U,
          {
            uRes: [Aw, Ah],
            uAll: [Aw, Ah],
            uPr: [tx, ty, sx, sy],
            uPos: pos,
            uQ: q,
            uM: [h, 0, s, 0],
            uR: r,
            uAlong: 0,
            uJacket: p.jacket,
            uWarp: 0.25,
            uDull: 0.86,
            uTaps: [S.still ? 9 : S.taps ? 5 : 7, 0, 0],
            uSize: cut.uSize,
          },
          cut,
        ),
      );
    }
  }

  /* true while the graphics chip is still busy with earlier frames */
  function busy() {
    while (fences.length > 1) {
      if (gl.clientWaitSync(fences[0], 0, 0) === gl.TIMEOUT_EXPIRED) return true;
      gl.deleteSync(fences.shift());
    }
    return false;
  }
  /* the line of sight through a spot on the page */
  function ray(px, py) {
    if (!view) return null;
    const nx = ((px / cssW) * 2 - 1 - view.shift[0]) * view.ty * view.as,
      ny = (1 - (py / cssH) * 2 - view.shift[1]) * view.ty;
    return { o: view.e, d: V.norm(V.add(V.add(V.mul(view.x, nx), V.mul(view.y, ny)), V.mul(view.z, -1))) };
  }
  /* where a point of the scene lands on the page */
  function project(p) {
    if (!view) return [0, 0];
    const d = V.sub(p, view.e),
      w = -V.dot(d, view.z);
    return [
      ((V.dot(d, view.x) / w / (view.ty * view.as) + view.shift[0]) * 0.5 + 0.5) * cssW,
      (0.5 - (V.dot(d, view.y) / w / view.ty + view.shift[1]) * 0.5) * cssH,
    ];
  }
  /* page radius of a candy face at the usual distance */
  const faceRadius = (w, h) => h / 13 / (w / h < 0.72 ? HT / (w / h) : HT / 0.72);
  /* Skia finishes building a shader the first time it draws. Do that now, not at the first chop. */
  function warm() {
    if (!main) {
      const c = document.createElement('canvas');
      c.width = c.height = 512;
      c.getContext('2d');
      setPicture(c);
    }
    if (!(cssW > 0 && cssH > 0 && Aw)) resize(300, 300, 1); // a page that starts folded away has no size yet
    const S = {
        now: 9,
        slices: [],
        crumbs: [],
        blade: 4,
        cam: { e: [1, 3, 8], t: [0, 0, 0], u: [0, 1, 0], aper: 0.2 },
        warp: 0.5,
        jacket: [0.7, 0, 0],
        still: true,
        wrap: null,
        rope: { pull: 0, used: 0, feed: 0.2, air: 0, wob: 0, jolt: 0 },
        props: [],
      },
      crumb = (y) => ({ t: 8.9, p: [0, y, 1], v: [0, 0, 0], s: 0.02, a: 0, b: 0, w: 0, c: 0 }),
      pull = { pull: 0.6, used: 0, feed: 0.2, air: 0.5, wob: 0, jolt: 0 };
    const pile = [0, 1, 2, 3].map((i) => ({
        p: [i * 0.3 - 0.5, -0.8 + i * 0.1, 1.5],
        q: [0, 0.1 * i, 0, Math.sqrt(1 - 0.01 * i * i)],
        len: i ? TH : 0.9,
        s: 0.5 + i * 0.02,
      })),
      wide = cssW,
      high = cssH,
      by = Aw / cssW;
    /* one of everything that can be on the screen: log, rope, chopping, falling, wrapped, unwrapped, played with. at .9 the picture is stretched, too */
    for (const [part, more] of [
      [1, {}],
      [1, { rope: pull }],
      [
        1,
        {
          blade: 1,
          rope: { ...pull, pull: 1, used: 0.3 },
          slices: pile,
          crumbs: [crumb(1), crumb(-1)],
          props: [
            { at: [50, 50], size: 20, jacket: [0.7, 0, 0] },
            { at: [90, 50], size: 60, jacket: [0.7, 0, 0] },
          ],
        },
      ],
      [1, { wrap: { o: 0, q: 0, turn: 1 } }],
      [1, { wrap: { o: 1, q: 0.4, turn: 0 } }],
      [0.9, { rope: { ...pull, gone: true }, slices: pile, taps: [7, 8, 7] }],
    ]) {
      resize(wide, high, by * 0.2, part);
      draw({ ...S, ...more });
    }
    resize(wide, high, by * 0.2, 1);
    screen.getCanvas().drawImage(shot(sMain), 0, 0);
    screen.flush();
    tidy();
    resize(wide, high, by);
    calm = 0;
    held = 0;
  }
  return {
    gl,
    warm,
    get quiet() {
      return quiet;
    },
    setExtra,
    project,
    faceRadius,
    draw,
    resize,
    setPicture,
    ray,
    busy,
    rope,
    PN: 512,
  };
}
