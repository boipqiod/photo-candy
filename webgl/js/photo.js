/* Opens a photo, finds the subject, cuts out the round piece that goes into the candy.
   All of it happens in this browser; nothing is sent anywhere. */
const MAX = 1600,
  M = 320;
const canvas = (w, h = w) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

export async function openPhoto(file) {
  const u = URL.createObjectURL(file);
  let im; // an <img> first: it turns the photo upright and needs less memory for huge ones
  try {
    im = await new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => no(new Error('unreadable'));
      i.src = u;
    });
  } catch {
    im = await createImageBitmap(file);
  } finally {
    setTimeout(() => URL.revokeObjectURL(u), 1e3);
  }
  const w = im.naturalWidth || im.width,
    h = im.naturalHeight || im.height;
  if (!w || !h) throw new Error('empty');
  const k = Math.min(1, MAX / Math.max(w, h)),
    c = canvas(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))),
    x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(im, 0, 0, c.width, c.height);
  im.close?.();
  const small = canvas(M),
    s = small.getContext('2d', { willReadFrequently: true });
  s.imageSmoothingQuality = 'high';
  s.drawImage(c, 0, 0, M, M);
  const d = s.getImageData(0, 0, M, M).data;
  let clear = 0,
    x0 = M,
    y0 = M,
    x1 = 0,
    y1 = 0;
  for (let y = 0; y < M; y++)
    for (let q = 0; q < M; q++)
      if (d[(y * M + q) * 4 + 3] < 128) clear++;
      else {
        x0 = Math.min(x0, q);
        x1 = Math.max(x1, q + 1);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y + 1);
      }
  return {
    pic: c,
    w: c.width,
    h: c.height,
    ownCutout: clear > M * M * 0.03 && clear < M * M,
    box: [x0 / M, y0 / M, x1 / M, y1 / M],
  }; // a sticker or logo that already has no background
}

let worker = null,
  job = 0;
/* the finder takes a few hundred MB while it is awake: let it go when the photo is settled */
export function restSubject() {
  worker?.terminate();
  worker = null;
}
export function findSubject(photo, progress) {
  return new Promise((ok, no) => {
    const c = canvas(M),
      x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff';
    x.fillRect(0, 0, M, M);
    x.imageSmoothingQuality = 'high';
    x.drawImage(photo.pic, 0, 0, M, M);
    const id = ++job,
      w = (worker ||= new Worker('js/cutout-worker.js'));
    const hear = (e) => {
      if (e.data.progress !== undefined) {
        progress?.(e.data.progress);
        return;
      }
      if (e.data.id !== id) return;
      off();
      e.data.error ? no(new Error(e.data.error)) : ok(tidy(e.data.mask));
    };
    const fail = () => {
        off();
        worker = null;
        no(new Error('worker'));
      },
      off = () => {
        w.removeEventListener('message', hear);
        w.removeEventListener('error', fail);
      };
    w.addEventListener('message', hear);
    w.addEventListener('error', fail);
    w.postMessage({ id, rgba: x.getImageData(0, 0, M, M).data });
  });
}
/* keep the real subject, drop loose bits; say where it is */
function tidy(m) {
  const id = new Int32Array(M * M),
    size = [0],
    st = [];
  let n = 0;
  for (let i0 = 0; i0 < M * M; i0++) {
    if (m[i0] < 128 || id[i0]) continue;
    id[i0] = ++n;
    size[n] = 0;
    st.push(i0);
    while (st.length) {
      const i = st.pop(),
        x = i % M;
      size[n]++;
      for (const j of [x ? i - 1 : -1, x < M - 1 ? i + 1 : -1, i - M, i + M])
        if (j >= 0 && j < M * M && m[j] >= 128 && !id[j]) {
          id[j] = n;
          st.push(j);
        }
    }
  }
  const big = Math.max(0, ...size.slice(1)),
    keep = size.map((s) => s >= big * 0.08 && s > 0);
  let on = 0,
    x0 = M,
    x1 = 0,
    y0 = M,
    y1 = 0;
  const c = canvas(M),
    x = c.getContext('2d'),
    im = x.createImageData(M, M);
  const rows = [];
  for (let y = 0; y < M; y++) {
    let a = M,
      b = -1;
    for (let q = 0; q < M; q++) {
      const i = y * M + q,
        k = id[i];
      if (k && keep[k]) {
        on++;
        if (size[k] === big) {
          a = Math.min(a, q);
          b = Math.max(b, q);
        }
      }
      if (!k || keep[k]) im.data[i * 4 + 3] = m[i];
    }
    rows.push([a, b]);
    if (b >= 0) {
      x0 = Math.min(x0, a);
      x1 = Math.max(x1, b);
      y0 = Math.min(y0, y);
      y1 = y;
    }
  }
  // close to a lost speck its soft edge stays: clear what is not next to anything kept
  for (let i = 0; i < M * M; i++)
    if (!id[i] && m[i] > 30) {
      const q = i % M;
      let near = false;
      for (let dy = -2; dy <= 2 && !near; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const X = q + dx,
            j = i + dx + dy * M;
          if (X >= 0 && X < M && j >= 0 && j < M * M && id[j] && keep[id[j]]) {
            near = true;
            break;
          }
        }
      if (!near) im.data[i * 4 + 3] = 0;
    }
  const hit = (a, step) => {
    let k = 0;
    for (let i = 0; i < M; i++) {
      const g = id[a + i * step];
      if (g && keep[g]) k++;
    }
    return k > M * 0.05;
  };
  x.putImageData(im, 0, 0);
  const share = on / (M * M);
  return {
    canvas: c,
    share,
    good: share > 0.012 && share < 0.93,
    box: [x0 / M, y0 / M, (x1 + 1) / M, (y1 + 1) / M],
    rows,
    cut: { top: hit(M, 1), bottom: hit(M * (M - 2), 1), left: hit(1, M), right: hit(M - 2, M) },
  };
}

/* first guess at the round frame: the head of a person, or the whole subject. Where the
   photo itself cuts the subject off, the circle stays inside, or a straight edge would show */
export function frameFor(photo, mask) {
  const f = guess(photo, mask),
    { w, h } = photo;
  if (!mask) return f;
  const c = mask.cut;
  if (c.left && c.right) f.size = Math.min(f.size, w);
  if (c.top && c.bottom) f.size = Math.min(f.size, h);
  const r = f.size / 2;
  if (c.left && c.right) f.cx = Math.min(w - r, Math.max(r, f.cx));
  else if (c.left) f.cx = Math.max(f.cx, r);
  else if (c.right) f.cx = Math.min(f.cx, w - r);
  if (c.top && c.bottom) f.cy = Math.min(h - r, Math.max(r, f.cy));
  else if (c.top) f.cy = Math.max(f.cy, r);
  else if (c.bottom) f.cy = Math.min(f.cy, h - r);
  return f;
}
function guess(photo, mask) {
  const { w, h } = photo,
    fit = ([x0, y0, x1, y1]) => {
      const bw = (x1 - x0) * w,
        bh = (y1 - y0) * h;
      return {
        cx: ((x0 + x1) / 2) * w,
        cy: ((y0 + y1) / 2) * h,
        size: Math.min(Math.hypot(bw, bh) * 0.98, Math.max(bw, bh) * 1.22),
      };
    };
  if (!mask) return photo.ownCutout ? fit(photo.box) : { cx: w / 2, cy: h / 2, size: Math.min(w, h) };
  const [x0, y0, x1, y1] = mask.box;
  const bw = (x1 - x0) * w,
    bh = (y1 - y0) * h;
  const top = mask.rows.slice(Math.round(y0 * M), Math.round((y0 + (y1 - y0) * 0.3) * M)).filter((r) => r[1] >= 0),
    wide = top.map((r) => ((r[1] - r[0] + 1) / M) * w).sort((a, b) => a - b),
    head = wide[(wide.length * 0.8) | 0] || bw;
  if (y1 > 0.97 && head < bw * 0.72 && bh > head * 1.25) {
    // head and shoulders, cut off by the lower edge: go for the head
    const mid = top.map((r) => ((r[0] + r[1] + 1) / 2 / M) * w).sort((a, b) => a - b)[top.length >> 1],
      size = Math.min(head * 1.55, Math.max(w, h) * 1.1);
    return { cx: mid, cy: y0 * h + size * 0.47, size };
  }
  return fit(mask.box);
}

/* the round piece as an N x N picture: raw canvas for showing, plus pixels and mask for the candy maker */
let scratch = {};
const reuse = (name, N) => {
  const c = (scratch[name + N] ||= canvas(N)),
    x = c.getContext('2d', { willReadFrequently: true });
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalCompositeOperation = 'source-over';
  x.clearRect(0, 0, N, N);
  return [c, x];
};
export function cropCanvas(photo, mask, f, N) {
  const [c, x] = reuse('pic', N),
    k = N / f.size;
  x.imageSmoothingQuality = 'high';
  const put = (im) => x.drawImage(im, N / 2 - f.cx * k, N / 2 - f.cy * k, photo.w * k, photo.h * k);
  put(photo.pic);
  if (mask) {
    x.globalCompositeOperation = 'destination-in';
    put(mask.canvas);
  }
  x.globalCompositeOperation = 'destination-in';
  x.beginPath();
  x.arc(N / 2, N / 2, N / 2, 0, 7);
  x.fill();
  x.globalCompositeOperation = 'source-over';
  return c;
}
export function cropData(photo, mask, f, N) {
  const pic = cropCanvas(photo, null, f, N).getContext('2d').getImageData(0, 0, N, N);
  let m = null;
  if (mask) {
    const [, x] = reuse('mask', N),
      k = N / f.size;
    x.imageSmoothingQuality = 'high';
    x.drawImage(mask.canvas, N / 2 - f.cx * k, N / 2 - f.cy * k, photo.w * k, photo.h * k);
    const d = x.getImageData(0, 0, N, N).data;
    m = new Uint8Array(N * N);
    for (let i = 0; i < N * N; i++) m[i] = d[i * 4 + 3];
  } else if (photo.ownCutout) {
    m = new Uint8Array(N * N);
    for (let i = 0; i < N * N; i++) m[i] = pic.data[i * 4 + 3];
  }
  return { rgba: pic.data, mask: m };
}

let maker = null,
  order = 0;
/* photo pixels -> candy picture, in a worker. Resolves to null if a newer request came in meanwhile */
export async function makeCandy(rgba, N, mask, opt) {
  const id = ++order,
    here = () => {
      const candy = Candify.candify(rgba, N, mask, opt);
      return { candy, painted: Candify.paint(candy, 512) };
    };
  if (maker === false) return here(); // no workers in this browser: do it on the page
  let w;
  try {
    w = maker ||= new Worker('js/candify-worker.js');
  } catch {
    maker = false;
    return here();
  }
  return new Promise((ok, no) => {
    w.onerror = () => {
      maker = false;
      ok(here());
    };
    const hear = (e) => {
      if (e.data.id !== id) return;
      w.removeEventListener('message', hear);
      e.data.error ? no(new Error(e.data.error)) : ok(id === order ? e.data : null);
    };
    w.addEventListener('message', hear);
    w.postMessage({ id, rgba, N, mask, opt });
  });
}
