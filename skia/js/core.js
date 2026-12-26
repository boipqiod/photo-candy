/* The candy page without any looks: views, photo, hands, keys, saving, the clock.
   What is on the screen around the candy comes from ui.js. */
import { createScene } from './scene.js';
import { createSound } from './sound.js';
import { createShow } from './show.js';
import { createPhysics } from './physics.js';
import { openPhoto, findSubject, restSubject, frameFor, cropCanvas, cropData, makeCandy } from './photo.js';
import { JACKETS, PENS } from './look.js';
import { pack, unpack } from './link.js';
import { drawCat } from './cat.js';
import { createMeter } from './speed.js';
import { R0, L0, TH, CORE, FLOOR, clamp } from './shared.js';

const $ = (id) => document.getElementById(id),
  stage = $('stage'),
  cv = $('gl'),
  fade = $('fade'),
  alarm = $('alarm');
let ui = null,
  W = 1,
  H = 1,
  OX = 0,
  OY = 0;
const tell = () => ui?.sync?.();
function measure() {
  const b = stage.getBoundingClientRect();
  W = b.width;
  H = b.height;
  OX = b.left;
  OY = b.top;
}
measure();
const touch = matchMedia('(pointer:coarse)').matches,
  reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
const DETAIL = [
  ['Simple', { colours: 5, smooth: 0.016, speck: 0.0026, round: 0.007 }],
  ['Medium', {}],
  ['Fine', { colours: 11, smooth: 0.007, speck: 0.0005, round: 0.003 }],
];
const PIC = 512,
  WORK = 384;

/* guide(kind): what the hands could do now, shown by the UI in its own way. say(text): one-off news */
let guideNow = '';
function guide(kind) {
  if (kind !== guideNow) {
    guideNow = kind;
    ui?.guide?.(kind);
  }
}
let alarmT = 0;
function say(text, ms = 3200) {
  alarm.textContent = text;
  alarm.classList.toggle('on', !!text);
  clearTimeout(alarmT);
  if (text && ms) alarmT = setTimeout(() => say(''), ms);
}
const unveil = () => $('wait')?.remove();
let why = null;
const scene = await createScene(cv).catch((e) => {
  why = e;
});
if (!scene && why) {
  unveil();
  say('The candy could not be loaded. Please reload the page.', 0);
  throw why;
}
if (!scene) {
  unveil();
  say('This browser can’t show the candy. Please try another one.', 0);
  throw new Error('WebGL2 unavailable');
}
let lost = false;
cv.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  lost = true;
  say('The picture was lost. Please reload the page.', 0);
});
cv.addEventListener('webglcontextrestored', () => location.reload());

/* ---------- the picture ---------- */
const pic = document.createElement('canvas');
pic.width = pic.height = PIC;
const px = pic.getContext('2d', { willReadFrequently: true });
let candy = null,
  jacket = 0,
  picDirty = true; // candy: the flat-colour picture that can go into a link
const showPainted = (rgba) => {
  px.putImageData(new ImageData(new Uint8ClampedArray(rgba), PIC, PIC), 0, 0);
  picDirty = true;
};

/* ---------- views ---------- */
let view = 'home';
const show = createShow({
  flat: () => view === 'edit' || view === 'draw',
  phase: onPhase,
  dolly: () => dolly,
  lens: () => dolly,
  logK: () => ui?.logK ?? 1,
  sway: () => (reduce ? 0 : 1),
  wrapD: () => {
    const as = W / H,
      ty = as < 0.72 ? 0.2 / as : 0.2 / 0.72;
    return Math.max(2.32 / (ty * as), 1.75 / ty);
  },
  touch: (i, how) => sound.brush(i, how),
  open: () => {
    sound.burst();
    guide('');
    tell();
    layout();
  },
  heroK: () => ui?.heroK ?? 1,
  wide: () => W > H * 1.1,
  chop: (n, len) => {
    if (!show.auto) sound.chop(len);
    ui?.chop?.(n);
    if (n > 2 || len > 0.6) guide('');
  },
  loop: () => {
    dissolve();
    show.restart({ play: true });
    show.snapCamera();
  },
});
let phys = null;
const sound = createSound({
    changed: () => ui && tell(),
    first: () => {
      if (view !== 'play' || show.phase === 'log') sound.cue('hello');
    },
  }),
  went = { pull: 0, out: 0, un: 0 };
let rub = 0; // where things were a picture ago: what moves makes a sound
createPhysics()
  .then((p) => {
    phys = p;
    show.attach(p);
  })
  .catch(() => say('Something didn’t load. Please reload the page.', 0));

function setView(v) {
  view = v;
  cv.className = v === 'draw' ? 'pen' : v === 'edit' || v === 'play' ? 'grab' : v === 'done' ? 'tap' : '';
  if (document.activeElement && stage.contains(document.activeElement)) document.activeElement.blur();
  ui?.view(v);
  layout();
  tell();
}
let pulling = false;
function onPhase(p) {
  ui?.phase?.(p);
  if (view !== 'play' && view !== 'done') return layout();
  if (p === 'pull') pulling = true;
  if (p === 'wrap') guide('unwrap');
  if (p === 'log' || p === 'pull') guide(p === 'log' || show.pull < 0.35 ? 'stretch' : '');
  cv.className = p === 'chop' || p === 'hero' || p === 'tray' ? 'tap' : 'grab';
  if (p === 'chop') {
    guide('chop');
    if (pulling && !show.auto) sound.cue('stretched');
    pulling = false;
  }
  if (p === 'settle') guide('');
  if (p === 'hero' && view === 'play') {
    setView('done');
    sound.cue('done');
    guide('tap');
    setTimeout(() => view === 'done' && guide(''), 4000);
  }
  layout();
}
function dissolve() {
  const g = fade.getContext('2d');
  fade.width = cv.width;
  fade.height = cv.height;
  paintNow();
  g.drawImage(cv, 0, 0);
  fade.style.transition = 'none';
  fade.style.opacity = 1;
  fade.getBoundingClientRect();
  requestAnimationFrame(() => {
    fade.style.transition = 'opacity .35s linear';
    fade.style.opacity = 0;
  });
}

/* whatever the edit view still had under way must not reach the next view */
function leaveEdit() {
  opening++;
  fresh++;
  clearTimeout(bakeTimer);
  blend = null;
  rawDirty = false;
  photo = null;
  restSubject();
}
function goHome() {
  pulling = false;
  dissolve();
  leaveEdit();
  note('');
  px.clearRect(0, 0, PIC, PIC);
  drawCat(px);
  candy = null;
  setJacket(0);
  picDirty = true;
  guide('');
  setView('home');
  show.restart({ play: !reduce });
  show.snapCamera();
}
function goPlay(wrap = false) {
  pulling = false;
  leaveEdit();
  show.restart({ wrap });
  setView('play');
  onPhase(show.phase);
}
let received = false;
function wrapUp() {
  sound.cue('wrap');
  received = false;
  dissolve();
  goPlay(true);
  show.snapCamera();
}

/* ---------- photo: move, zoom, cut out, turn into candy ---------- */
let photo = null,
  frame = null,
  subject = null,
  cutOn = false,
  detail = 1,
  base = 1,
  fresh = 0,
  blend = null,
  opening = 0,
  rawDirty = false;
async function takeFile(file) {
  if (!file) return;
  if (!file.type.startsWith('image/') && !/\.(heic|heif|jpe?g|png|webp|gif|avif)$/i.test(file.name || '')) {
    sound.cue('no');
    say('That’s not a photo file');
    return;
  }
  const mine = ++opening;
  let p;
  try {
    p = await openPhoto(file);
  } catch {
    if (mine !== opening) return;
    sound.cue('no');
    say('This browser can’t open that photo. Try a JPG or PNG.', 4500);
    return;
  }
  if (mine !== opening) return;
  dissolve();
  leaveEdit();
  photo = p;
  subject = null;
  cutOn = false;
  frame = frameFor(p, null);
  base = Math.min(p.w, p.h);
  moved = false;
  candy = null;
  canMake = false;
  cutReady = false;
  fell = settled = false;
  sound.cue('photo');
  show.restart();
  setView('edit');
  show.snapCamera();
  raw();
  drawRaw();
  tell();
  guide('move');
  setTimeout(() => view === 'edit' && guide(''), 4500);
  if (p.ownCutout) {
    settled = true;
    note('');
    bake();
    return;
  }
  note('Cutting out');
  bake();
  try {
    const m = await findSubject(p, (k) => {
      if (photo === p && k > 0) note(`Cutting out ${Math.round(k * 100)}%`);
    });
    if (photo !== p || view !== 'edit') return;
    subject = m;
    cutReady = settled = true;
    if (m.good) {
      cutOn = true;
      note('');
      if (!moved) frame = frameFor(p, m);
      raw();
      bake();
      tell();
    } else {
      note('Couldn’t find a clear subject');
      ready();
    }
  } catch {
    if (photo === p) {
      settled = true;
      note('Cutout didn’t work');
      ready();
    }
  }
}
/* the photo is ready when the cutting out is over as well, one way or the other */
let fell = false,
  settled = false;
const ready = () => {
  if (settled && canMake && !fell) {
    fell = true;
    sound.cue('ready');
  }
};
let moved = false;
let noteText = '',
  cutReady = false,
  canMake = false;
const note = (t) => {
    noteText = t;
    tell();
  },
  mask = () => (cutOn ? subject : null);
const ZMIN = 0.22,
  ZMAX = 2.4; // frame size against the short side of the photo
function raw() {
  blend = null;
  rawDirty = true;
  canMake = false;
  tell();
} // shown at the next frame, however many moves come in before it
function drawRaw() {
  if (!rawDirty || !photo) return;
  rawDirty = false;
  px.clearRect(0, 0, PIC, PIC);
  px.drawImage(cropCanvas(photo, mask(), frame, PIC), 0, 0);
  picDirty = true;
}
async function bake() {
  if (!photo) return;
  drawRaw();
  canMake = false;
  tell(); // the photo as it is while the hand moves, candy as soon as it rests
  const p = photo,
    my = ++fresh,
    d = cropData(p, mask(), frame, WORK);
  let r;
  try {
    r = await makeCandy(d.rgba, WORK, d.mask, DETAIL[detail][1]);
  } catch {
    if (my === fresh) note('That didn’t work. Try another photo.');
    return;
  }
  if (!r || my !== fresh || photo !== p) return;
  candy = r.candy;
  const from = document.createElement('canvas'),
    to = document.createElement('canvas');
  from.width = from.height = to.width = to.height = PIC;
  from.getContext('2d').drawImage(pic, 0, 0);
  to.getContext('2d').putImageData(new ImageData(r.painted, PIC, PIC), 0, 0);
  blend = { from, to, k: reduce ? 1 : 0 };
  canMake = !!candy.K;
  ready();
  if (!candy.K) note('Photo is outside the circle');
  tell();
  if (canMake) {
    ui.baked(
      to,
      (k) => makeCandy(d.rgba, WORK, d.mask, DETAIL[k][1]).then((r) => (r && my === fresh ? r.painted : null)),
      () => my === fresh && photo === p,
    );
  }
}
let bakeTimer = 0;
function moveFrame() {
  moved = true;
  fresh++;
  frame.size = clamp(frame.size, base * ZMIN, base * ZMAX);
  frame.cx = clamp(frame.cx, 0, photo.w);
  frame.cy = clamp(frame.cy, 0, photo.h);
  raw();
  if (/outside/.test(noteText)) note('');
  clearTimeout(bakeTimer);
  bakeTimer = setTimeout(bake, 140);
}
function zoomAt(k, fx = 0, fy = 0) {
  const s = clamp(frame.size * k, base * ZMIN, base * ZMAX);
  frame.cx += fx * (frame.size - s);
  frame.cy += fy * (frame.size - s);
  frame.size = s;
  moveFrame();
}

/* a spot on the page -> a spot on the flat candy face, -.5 .. .5 across the picture */
function onFace(x, y) {
  const r = scene.ray(x, y);
  if (!r) return [9, 9];
  const k = (TH - r.o[2]) / r.d[2];
  return [((r.o[0] + r.d[0] * k) / CORE) * 0.5, (-(r.o[1] + r.d[1] * k - R0) / CORE) * 0.5];
}

/* ---------- drawing by hand ---------- */
let penNow = 0,
  ink = PENS[0][1],
  strokes = 0;
function goDraw() {
  dissolve();
  leaveEdit();
  px.clearRect(0, 0, PIC, PIC);
  strokes = 0;
  candy = null;
  canMake = false;
  picDirty = true;
  show.restart();
  setView('draw');
  show.snapCamera();
  guide('draw');
}
function line(a, b) {
  rub += Math.hypot(b[0] - a[0], b[1] - a[1]);
  px.strokeStyle = ink;
  px.lineWidth = 38;
  px.lineCap = px.lineJoin = 'round';
  px.beginPath();
  px.moveTo((a[0] + 0.5) * PIC, (a[1] + 0.5) * PIC);
  px.lineTo((b[0] + 0.5) * PIC + 0.01, (b[1] + 0.5) * PIC);
  px.stroke();
  picDirty = true;
}
function drawingToCandy() {
  const N = WORK,
    c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d');
  x.drawImage(pic, 0, 0, N, N);
  const d = x.getImageData(0, 0, N, N).data,
    pal = PENS.map(([, h]) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))),
    lab = new Uint8Array(N * N).fill(255);
  for (let i = 0; i < N * N; i++)
    if (d[i * 4 + 3] > 127) {
      let b = 0,
        bd = 1e9;
      pal.forEach((p, k) => {
        const e = (p[0] - d[i * 4]) ** 2 + (p[1] - d[i * 4 + 1]) ** 2 + (p[2] - d[i * 4 + 2]) ** 2;
        if (e < bd) {
          bd = e;
          b = k;
        }
      });
      lab[i] = b;
    }
  return { N, K: pal.length, labels: lab, palette: pal };
}

/* ---------- hands ---------- */
const fingers = new Map(),
  sides = new Map();
let last = null,
  stirred = 0,
  pen = null;
const local = (e) => [e.clientX - OX, e.clientY - OY];
cv.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {}
  fingers.set(e.pointerId, local(e));
  const [x, y] = local(e);
  sides.set(e.pointerId, Math.abs(x - room.cx) < W * 0.12 ? 0 : Math.sign(x - room.cx));
  if (fingers.size === 1) pen = null;
  last = { x, y, t: performance.now() };
  stirred = 0;
  if (view === 'draw' && fingers.size === 1) {
    const p = onFace(x, y);
    if (Math.hypot(...p) < 0.6) {
      pen = e.pointerId;
      line(p, p);
      strokes++;
      canMake = true;
      tell();
      guide('');
    }
  } else if (view === 'home' && !['hero', 'tray', 'settle'].includes(show.phase)) {
    show.takeOver();
    setView('play');
    onPhase(show.phase);
    if (show.phase === 'chop') show.press();
  } else if (view === 'play' || view === 'done' || view === 'home') {
    if (show.phase === 'chop') show.press();
    else {
      const r = scene.ray(x, y);
      if (r && show.poke(r)) stirred = -1;
    }
  }
});
cv.addEventListener('pointermove', (e) => {
  if (!fingers.has(e.pointerId)) return;
  const was = fingers.get(e.pointerId),
    [x, y] = local(e),
    dx = x - was[0],
    dy = y - was[1];
  if (view === 'draw') {
    if (e.pointerId !== pen) return;
    for (const m of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const a = onFace(...fingers.get(e.pointerId)),
        b = onFace(...local(m));
      line(a, b);
      fingers.set(e.pointerId, local(m));
    }
  } else if (view === 'edit' && photo) {
    const a = onFace(...was),
      b = onFace(x, y);
    if (fingers.size >= 2) {
      const o = [...fingers].find(([id]) => id !== e.pointerId)[1],
        d0 = Math.hypot(was[0] - o[0], was[1] - o[1]),
        d1 = Math.hypot(x - o[0], y - o[1]),
        c = onFace((x + o[0]) / 2, (y + o[1]) / 2);
      frame.cx -= ((b[0] - a[0]) / 2) * frame.size;
      frame.cy -= ((b[1] - a[1]) / 2) * frame.size;
      if (d1 > 8) zoomAt(clamp(d0 / d1, 0.8, 1.25), clamp(c[0], -0.5, 0.5), clamp(c[1], -0.5, 0.5));
    } else {
      rub += Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.6;
      frame.cx -= (b[0] - a[0]) * frame.size;
      frame.cy -= (b[1] - a[1]) * frame.size;
      moveFrame();
    }
  } else if (show.phase === 'wrap') {
    if (!sides.get(e.pointerId)) sides.set(e.pointerId, Math.sign(dx));
    show.dragPull((Math.max(0, dx * sides.get(e.pointerId)) / Math.min(W, 700)) * 1.7);
  } // only outwards; a hand that starts in the middle picks its end by where it goes
  else if (show.phase === 'log' || show.phase === 'pull') {
    show.dragPull((Math.hypot(dx, dy) / Math.min(W, H, 900)) * 1.5);
    if (show.pull > 0.35) guide('');
  } else if ((view === 'done' || view === 'home') && (show.phase === 'hero' || show.phase === 'tray')) {
    stirred += Math.hypot(dx, dy);
    const now = performance.now(),
      r = scene.ray(x, y),
      q = scene.ray(...was);
    if (r && q && stirred > 12) {
      const at = (v) => {
          const k = (FLOOR + 0.3 - v.o[1]) / v.d[1];
          return [v.o[0] + v.d[0] * k, v.o[2] + v.d[2] * k];
        },
        a = at(q),
        b = at(r),
        dt = Math.max(0.008, (now - last.t) / 1e3);
      show.stir(b, [((b[0] - a[0]) / dt) * 0.6, ((b[1] - a[1]) / dt) * 0.6]);
    }
    last = { x, y, t: now };
  }
  if (view !== 'draw') fingers.set(e.pointerId, [x, y]);
});
const lift = (e) => {
  if (fingers.delete(e.pointerId) && !fingers.size) show.letGo();
};
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, lift);
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); // a long press is part of the game: no menu, no magnifier
addEventListener('blur', () => show.letGo());
cv.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (view === 'edit' && photo) {
      rub += 0.012;
      const p = onFace(...local(e));
      zoomAt(
        Math.exp(clamp(e.deltaY * (e.deltaMode ? 18 : 1), -60, 60) * 0.0028),
        clamp(p[0], -0.5, 0.5),
        clamp(p[1], -0.5, 0.5),
      );
    }
  },
  { passive: false },
);
document.addEventListener('gesturestart', (e) => e.preventDefault());

/* keys: space or arrow pulls and chops, Esc goes back */
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && view !== 'home') return goHome();
  if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) return sound.toggle(); // by place, whatever alphabet the keyboard is set to
  if (e.target.closest?.('input,button,[role=button],[role=slider],[role=radio]')) return;
  if (view === 'edit' && photo && /^Arrow|^[+=-]$/.test(e.key)) {
    e.preventDefault();
    const s = frame.size * 0.03;
    if (e.key === 'ArrowLeft') frame.cx += s;
    else if (e.key === 'ArrowRight') frame.cx -= s;
    else if (e.key === 'ArrowUp') frame.cy += s;
    else if (e.key === 'ArrowDown') frame.cy -= s;
    else return zoomAt(e.key === '-' ? 1.06 : 0.94);
    return moveFrame();
  }
  if (view === 'play' && (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight')) {
    e.preventDefault();
    if (['wrap', 'log', 'pull'].includes(show.phase)) show.dragPull(0.09);
    else if (!e.repeat) show.press();
  }
});
addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') show.letGo();
});

/* photo in: button, drag and drop, paste */
$('file').onchange = (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  takeFile(f);
};
let over = 0;
const files = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
addEventListener('dragenter', (e) => {
  if (files(e)) {
    e.preventDefault();
    over++;
    $('drop').hidden = false;
  }
});
addEventListener('dragover', (e) => {
  if (files(e)) e.preventDefault();
});
addEventListener('dragleave', (e) => {
  if (files(e) && --over <= 0) {
    over = 0;
    $('drop').hidden = true;
  }
});
addEventListener('drop', (e) => {
  e.preventDefault();
  over = 0;
  $('drop').hidden = true;
  takeFile(e.dataTransfer?.files[0]);
});
addEventListener('paste', (e) => {
  const f = [...(e.clipboardData?.files || [])].find((f) => f.type.startsWith('image/'));
  if (f) {
    e.preventDefault();
    takeFile(f);
  }
});

/* what the buttons do, whatever they look like */
const pickPhoto = () => $('file').click();
function setJacket(i) {
  jacket = i;
  tell();
}
const setDetail = (i) => {
  detail = i;
  tell();
  if (photo) bake();
};
const setPen = (i) => {
  penNow = i;
  ink = PENS[i][1];
  tell();
};
const zoomLevel = () => (frame ? 1 - Math.log(frame.size / base / ZMIN) / Math.log(ZMAX / ZMIN) : 0.5);
const setZoom = (z) => {
  if (!photo) return;
  frame.size = base * ZMIN * (ZMAX / ZMIN) ** (1 - clamp(z));
  moveFrame();
};
function toggleCut() {
  if (!cutReady) return;
  cutOn = !cutOn;
  note('');
  raw();
  bake();
}
function make() {
  if (!canMake) return;
  if (view === 'draw') candy = drawingToCandy();
  else if (blend) {
    px.clearRect(0, 0, PIC, PIC);
    px.drawImage(blend.to, 0, 0);
    blend = null;
    picDirty = true;
  }
  sound.cue('make');
  goPlay();
}
function clearInk() {
  px.clearRect(0, 0, PIC, PIC);
  strokes = 0;
  canMake = false;
  picDirty = true;
  tell();
}
function again() {
  dissolve();
  goPlay();
  show.snapCamera();
}

/* ---------- keep it, send it ---------- */
const framed = self !== top;
async function save() {
  paintNow(true, true);
  const taken = new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.92));
  paintNow();
  const blob = await taken,
    name = 'photo-candy.jpg',
    file = new File([blob], name, { type: 'image/jpeg' });
  try {
    if (framed) return (sound.cue('no'), say('Saving doesn’t work here. Take a screenshot instead.'));
    if (touch && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      sound.cue('kept');
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
    sound.cue('kept');
    say('Picture saved');
  } catch (e) {
    if (e?.name !== 'AbortError') (sound.cue('no'), say('Couldn’t save the picture'));
  }
}
const linkFor = () => location.href.split('#')[0] + '#c=' + pack(candy, jacket);
async function send() {
  const url = linkFor();
  try {
    if (touch && navigator.share) {
      await navigator.share({ title: 'Photo Candy', text: 'I made you a candy. Chop it open!', url });
      sound.cue('kept');
      return;
    }
    await navigator.clipboard.writeText(url);
    sound.cue('kept');
    say('Link copied. Paste it to a friend.');
  } catch (e) {
    if (e?.name !== 'AbortError') (sound.cue('no'), say('Couldn’t copy the link'));
  }
}
function openLink() {
  const m = /^#c=([\w-]+)$/.exec(location.hash);
  if (!m) return false;
  const got = unpack(m[1]);
  if (!got) {
    sound.cue('no');
    say('This candy link is broken or incomplete', 4500);
    return false;
  }
  received = true;
  candy = got.candy;
  setJacket(got.jacket);
  showPainted(Candify.paint(candy, PIC));
  leaveEdit();
  note('');
  show.restart({ wrap: true });
  setView('play');
  show.snapCamera();
  onPhase('wrap');
  return true;
}
addEventListener('hashchange', () => {
  if (location.hash.startsWith('#c=')) openLink();
});

/* ---------- clock and picture quality ---------- */
let scale = 1,
  full = 1,
  fly = 1,
  part = 1,
  shift = [0, 0],
  goal = [0, 0],
  fixed = 0;
/* A picture at rest is drawn once and kept, so it always gets every dot the screen has (up to 3 a page pixel).
   While things move it gets 2; on a tablet, which is held further away than a phone, pieces in flight get 1.7, the same to the eye. When the chip can't keep up, first the light is
   sampled more coarsely (the second list is for small slices in flight), then the picture gives up a little sharpness, never more than the last step here. */
const STEPS = [
  [1, [9, 12, 9], [6, 7, 6]],
  [1, [7, 8, 7], [5, 5, 4]],
  [0.92, [7, 8, 7], [5, 5, 4]],
  [0.85, [6, 6, 5], [5, 5, 4]],
];
let held = 0,
  posing = null; // held, posing: for the tests
/* Pieces in flight are a different load from one big candy, so each kind of picture keeps its own step: what was
   learnt while they fell is still known at the next fall. gears[1]: in flight. */
const flying = () => view !== 'edit' && view !== 'draw' && ['chop', 'settle', 'tray'].includes(show.phase),
  gears = [0, 1].map(() => ({ step: 0, trips: 0, good: 0, need: 180, raised: -1e9 })),
  gear = () => gears[+flying()];
const still = () => scene.quiet >= (view === 'home' ? 60 : 18); // frames since anything but the buttons changed
const setScale = () => {
  const area = W * H,
    dpr = devicePixelRatio || 1;
  scale = fixed || Math.min(dpr, 3, Math.sqrt((touch ? 3.4e6 : 5.3e6) / area));
  full = fixed || Math.min(scale, 2, Math.sqrt(3.4e6 / area));
  fly = fixed || !touch ? full : Math.min(full, Math.max(1.7, Math.sqrt(1.6e6 / area)));
};
function setPart() {
  part = fixed
    ? 1
    : held
      ? Math.min(1, held / scale)
      : still()
        ? 1
        : flying()
          ? Math.min(1, Math.max(Math.min(fly, touch ? 1.6 : 0), fly * STEPS[gears[1].step][0]) / scale)
          : Math.min(1, (full * STEPS[gears[0].step][0]) / scale);
}
/* the UI says which margins it needs; the candy face is centred in what is left and sized to fit it */
let dolly = 1,
  dollyGoal = 1,
  room = { l: 0, t: 0, r: 0, b: 0, cx: 0, cy: 0, size: 100 };
function layout() {
  measure();
  if (!W || !H || !ui) return;
  setScale();
  const m = { l: 0, t: 0, r: 0, b: 0, pad: 0, ...ui.room(view, show.phase, W, H) },
    w = W - m.l - m.r,
    h = H - m.t - m.b,
    close = view === 'done' ? show.phase === 'hero' : view !== 'play' || show.phase === 'log' || show.phase === 'wrap';
  room = { ...m, cx: m.l + w / 2, cy: m.t + h / 2, size: Math.max(40, Math.min(w, h) / 2 - m.pad) };
  goal = [(m.l - m.r) / W, (m.b - m.t) / H];
  dollyGoal = close ? clamp(scene.faceRadius(W, H) / room.size, 0.6, 2.6) : dollyGoal;
  ui.layout?.(W, H, room);
}
addEventListener('resize', layout);
new ResizeObserver(layout).observe(stage);
/* ---------- an even beat ----------
   Screens tick 60, 90 or 120 times a second. The page draws at every tick or at every second one, never now
   and then. Only a chip that is still busy when the next picture is due counts as too slow: a tick lost to
   something else on the device says nothing about how fine the picture may be. The first step costs no
   sharpness, so it is taken early. */
let beat = 1000 / 60,
  every = 1,
  ticks = 0,
  lastTick = 0,
  gaps = [],
  heardFor = 0;
function listen(gap) {
  if (gap > 2 && gap < 1000) {
    gaps.push(gap);
    heardFor += gap;
  }
  if (gaps.length < 40 && heardFor < 1500) return;
  const g = gaps.sort((a, b) => a - b)[gaps.length >> 2];
  gaps = [];
  heardFor = 0;
  beat = Math.min(g, 33.4);
  every = Math.max(1, Math.floor(16.7 / beat + 0.2));
}
function quality(ms, waited, now) {
  if (fixed || still()) return;
  const g = gear(),
    miss = waited && ms > Math.max(beat * every * 1.45, 23.5);
  g.trips = g.trips * 0.96 + (miss ? 0.04 : 0);
  g.good = miss ? 0 : g.good + 1;
  if (g.trips > (g.step ? 0.22 : 0.1) && g.step < STEPS.length - 1) {
    g.step++;
    g.trips = g.good = 0;
    if (now - g.raised < 8000) g.need = Math.min(g.need * 2, 3000);
  } else if (g.good > g.need && g.step > 0) {
    g.step--;
    g.trips = g.good = 0;
    g.raised = now;
  }
}

function advance(dt) {
  dolly += (dollyGoal - dolly) * (1 - Math.exp(-dt * 7));
  if (view === 'edit') drawRaw();
  if (show.wrapped && show.un > 0.3) guide('');
  show.step(dt);
  listenIn(dt);
  for (const i of [0, 1])
    if (!Number.isFinite(shift[i])) shift[i] = goal[i];
    else shift[i] += (goal[i] - shift[i]) * (1 - Math.exp(-dt * 6));
  if (blend) {
    blend.k = Math.min(1, blend.k + dt / 0.45);
    const k = blend.k;
    px.clearRect(0, 0, PIC, PIC);
    px.globalAlpha = 1;
    px.drawImage(blend.from, 0, 0);
    px.globalAlpha = k * k * (3 - 2 * k);
    px.drawImage(blend.to, 0, 0);
    px.globalAlpha = 1;
    if (k >= 1) {
      px.clearRect(0, 0, PIC, PIC);
      px.drawImage(blend.to, 0, 0);
      blend = null;
    }
    picDirty = true;
  }
}
/* the page plays by itself without a sound; only what a hand sets off is heard */
function listenIn(dt) {
  const m = { at: show.phase === 'chop' ? 0.25 + (show.out / 2.5) * 0.75 : show.pull * 0.7 };
  for (const k in went) {
    const v = show[k];
    m[k] = show.auto ? 0 : Math.max(0, v - went[k]) / dt;
    went[k] = v;
  }
  m.rub = rub / dt;
  rub = 0;
  sound.frame(dt, m);
  if (phys) {
    if (phys.hits.length) {
      sound.hits(phys.hits);
      phys.hits.length = 0;
    }
    const hear = sound.live && (!show.auto || show.phase === 'tray');
    if (hear !== hearing) phys.hear = hearing = hear;
  }
}
let hearing = false;
/* bare, for a saved picture: the close-up without the buttons; while the candies are being played with, what is on the screen */
function paintNow(steady = false, bare = false) {
  setPart();
  scene.resize(W, H, scale, bare ? 1 : part);
  if (picDirty) {
    picDirty = false;
    scene.setPicture(pic);
  }
  const S = show.state();
  S.cam.shift = [...shift];
  S.jacket = JACKETS[jacket].rgb;
  S.warp = view === 'edit' || view === 'draw' ? 0 : 0.5;
  S.still = steady;
  S.quick = view !== 'edit' && view !== 'draw';
  S.small = flying();
  if (posing || (!steady && !still())) S.taps = (posing || STEPS[gear().step])[S.small ? 2 : 1];
  if (bare) {
    if (show.phase === 'hero') S.cam = show.portrait() || S.cam;
    S.cam.shift = [0, 0];
  } else S.props = ui?.props?.();
  scene.draw(S);
}
let prev = 0,
  manual = false,
  waited = false;
function tick(now) {
  requestAnimationFrame(tick);
  if (manual || lost || !W || !H) return;
  if (document.hidden) {
    prev = lastTick = 0;
    return;
  }
  if (lastTick) listen(now - lastTick);
  lastTick = now;
  if (++ticks < every) return;
  if (scene.busy()) {
    waited = true;
    return;
  }
  ticks = 0;
  const ms = prev ? now - prev : beat * every;
  prev = now;
  quality(ms, waited, now);
  waited = false;
  const dt = Math.min(Math.max(1, Math.round(ms / beat)) * beat, 50) / 1000,
    a = performance.now();
  advance(dt);
  paintNow();
  ui?.frame?.(dt);
  meter?.frame(
    now,
    ms,
    performance.now() - a,
    view === 'home' || view === 'edit' || view === 'draw' ? view : show.phase,
    scale * part,
  );
}
let meter = null;
const showSpeed = () => {
  if (meter) {
    meter.el.remove();
    meter = null;
    return;
  }
  const d = scene.gl.getExtension('WEBGL_debug_renderer_info'),
    g = d && scene.gl.getParameter(d.UNMASKED_RENDERER_WEBGL);
  meter = createMeter(
    stage,
    () =>
      `${W | 0}x${H | 0} @${devicePixelRatio}  screen ${(1000 / beat).toFixed(0)}/s\n${g || 'graphics chip not named'}`,
  );
};
addEventListener('keydown', (e) => {
  if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) showSpeed();
});
addEventListener('hashchange', () => {
  if (location.hash === '#speed' && !meter) showSpeed();
});
if (location.hash === '#speed') showSpeed();

/* for the tests: move time by hand */
const hook = {
  get api() {
    return api;
  },
  step(dt, n = 1) {
    manual = true;
    for (let i = 0; i < n; i++) {
      advance(dt);
      ui?.frame?.(dt);
    }
    paintNow(true);
    ui?.frame?.(0);
  },
  live() {
    manual = false;
    prev = 0;
  },
  show,
  sound,
  takeFile,
  get view() {
    return view;
  },
  get candy() {
    return candy;
  },
  link: () => candy && linkFor(),
  get scale() {
    return scale * part;
  },
  get frame() {
    return frame;
  },
  get subject() {
    return subject;
  },
  setScale(s) {
    fixed = s;
    setScale();
  },
  get beat() {
    return { beat, every, step: gear().step, part, scale, trips: gear().trips };
  },
  setStep(k) {
    for (const g of gears) g.step = k;
  },
  setFine(d, k = -1) {
    held = d;
    fixed = 0;
    setScale();
    posing = k < 0 ? null : STEPS[k];
  },
};

/* where the big candy face is on the page now, for UIs that wrap round it */
const faceAt = () => {
  const near = show.phase === 'log';
  if (near) {
    const [x, y] = scene.project([0, R0, TH]);
    return { x, y, r: scene.faceRadius(W, H) / dolly };
  }
  return { x: room.cx, y: room.cy, r: room.size };
};
export const api = {
  pickPhoto,
  draw: goDraw,
  home: goHome,
  make,
  wrap: wrapUp,
  clear: clearInk,
  again,
  save,
  send,
  setJacket,
  setDetail,
  setPen,
  setZoom,
  zoomBy: (k) => photo && zoomAt(k),
  toggleCut,
  say,
  faceAt,
  scene,
  JACKETS,
  PENS,
  DETAIL,
  touch,
  reduce,
  pic,
  stretch: (d) => {
    if (view === 'play') {
      show.dragPull(d);
      if (show.pull > 0.35) guide('');
    }
  },
  letGo: () => show.letGo(),
  chop: () => show.press(),
  toggleSound: () => sound.toggle(),
  get heard() {
    return sound.on;
  },
  tap: (s) => sound.tap(s),
  letter: (i) => sound.letter(i),
  held: () => show.phase === 'chop' && show.held,
  get view() {
    return view;
  },
  get phase() {
    return show.phase;
  },
  get pull() {
    return show.pull;
  },
  get left() {
    return show.left;
  },
  get wrapped() {
    return show.wrapped;
  },
  get jacket() {
    return jacket;
  },
  get detail() {
    return detail;
  },
  get pen() {
    return penNow;
  },
  get cutOn() {
    return cutOn;
  },
  get cutReady() {
    return cutReady;
  },
  get cutBefore() {
    return !!photo?.ownCutout;
  },
  get canMake() {
    return canMake;
  },
  get note() {
    return noteText;
  },
  get zoom() {
    return zoomLevel();
  },
  get canSend() {
    return !!candy && !framed && !received;
  },
  get size() {
    return [W, H];
  },
};
export function start(screen) {
  try {
    begin(screen);
  } catch (e) {
    unveil();
    say('The candy could not be loaded. Please reload the page.', 0);
    throw e;
  }
}
function begin(screen) {
  ui = screen;
  window.__candy = hook;
  drawCat(px);
  show.restart({ play: !reduce });
  ui.mount($('ui'), api);
  setScale();
  scene.resize(W, H, scale);
  scene.warm();
  setView('home');
  openLink();
  shift = [...goal];
  dolly = dollyGoal;
  requestAnimationFrame((now) => {
    try {
      tick(now);
    } finally {
      unveil();
    }
  });
}
