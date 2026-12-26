/* Draws one moment of the show. Everything it needs comes in through draw(S); it
   remembers nothing but the picture. Hand-written WebGL2, no library. */
import {
  TAU,
  R0,
  R1,
  L0,
  LAM,
  TH,
  NS,
  TWIST,
  FLOOR,
  EDGE,
  TRAY,
  clamp,
  lerp,
  smooth,
  rng,
  V,
  mat4mul,
  lookAt,
  persp,
  ortho,
} from './shared.js';
import {
  RINGS,
  VS_SLICE,
  VS_ROPE,
  fsCandy,
  FS_CUT,
  CUTN,
  VS_SOLID,
  FS_SOLID,
  VS_CRUMB,
  FS_CRUMB,
  FS_NONE,
  VS_POST,
  FS_POST,
  VS_BLOB,
  FS_BLOB,
  FS_COPY,
  VS_FILM,
  FS_FILM,
} from './shaders.js';
import { createRope } from './rope.js';

export function createScene(cv) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const rope = createRope();

  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const h = gl.createShader(t);
      gl.shaderSource(h, s);
      gl.compileShader(h);
      gl.attachShader(p, h);
      p['s' + t] = h;
    }
    gl.linkProgram(p);
    return p;
  }
  function finish(p) {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error(
        'shader: ' +
          gl.getProgramInfoLog(p) +
          gl.getShaderInfoLog(p['s' + gl.VERTEX_SHADER]) +
          gl.getShaderInfoLog(p['s' + gl.FRAGMENT_SHADER]),
      );
    const u = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const a = gl.getActiveUniform(p, i).name;
      u[a] = gl.getUniformLocation(p, a);
    }
    return { p, u };
  }
  const raw = {
    slice: program(VS_SLICE, fsCandy()),
    rope: program(VS_ROPE, fsCandy()),
    qSlice: program(VS_SLICE, fsCandy(true)),
    qRope: program(VS_ROPE, fsCandy(true)),
    cut: program(VS_POST, FS_CUT),
    solid: program(VS_SOLID, FS_SOLID),
    crumb: program(VS_CRUMB, FS_CRUMB),
    dSlice: program(VS_SLICE, FS_NONE),
    dRope: program(VS_ROPE, FS_NONE),
    dSolid: program(VS_SOLID, FS_NONE),
    post: program(VS_POST, FS_POST),
    blob: program(VS_BLOB, FS_BLOB),
    copy: program(VS_POST, FS_COPY),
    film: program(VS_FILM, FS_FILM),
  };
  const P = {};
  for (const k in raw) P[k] = finish(raw[k]);

  function vao(attrs, index) {
    const a = gl.createVertexArray();
    gl.bindVertexArray(a);
    const bufs = attrs.map(([data, parts, div]) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, div ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      const stride = parts.reduce((s, x) => s + x[1], 0) * 4;
      let off = 0;
      for (const [loc, size] of parts) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off);
        if (div) gl.vertexAttribDivisor(loc, 1);
        off += size * 4;
      }
      return b;
    });
    let n = 0;
    if (index) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
      n = index.length;
    }
    gl.bindVertexArray(null);
    return { a, bufs, n };
  }
  function lathe(rows, seg) {
    // rows: [rho, z, extra, nr, nz]
    const v = [],
      x = [];
    rows.forEach((r) => {
      for (let i = 0; i <= seg; i++) v.push((i / seg) * TAU, r[0], r[1], r[2], r[3], r[4]);
    });
    /* a flat end is cut into a few large triangles instead of a fan: slivers meeting in the middle make a chip work on the same dots again and again */
    const disc = (at, flip) => {
      const go = (i, j) => {
          if (j - i < 2) return;
          const m = (i + j) >> 1;
          flip ? x.push(at + i, at + j, at + m) : x.push(at + i, at + m, at + j);
          go(i, m);
          go(m, j);
        },
        a = Math.round(seg / 3),
        b = Math.round((seg * 2) / 3);
      flip ? x.push(at, at + b, at + a) : x.push(at, at + a, at + b);
      go(0, a);
      go(a, b);
      go(b, seg);
    };
    for (let j = 0; j < rows.length - 1; j++) {
      if (!rows[j][0]) {
        disc((j + 1) * (seg + 1), false);
        continue;
      }
      if (!rows[j + 1][0]) {
        disc(j * (seg + 1), true);
        continue;
      }
      for (let i = 0; i < seg; i++) {
        const a = j * (seg + 1) + i,
          b = a + seg + 1;
        x.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    return [new Float32Array(v), new Uint32Array(x)];
  }

  /* slice mesh: disc with a small rounded rim */
  const bz = 1 - 0.034 / (TH / 2),
    sliceRows = [];
  {
    const half = [
      [0, 1, 0, 0, 1],
      [0.94, 1, 0, 0, 1],
      [0.965, 1 - 0.006 / (TH / 2), 0, 0.38, 0.925],
      [0.988, 1 - 0.014 / (TH / 2), 0, 0.75, 0.66],
      [1, bz, 0, 1, 0.0],
    ];
    half.forEach((r) => sliceRows.push(r));
    half
      .slice()
      .reverse()
      .forEach((r) => sliceRows.push([r[0], -r[1], 0, r[3], -r[4]]));
  }
  const [sv, si] = lathe(sliceRows, 72);
  const instData = new Float32Array(NS * 12);
  const mSlice = vao(
    [
      [
        sv,
        [
          [0, 4],
          [1, 2],
        ],
      ],
      [
        instData,
        [
          [2, 4],
          [3, 4],
          [4, 4],
        ],
        1,
      ],
    ],
    si,
  );
  /* in flight they are small on the page: fewer corners, and a rim without slivers, which a chip shades many times over */
  const [fv, fi] = lathe(
      [
        [0, 1, 0, 0, 1],
        [0.95, 1, 0, 0, 1],
        [0.976, 1 - 0.01 / (TH / 2), 0, 0.6, 0.8],
        [1, bz, 0, 1, 0],
        [1, -bz, 0, 1, 0],
        [0.976, -1 + 0.01 / (TH / 2), 0, 0.6, -0.8],
        [0.95, -1, 0, 0, -1],
        [0, -1, 0, 0, -1],
      ],
      44,
    ),
    mFly = vao(
      [
        [
          fv,
          [
            [0, 4],
            [1, 2],
          ],
        ],
        [
          instData,
          [
            [2, 4],
            [3, 4],
            [4, 4],
          ],
          1,
        ],
      ],
      fi,
    );
  /* the same with few corners, for shadows */
  const [cv0, ci0] = lathe(
      [
        [0, 1, 0, 0, 1],
        [0.985, 1, 0, 0, 1],
        [1, bz, 0, 1, 0],
        [1, -bz, 0, 1, 0],
        [0.985, -1, 0, 0, -1],
        [0, -1, 0, 0, -1],
      ],
      28,
    ),
    mCoarse = vao(
      [
        [
          cv0,
          [
            [0, 4],
            [1, 2],
          ],
        ],
        [
          instData,
          [
            [2, 4],
            [3, 4],
            [4, 4],
          ],
          1,
        ],
      ],
      ci0,
    );
  /* rope mesh: front cap, then rings that read their place from a texture */
  const ropeRows = [
    [0, 0, 0, 0, 1],
    [0.94, 0, 0, 0, 1],
    [0.965, 0, 0.012, 0.38, 0.925],
    [0.988, 0, 0.032, 0.75, 0.66],
    [1, 0, 0.066, 1, 0],
  ];
  for (let i = 1; i < RINGS; i++) ropeRows.push([1, i, 0, 1, 0]);
  ropeRows.push([1, RINGS - 1, 0, 0, -1], [0, RINGS - 1, 0, 0, -1]); // and a lid on the far end, which shows when the rope runs out
  const [rv, ri] = lathe(ropeRows, 72);
  const mRope = vao(
    [
      [
        rv,
        [
          [0, 4],
          [1, 2],
        ],
      ],
    ],
    ri,
  );

  /* the wrapper: a plain grid, bent into shape by its shader. Finer lengthwise where it is twisted */
  const FA = 132,
    FB = 84,
    filmV = [],
    filmI = [];
  for (let j = 0; j <= FB; j++) for (let i = 0; i <= FA; i++) filmV.push(i / FA, (j / FB) * 2 - 1);
  for (let j = 0; j < FB; j++)
    for (let i = 0; i < FA; i++) {
      const a = j * (FA + 1) + i,
        b = a + FA + 1;
      filmI.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const mFilm = vao([[new Float32Array(filmV), [[0, 2]]]], new Uint32Array(filmI));

  /* the table: one profile swept along x, and the blade */
  const solid = [];
  const quad = (a, b, c, d, na, nb, k) => {
    for (const [p, n] of [
      [a, na],
      [b, nb],
      [c, nb],
      [a, na],
      [c, nb],
      [d, na],
    ])
      solid.push(...p, ...n, k);
  };
  {
    const pr = [];
    pr.push([0, -26, 1, 0]);
    const rr = 0.13,
      f = 0.35;
    for (let i = 0; i <= 10; i++) {
      const a = (Math.PI / 2) * (1 - i / 10);
      pr.push([-rr + Math.sin(a) * rr, EDGE - rr + Math.cos(a) * rr, Math.sin(a), Math.cos(a)]);
    }
    for (let i = 0; i <= 10; i++) {
      const a = ((Math.PI / 2) * i) / 10;
      pr.push([FLOOR - 0.06 + f - Math.sin(a) * f, EDGE + f - Math.cos(a) * f, Math.sin(a), Math.cos(a)]);
    }
    pr.push([FLOOR - 0.06, 16, 1, 0]);
    for (let i = 0; i < pr.length - 1; i++) {
      const a = pr[i],
        b = pr[i + 1],
        X = 22;
      quad([-X, a[0], a[1]], [-X, b[0], b[1]], [X, b[0], b[1]], [X, a[0], a[1]], [0, a[2], a[3]], [0, b[2], b[3]], 0);
    }
  }
  {
    // tray: a wall profile swept round a rounded rectangle, plus its floor
    const path = [],
      { cx, cz, hx, hz, rc, lip } = TRAY;
    for (let c = 0; c < 4; c++)
      for (let i = 0; i <= 12; i++) {
        const a = ((c + i / 12) * TAU) / 4,
          sx = c === 0 || c === 3 ? 1 : -1,
          sz = c < 2 ? 1 : -1;
        path.push([cx + sx * (hx - rc), cz + sz * (hz - rc), Math.cos(a), Math.sin(a)]);
      }
    const prof = [];
    const arc = (ox, oy, r, a0, a1, n, k) => {
      for (let i = 0; i <= n; i++) {
        const a = lerp(a0, a1, i / n);
        prof.push([ox + Math.cos(a) * r, oy + Math.sin(a) * r, k]);
      }
    }; // [outward offset, height, material]
    prof.push([-0.16, 0, 3]);
    for (let i = 1; i <= 6; i++) {
      const a = ((i / 6) * Math.PI) / 2;
      prof.push([-0.16 + Math.sin(a) * 0.16, 0.16 - Math.cos(a) * 0.16, 3]);
    }
    prof.push([0.02, lip - 0.05, 3]);
    prof.push([0.022, lip - 0.045, 4]);
    arc(0.065, lip - 0.04, 0.045, Math.PI, -0.4, 10, 4);
    prof.push([0.1, lip - 0.075, 3]);
    prof.push([0.06, -0.055, 3]);
    const nor = (i) => {
      const A = prof[Math.max(i - 1, 0)],
        B = prof[Math.min(i + 1, prof.length - 1)],
        d = [B[0] - A[0], B[1] - A[1]],
        l = Math.hypot(...d) || 1;
      return [-d[1] / l, d[0] / l];
    };
    const pt = (q, o) => [q[0] + q[2] * (rc + o[0]), FLOOR + o[1], q[1] + q[3] * (rc + o[0])],
      nn = (q, m) => [q[2] * m[0], m[1], q[3] * m[0]];
    for (let j = 0; j < path.length; j++) {
      const a = path[j],
        b = path[(j + 1) % path.length];
      for (let i = 0; i < prof.length - 1; i++) {
        const o = prof[i],
          e = prof[i + 1],
          m = nor(i),
          n = nor(i + 1),
          k = Math.max(o[2], e[2]) === 4 && i > 7 ? (o[2] === 4 && e[2] === 4 ? 4 : 3) : 3;
        for (const [q, w, x] of [
          [a, o, m],
          [a, e, n],
          [b, e, n],
          [a, o, m],
          [b, e, n],
          [b, o, m],
        ])
          solid.push(...pt(q, w), ...nn(q, x), k);
      }
      solid.push(cx, FLOOR, cz, 0, 1, 0, 3, ...pt(a, prof[0]), 0, 1, 0, 3, ...pt(b, prof[0]), 0, 1, 0, 3);
    }
  }
  const nFloor = solid.length / 7;
  {
    const W = 1.02,
      t = 0.02,
      Ht = 1.15,
      g = 0.16; // blade: flat sides, ground edge, round grip on top
    quad([-W, 0, 0], [W, 0, 0], [W, g, t], [-W, g, t], [0, -0.12, 0.99], [0, -0.12, 0.99], 1);
    quad([W, 0, 0], [-W, 0, 0], [-W, g, -t], [W, g, -t], [0, -0.12, -0.99], [0, -0.12, -0.99], 1);
    quad([-W, g, t], [W, g, t], [W, Ht, t], [-W, Ht, t], [0, 0, 1], [0, 0, 1], 1);
    quad([W, g, -t], [-W, g, -t], [-W, Ht, -t], [W, Ht, -t], [0, 0, -1], [0, 0, -1], 1);
    quad([W, 0, -t], [W, Ht, -t], [W, Ht, t], [W, 0, t], [1, 0, 0], [1, 0, 0], 1);
    quad([-W, 0, t], [-W, Ht, t], [-W, Ht, -t], [-W, 0, -t], [-1, 0, 0], [-1, 0, 0], 1);
    const gr = 0.13,
      cy = Ht + 0.05,
      n = 28;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU,
        A = [Math.sin(a), Math.cos(a)],
        B = [Math.sin(b), Math.cos(b)],
        X = W + 0.03;
      quad(
        [-X, cy + A[0] * gr, A[1] * gr],
        [-X, cy + B[0] * gr, B[1] * gr],
        [X, cy + B[0] * gr, B[1] * gr],
        [X, cy + A[0] * gr, A[1] * gr],
        [0, ...A],
        [0, ...B],
        2,
      );
      for (const s of [-1, 1])
        quad(
          [s * X, cy, 0],
          [s * X, cy + A[0] * gr, A[1] * gr],
          [s * X, cy + B[0] * gr, B[1] * gr],
          [s * X, cy, 0],
          [s, 0, 0],
          [s, 0, 0],
          2,
        );
    }
  }
  const nSolid = solid.length / 7,
    mSolid = vao([
      [
        new Float32Array(solid),
        [
          [0, 3],
          [1, 3],
          [2, 1],
        ],
      ],
    ]);
  /* crumbs thrown up by each chop */
  const PER = 8,
    NCR = NS * PER;
  const crumbData = new Float32Array(NCR * 8);
  const oc = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
      [-1, 0, 0],
      [0, -1, 0],
      [0, 0, -1],
    ],
    of = [
      [0, 1, 2],
      [1, 3, 2],
      [3, 4, 2],
      [4, 0, 2],
      [1, 0, 5],
      [3, 1, 5],
      [4, 3, 5],
      [0, 4, 5],
    ];
  const mCrumb = vao([
    [
      new Float32Array(
        of
          .flat()
          .map((i) => oc[i])
          .flat(),
      ),
      [[0, 3]],
    ],
    [
      crumbData,
      [
        [2, 4],
        [3, 4],
      ],
      1,
    ],
  ]);

  /* textures and targets */
  function tex(unit, ifmt, w, h, fmt, type, data, filt, wrap) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt === gl.NEAREST ? filt : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE);
    return t;
  }
  const U = { shadow: 0, top: 1, noise: 2, rope: 3, picture: 4, scene: 5, extra: 6, rest: 7, cut: 8 };
  {
    const r = rng(5),
      n = new Uint8Array(256 * 256 * 4);
    for (let i = 0; i < n.length; i++) n[i] = r() * 256;
    tex(U.noise, gl.RGBA8, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, n, gl.LINEAR, gl.REPEAT);
  }
  const tRope = tex(U.rope, gl.RGBA32F, RINGS, 2, gl.RGBA, gl.FLOAT, rope.data, gl.NEAREST);
  const SHN = 1536;
  const depthFbo = (unit, w, h, cmp) => {
    const t = tex(
      unit,
      gl.DEPTH_COMPONENT24,
      w,
      h,
      gl.DEPTH_COMPONENT,
      gl.UNSIGNED_INT,
      null,
      cmp ? gl.LINEAR : gl.NEAREST,
    );
    if (cmp) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    }
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
    gl.drawBuffers([gl.NONE]);
    return f;
  };
  const fShadow = depthFbo(U.shadow, SHN, SHN, true),
    fTop = depthFbo(U.top, 512, 1024, false);
  const tScene = tex(U.scene, gl.RGBA8, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR);
  const fMs = gl.createFramebuffer(),
    rbC = gl.createRenderbuffer(),
    rbD = gl.createRenderbuffer(),
    fRes = gl.createFramebuffer(),
    tRest = tex(U.rest, gl.RGBA8, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR),
    fRest = gl.createFramebuffer(),
    rbOut = gl.createRenderbuffer(),
    fOut = gl.createFramebuffer(),
    SAMPLES = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));

  /* the picture inside the candy: 512 x 512 RGBA, transparent where the cream sugar shows */
  const PN = 512,
    extra = {},
    tPic = tex(U.picture, gl.RGBA8, PN, PN, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 9);
  /* the cross-section of the candy, worked out once per picture and rim colour, and only when something is about to move */
  let tCut = null,
    fCut = null,
    cutOf = '';
  function bakeCut(jacket) {
    const key = jacket.join();
    if (cutOf === key) return;
    cutOf = key;
    if (!tCut) {
      tCut = tex(U.cut, gl.RGBA8, CUTN, CUTN, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR_MIPMAP_LINEAR);
      fCut = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fCut);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tCut, 0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fCut);
    gl.viewport(0, 0, CUTN, CUTN);
    gl.disable(gl.DEPTH_TEST);
    const u = P.cut.u;
    gl.useProgram(P.cut.p);
    gl.uniform1i(u.uNoise, U.noise);
    gl.uniform1i(u.uDoodle, U.picture);
    gl.uniform3fv(u.uJacket, jacket);
    gl.bindVertexArray(mRope.a);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0 + U.cut);
    gl.bindTexture(gl.TEXTURE_2D, tCut);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  function setPicture(src) {
    calm = 0;
    held = null;
    cutOf = '';
    gl.activeTexture(gl.TEXTURE0 + U.picture);
    gl.bindTexture(gl.TEXTURE_2D, tPic);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  /* loose candies: buttons and samples made of the same sugar. Each has its own coat and picture */
  const mProp = vao(
    [
      [
        sv,
        [
          [0, 4],
          [1, 2],
        ],
      ],
      [
        new Float32Array(12),
        [
          [2, 4],
          [3, 4],
          [4, 4],
        ],
        1,
      ],
    ],
    si,
  );
  function setExtra(name, src) {
    const had = extra[name];
    gl.activeTexture(gl.TEXTURE0 + U.extra);
    const t = had || (extra[name] = gl.createTexture());
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    if (!had) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
  }

  /* camera and lights */
  const HT = 0.2; // tan(half horizontal angle) in portrait
  const FAR = [0.8, 0.95, 0.91].map((x) => {
    x *= 1.12 * 0.92;
    x = (x * (1 + x * 0.1)) / (1 + x * 0.62 + x * x * 0.03);
    return Math.pow(Math.min(1, x * 1.14), 1 / 2.2);
  }); // backdrop = tone(far colour in the table shader)
  const LDIR = V.norm([-0.55, 0.72, 0.52]);
  const lightVP = mat4mul(
    ortho(5.2, 5.2, 1, 26),
    lookAt(V.add([0, -0.4, -1.0], V.mul(LDIR, 11)), [0, -0.4, -1.0], [0, 1, 0]),
  );
  const topVP = mat4mul(ortho(3.2, 6.4, 0, 6), lookAt([0, 3, -1.6], [0, 0, -1.6], [0, 0, -1]));
  let W = 0,
    Ht = 0,
    Aw = 0,
    Ah = 0,
    cssW = 1,
    cssH = 1,
    view = null,
    frameNo = 0;
  const fences = [];

  /* The canvas keeps its size; "part" says how fine the picture is drawn before it is stretched over it,
   so quality can change from one frame to the next without making anything anew. */
  function resize(w, h, scale, part = 1) {
    cssW = w;
    cssH = h;
    const w0 = Math.max(1, Math.round(w * scale)),
      h0 = Math.max(1, Math.round(h * scale)),
      iw = Math.max(1, Math.min(w0, Math.round(w0 * part))),
      ih = Math.max(1, Math.min(h0, Math.round(h0 * part)));
    if (iw !== W || ih !== Ht) {
      held = null;
      W = iw;
      Ht = ih;
    }
    if (w0 === Aw && h0 === Ah) return;
    Aw = w0;
    Ah = h0;
    held = null;
    cv.width = w0;
    cv.height = h0;
    for (const [unit, t] of [
      [U.scene, tScene],
      [U.rest, tRest],
    ]) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, Aw, Ah, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    for (const [b, f, n] of [
      [rbC, gl.RGBA8, SAMPLES],
      [rbD, gl.DEPTH_COMPONENT24, SAMPLES],
      [rbOut, gl.RGBA8, 0],
    ]) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, b);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, Aw, Ah);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fMs);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rbC);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rbD);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fOut);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rbOut);
    for (const [f, t] of [
      [fRes, tScene],
      [fRest, tRest],
    ]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    }
  }
  /* the many samples per pixel are only needed until they are averaged: a phone need not write them out */
  function resolve() {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fMs);
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fMs);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fRes);
    gl.blitFramebuffer(0, 0, W, Ht, 0, 0, W, Ht, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]);
  }

  /* When nothing but the buttons moves, the scene behind them is kept. REST frames of it, each with its own
   sampling noise, are averaged first, so a resting candy also looks cleaner than a single frame would. */
  const REST = 6;
  const DONE = 99;
  let calm = 0,
    quiet = 0,
    held = null,
    moment = new Float32Array(0),
    next = new Float32Array(NS * 8 + 64);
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
      Ht,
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
      held = null;
      moment = next.slice(0, n);
    }
  }

  function use(pr, vp) {
    gl.useProgram(pr.p);
    const u = pr.u;
    gl.uniformMatrix4fv(u.uVP, false, vp);
    if (u.uRope) gl.uniform1i(u.uRope, U.rope);
    if (u.uCut) gl.uniform1i(u.uCut, U.cut);
    return u;
  }

  let hadProps = false;
  /* S: { rope:{pull,used,feed,air,wob,jolt,gone}, slices:[{p,q,len,s}], crumbs:[..], now, blade, cam:{e,t,u,aper,shift}, warp, jacket, still } */
  function draw(S) {
    frameNo++;
    if (!S.still) resting(S);
    const keep = !S.still && calm > 1;
    if (keep && held === DONE && !S.props?.length && !hadProps) return;
    hadProps = !!S.props?.length;
    rope.shape(S.rope);
    gl.activeTexture(gl.TEXTURE0 + U.rope);
    gl.bindTexture(gl.TEXTURE_2D, tRope);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, RINGS, 2, gl.RGBA, gl.FLOAT, rope.data);
    const cut = S.slices.length;
    const E = S.cam.e,
      order = S.slices
        .map((s) => [s, (s.p[0] - E[0]) ** 2 + (s.p[1] - E[1]) ** 2 + (s.p[2] - E[2]) ** 2])
        .sort((a, b) => a[1] - b[1]); // near ones first: what they hide is then never shaded
    order.forEach(([s], b) => {
      const o = b * 12;
      instData.set(s.p, o);
      instData[o + 3] = R1;
      instData.set(s.q, o + 4);
      instData[o + 8] = s.len / 2 - 0.004;
      instData[o + 9] = -TWIST * s.s;
      instData[o + 10] = s.s;
      instData[o + 11] = TWIST / (LAM * L0);
    });
    for (const m of [mSlice, mFly, mCoarse]) {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.bufs[1]);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, instData);
    }
    let ncr = 0;
    for (const c of S.crumbs) {
      const d = S.now - c.t;
      if (d <= 0 || ncr >= NCR) continue;
      const G = 11,
        y = c.p[1] + c.v[1] * d - (G * d * d) / 2,
        fl = FLOOR + c.s * 0.4;
      let td = d,
        yy = y; // ballistic, then they stay where they land
      const hit = (c.v[1] + Math.sqrt(c.v[1] * c.v[1] + 2 * G * (c.p[1] - fl))) / G;
      if (d > hit) {
        td = hit + 0.1 * (1 - Math.exp(-(d - hit) * 9));
        yy = fl;
      }
      crumbData.set(
        [
          c.p[0] + c.v[0] * td,
          yy,
          Math.max(c.p[2] + c.v[2] * td, EDGE + 0.03),
          c.s,
          c.a + c.w * td,
          c.b + c.w * 0.7 * td,
          c.c,
          0,
        ],
        ncr * 8,
      );
      ncr++;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, mCrumb.bufs[1]);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, crumbData);
    const by = S.blade,
      showBlade = by < 3.55;

    const c = S.cam,
      as = W / Ht,
      ty = (as < 0.72 ? HT / as : HT / 0.72) * (c.lens || 1),
      P0 = persp(ty, as, 0.2, 60);
    if (c.shift) {
      P0[8] = -c.shift[0];
      P0[9] = -c.shift[1];
    }
    const zc = V.norm(V.sub(c.e, c.t)),
      xc = V.norm(V.cross(c.u, zc)),
      yc = V.cross(zc, xc),
      win = (x) => V.norm(V.add(V.add(V.mul(xc, x), V.mul(yc, 0.5)), V.mul(zc, 0.8))),
      winA = win(-0.42),
      winB = win(-0.31);
    view = { e: c.e, x: xc, y: yc, z: zc, ty, as, shift: c.shift || [0, 0] };
    const vp = mat4mul(P0, lookAt(c.e, c.t, c.u));
    const geo = (vpm, withBlade) => {
      if (!S.rope.gone) {
        use(P.dRope, vpm);
        gl.bindVertexArray(mRope.a);
        gl.drawElements(gl.TRIANGLES, mRope.n, gl.UNSIGNED_INT, 0);
      }
      if (cut) {
        use(P.dSlice, vpm);
        gl.bindVertexArray(mCoarse.a);
        gl.drawElementsInstanced(gl.TRIANGLES, mCoarse.n, gl.UNSIGNED_INT, 0, cut);
      }
      const u = use(P.dSolid, vpm);
      gl.bindVertexArray(mSolid.a);
      gl.uniform3f(u.uOff, 0, 0, 0);
      if (!withBlade) gl.drawArrays(gl.TRIANGLES, 0, nFloor);
      else if (showBlade) {
        gl.uniform3f(u.uOff, 0, by, 0);
        gl.drawArrays(gl.TRIANGLES, nFloor, nSolid - nFloor);
      }
    };
    const taps = S.taps || [9, 12, 9],
      uTaps = (u, t) => {
        if (u.uTaps) gl.uniform3i(u.uTaps, ...t);
      };
    const common = (u) => {
      gl.uniform3fv(u.uCam, c.e);
      gl.uniform3fv(u.uL, LDIR);
      gl.uniform3fv(u.uK, winA);
      gl.uniform3fv(u.uK2, winB);
      gl.uniformMatrix4fv(u.uLVP, false, lightVP);
      gl.uniformMatrix4fv(u.uTVP, false, topVP);
      gl.uniform1i(u.uSh, U.shadow);
      gl.uniform1i(u.uTop, U.top);
      gl.uniform1i(u.uNoise, U.noise);
      gl.uniform1i(u.uDoodle, U.picture);
      gl.uniform3fv(u.uJacket, S.jacket);
      gl.uniform1f(u.uSoft, lerp(0.011, 0.0045, smooth(0, 1, S.rope.pull)));
      gl.uniform1f(u.uFocus, Math.hypot(...V.sub(c.t, c.e)));
      gl.uniform1f(u.uAper, c.aper || 0);
      gl.uniform1f(u.uFr, S.still ? 0 : frameNo % 64);
      gl.uniform1f(u.uWarp, S.warp);
      uTaps(u, taps);
    };
    const quick = !!S.taps && S.quick;
    if (quick) bakeCut(S.jacket);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    const lay = (t) => {
      const u = P.copy.u;
      gl.useProgram(P.copy.p);
      gl.uniform1i(u.uT, t);
      gl.uniform2f(u.uPart, W / Aw, Ht / Ah);
      gl.bindVertexArray(mRope.a);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const lens = (to, from, grade, sharp) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to);
      gl.viewport(0, 0, W, Ht);
      const u = P.post.u;
      gl.useProgram(P.post.p);
      gl.uniform1i(u.uT, from);
      gl.uniform1f(u.uGrade, grade);
      gl.uniform1i(u.uTurns, S.taps ? 11 : 20);
      gl.uniform2f(u.uRes, W, Ht);
      gl.uniform2f(u.uPart, W / Aw, Ht / Ah);
      gl.uniform1f(u.uMax, !sharp && (c.aper || 0) > 0.01 ? Math.max(Math.min(W, Ht * 0.72), Ht * 0.46) * 0.024 : 0);
      gl.bindVertexArray(mRope.a);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    if (!(keep && held === DONE)) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fShadow);
      gl.viewport(0, 0, SHN, SHN);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.5, 2);
      geo(lightVP, true);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fTop);
      gl.viewport(0, 0, 512, 1024);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      geo(topVP, false);

      gl.bindFramebuffer(gl.FRAMEBUFFER, fMs);
      gl.viewport(0, 0, W, Ht);
      gl.clearColor(...FAR, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      if (!S.rope.gone) {
        common(use(quick ? P.qRope : P.rope, vp));
        gl.bindVertexArray(mRope.a);
        gl.drawElements(gl.TRIANGLES, mRope.n, gl.UNSIGNED_INT, 0);
      }
      if (cut) {
        const u = use(quick ? P.qSlice : P.slice, vp);
        common(u);
        gl.uniform1f(u.uDull, 0.86);
        const m = S.taps && S.small ? mFly : mSlice;
        gl.bindVertexArray(m.a);
        gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, cut);
      }
      gl.disable(gl.CULL_FACE);
      if (ncr) {
        common(use(P.crumb, vp));
        gl.bindVertexArray(mCrumb.a);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 24, ncr);
      }
      {
        const u = use(P.solid, vp);
        common(u);
        gl.bindVertexArray(mSolid.a);
        if (showBlade) {
          gl.uniform3f(u.uOff, 0, by, 0);
          gl.drawArrays(gl.TRIANGLES, nFloor, nSolid - nFloor);
        }
        gl.uniform3f(u.uOff, 0, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, nFloor);
      }
      if (S.wrap) {
        const w = S.wrap,
          u = use(P.film, vp);
        common(u);
        gl.uniform4f(u.uF, w.o, w.q, w.turn, S.now % 60);
        gl.uniform3f(u.uMid, 0, R0, TH - L0 / 2);
        gl.bindVertexArray(mFilm.a);
        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
        gl.depthMask(false);
        gl.enable(gl.CULL_FACE);
        for (const side of [gl.FRONT, gl.BACK]) {
          gl.cullFace(side);
          gl.drawElements(gl.TRIANGLES, mFilm.n, gl.UNSIGNED_INT, 0);
        }
        gl.disable(gl.CULL_FACE);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
      if (keep) {
        resolve();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fRest);
        gl.viewport(0, 0, W, Ht);
        gl.disable(gl.DEPTH_TEST);
        held = (held || 0) + 1;
        if (held > 1) {
          gl.enable(gl.BLEND);
          gl.blendColor(0, 0, 0, 1 / held);
          gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
        }
        lay(U.scene);
        gl.disable(gl.BLEND);
        if (held >= REST) {
          lens(fRes, U.rest, 0);
          gl.bindFramebuffer(gl.FRAMEBUFFER, fRest);
          lay(U.scene);
          held = DONE;
        }
        gl.enable(gl.DEPTH_TEST);
      } // out of focus once and for all, too
    }
    if (keep) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fMs);
      gl.viewport(0, 0, W, Ht);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      lay(U.rest);
      gl.enable(gl.DEPTH_TEST);
    }
    /* p.at: [x,y] in page pixels, p.size: radius in pixels, p.tilt: [turn,nod,roll] */
    if (S.props?.length) {
      const u = P.blob.u;
      gl.useProgram(P.blob.p);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ZERO, gl.ONE);
      gl.bindVertexArray(mRope.a); // a soft shade behind each, so that candy stands off candy
      for (const p of S.props)
        if (p.size > 2) {
          const R = p.size * 1.42;
          gl.uniform4f(
            u.uR,
            ((p.at[0] + p.size * 0.1) / cssW) * 2 - 1,
            1 - ((p.at[1] + p.size * 0.2) / cssH) * 2,
            (R / cssW) * 2,
            (R / cssH) * 2,
          );
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
    }
    if (S.props?.length) {
      const LA = lookAt(c.e, c.t, c.u),
        d = 1.5,
        px2 = (d * ty * 2) / cssH,
        u = use(P.slice, vp);
      common(u);
      gl.uniform1f(u.uAper, 0);
      gl.uniform1f(u.uWarp, 0.25);
      gl.uniform1f(u.uDull, 0.86);
      uTaps(u, [S.still ? 9 : S.taps ? 5 : 7, 0, 0]);
      gl.uniform1i(u.uDoodle, U.extra);
      gl.activeTexture(gl.TEXTURE0 + U.extra);
      gl.bindVertexArray(mProp.a);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      for (const p of S.props) {
        if (p.size < 0.5) continue;
        const r = p.size * px2,
          pos = V.add(c.e, V.mul(zc, -d)),
          Pp = persp(ty, as, 0.2, 60);
        Pp[8] = 1 - (p.at[0] / cssW) * 2;
        Pp[9] = (p.at[1] / cssH) * 2 - 1;
        gl.uniformMatrix4fv(u.uVP, false, mat4mul(Pp, LA)); // each is seen as if it lay mid-picture, so none is stretched near the edge
        gl.bindTexture(gl.TEXTURE_2D, extra[p.pic] || tPic);
        gl.uniform3fv(u.uJacket, p.jacket);
        // face the eye along the line of sight, then turn as asked
        const Z = V.norm(V.sub(c.e, pos)),
          X0 = V.norm(V.cross(yc, Z)),
          Y0 = V.cross(Z, X0),
          [a, b, g] = p.tilt || [0, 0, 0],
          ca = Math.cos(a),
          sa = Math.sin(a),
          cb = Math.cos(b),
          sb = Math.sin(b),
          cg = Math.cos(g),
          sg = Math.sin(g);
        const loc = (x, y, z) => {
          let X = x * cg - y * sg,
            Y = x * sg + y * cg;
          const y2 = Y * cb - z * sb,
            z2 = Y * sb + z * cb,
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
        gl.bindBuffer(gl.ARRAY_BUFFER, mProp.bufs[1]);
        gl.bufferSubData(
          gl.ARRAY_BUFFER,
          0,
          new Float32Array([...pos, r, ...q, r * (p.thick || 0.3), 0, 0.31 + (p.seed || 0) * 0.013, 0]),
        );
        gl.drawElementsInstanced(gl.TRIANGLES, mProp.n, gl.UNSIGNED_INT, 0, 1);
      }
    }
    gl.disable(gl.CULL_FACE);
    resolve();
    const whole = W === Aw && Ht === Ah;
    gl.disable(gl.DEPTH_TEST);
    lens(whole ? null : fOut, U.scene, 1, keep && held === DONE);
    if (!whole) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fOut);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      gl.blitFramebuffer(0, 0, W, Ht, 0, 0, Aw, Ah, gl.COLOR_BUFFER_BIT, gl.LINEAR);
    }
    if (!S.still) {
      fences.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0));
      gl.flush();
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
  function ray(x, y) {
    if (!view) return null;
    const nx = ((x / cssW) * 2 - 1 - view.shift[0]) * view.ty * view.as,
      ny = (1 - (y / cssH) * 2 - view.shift[1]) * view.ty;
    return { o: view.e, d: V.norm(V.add(V.add(V.mul(view.x, nx), V.mul(view.y, ny)), V.mul(view.z, -1))) };
  }
  /* where a point of the scene lands on the page */
  function project(p) {
    if (!view) return [0, 0];
    const d = V.sub(p, view.e),
      z = -V.dot(d, view.z);
    return [
      ((V.dot(d, view.x) / z / (view.ty * view.as) + view.shift[0]) * 0.5 + 0.5) * cssW,
      (0.5 - (V.dot(d, view.y) / z / view.ty + view.shift[1]) * 0.5) * cssH,
    ];
  }
  /* page radius of a candy face at the usual distance */
  const faceRadius = (w, h) => h / 13 / (w / h < 0.72 ? HT / (w / h) : HT / 0.72);
  /* Graphics drivers finish building a shader the first time it draws. Do that now, not at the first chop. */
  function warm() {
    const S = {
      now: 9,
      slices: [{ p: [0, -90, 0], q: [0, 0, 0, 1], len: TH, s: 0.5 }],
      crumbs: [{ t: 8, p: [0, -90, 0], v: [0, 0, 0], s: 0.001, a: 0, b: 0, w: 0, c: 0 }],
      blade: 1,
      cam: { e: [1, 3, 8], t: [0, 0, 0], u: [0, 1, 0], aper: 0.2 },
      warp: 0,
      jacket: [0.7, 0, 0],
      still: true,
      wrap: { o: 0, q: 0, turn: 0 },
      rope: { pull: 0, used: 1, feed: 0, air: 0, wob: 0, jolt: 0 },
    };
    draw(S);
    draw({ ...S, still: false, taps: [6, 7, 6], quick: true, small: true });
    calm = 0;
    held = null;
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
    PN,
  };
}
