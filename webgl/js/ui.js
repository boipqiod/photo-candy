/* No panel: every control is a candy of the same sugar, lying in front of you.
   The candies are drawn by scene.js; an empty HTML button lies over each for fingers, keys and screen readers. */
import { clamp } from './shared.js';
const RED = [0.74, 0.012, 0.06],
  TEAL = [0.006, 0.36, 0.29],
  TAU = Math.PI * 2;
let at = null,
  ui,
  api,
  items,
  order = [],
  W = 1,
  H = 1,
  view = '',
  phase = '',
  t = 0,
  hand,
  line,
  note,
  mine = 0;

function sheet(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.translate(128, 128);
  draw(g);
  return c;
}
/* lettering like in real rock candy: the letters are cane, so they are fat and one colour */
function lettering(lines, ink = '#a80f2c', ground) {
  return sheet((g) => {
    if (ground) {
      g.fillStyle = ground;
      g.beginPath();
      g.arc(0, 0, 126, 0, TAU);
      g.fill();
    }
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    const fit = lines.length > 1 ? 204 : 232;
    let s = 200;
    g.font = s + 'px Bagel';
    const wide = Math.max(...lines.map((l) => g.measureText(l).width));
    s = Math.min(lines.length > 1 ? 96 : lines[0].length > 1 ? 150 : 215, (s * fit) / wide);
    g.font = s + 'px Bagel';
    const lead = s * 0.84;
    lines.forEach((l, i) => g.fillText(l, 0, s * 0.35 + (i - (lines.length - 1) / 2) * lead));
  });
}
const cross = () =>
  sheet((g) => {
    g.strokeStyle = '#5a2a20';
    g.lineWidth = 42;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-52, -52);
    g.lineTo(52, 52);
    g.moveTo(52, -52);
    g.lineTo(-52, 52);
    g.stroke();
  });
const sign = (plus) =>
  sheet((g) => {
    g.strokeStyle = '#5a2a20';
    g.lineWidth = 44;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-66, 0);
    g.lineTo(66, 0);
    if (plus) {
      g.moveTo(0, -66);
      g.lineTo(0, 66);
    }
    g.stroke();
  });
/* a speaker, with waves or crossed out */
const speaker = (on) =>
  sheet((g) => {
    g.strokeStyle = g.fillStyle = '#5a2a20';
    g.lineWidth = 22;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(-84, -24);
    g.lineTo(-52, -24);
    g.lineTo(-10, -62);
    g.lineTo(-10, 62);
    g.lineTo(-52, 24);
    g.lineTo(-84, 24);
    g.closePath();
    g.fill();
    g.stroke();
    g.lineWidth = 25;
    g.beginPath();
    if (on) {
      g.arc(-4, 0, 46, -0.8, 0.8);
      g.moveTo(58, -66);
      g.arc(-4, 0, 90, -0.8, 0.8);
    } else {
      g.moveTo(34, -30);
      g.lineTo(88, 30);
      g.moveTo(88, -30);
      g.lineTo(34, 30);
    }
    g.stroke();
  });
const blob = (css) =>
  sheet((g) => {
    g.fillStyle = css;
    g.beginPath();
    g.arc(0, 0, 124, 0, TAU);
    g.fill();
  });
/* the background sample: the same picture on a field, or cut out */
const backdrop = () =>
  sheet((g) => {
    g.fillStyle = '#8fc7bd';
    g.beginPath();
    g.arc(0, 0, 126, 0, TAU);
    g.fill();
    g.fillStyle = '#a80f2c';
    g.beginPath();
    g.arc(0, -22, 44, 0, TAU);
    g.fill();
    g.beginPath();
    g.arc(0, 104, 82, Math.PI, TAU);
    g.fill();
  });
const alone = () =>
  sheet((g) => {
    g.fillStyle = '#a80f2c';
    g.beginPath();
    g.arc(0, -22, 44, 0, TAU);
    g.fill();
    g.beginPath();
    g.arc(0, 104, 82, Math.PI, TAU);
    g.fill();
  });

function item(id, label, o) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'hit';
  b.setAttribute('aria-label', label);
  b.hidden = true;
  b.onclick = () => {
    if (it.off) return;
    it.v += 9;
    it.spin = 1;
    if (o.tone != null) api.letter(o.tone);
    else if (id !== 'sound') api.tap(it.want);
    o.do();
  };
  b.onkeydown = (e) => {
    if (e.repeat && e.key === 'Enter') e.preventDefault();
  };
  b.onpointerdown = () => (it.down = 1);
  b.onpointerup = b.onpointercancel = b.onpointerleave = () => (it.down = 0);
  const it = {
    id,
    label,
    b,
    r: 0,
    v: 0,
    want: 0,
    x: 0,
    y: 0,
    down: 0,
    spin: 0,
    off: false,
    seed: order.length,
    jacket: RED,
    tilt: [0, 0, 0],
    ...o,
  };
  items[id] = it;
  order.push(it);
  ui.append(b);
  return it;
}
const caps = {};
function cap(id, text) {
  const c = document.createElement('span');
  c.className = 'cap';
  c.textContent = text;
  ui.append(c);
  caps[id] = c;
}

export const screen = {
  logK: 0.9,
  heroK: 0.8,
  mount(box, a) {
    ui = box;
    api = a;
    items = {};
    order = [];
    t = 0;
    mine = 0;
    const S = api.scene.setExtra;
    const h = document.createElement('h1');
    h.className = 'sr';
    h.textContent = 'Photo Candy. Turn any photo into rock candy.';
    ui.append(h);
    line = document.createElement('p');
    line.className = 'foot';
    ui.append(line);
    note = document.createElement('p');
    note.className = 'cap note';
    ui.append(note);
    hand = document.createElement('i');
    hand.className = 'hand';
    ui.append(hand);
    const w = (id, label, lines, ink, o) => {
      S('w-' + id, lettering(lines, ink));
      return item(id, label, { pic: 'w-' + id, ...o });
    };
    w('photo', 'Add a photo', ['Photo'], '#a80f2c', { do: api.pickPhoto });
    w('draw', 'Draw your own', ['Draw'], '#0d6e62', { jacket: TEAL, do: api.draw });
    w('make', 'Make candy', ['Make'], '#a80f2c', { do: api.make });
    w('again', 'Chop again', ['Chop', 'again'], '#a80f2c', { do: api.again });
    w('other', 'New photo', ['New', 'photo'], '#0d6e62', { jacket: TEAL, do: api.pickPhoto });
    w('save', 'Save the picture', ['Save'], '#5a3aa0', { jacket: api.JACKETS[3].rgb, do: api.save });
    w('send', 'Send to a friend', ['Send'], '#1f63ad', { jacket: api.JACKETS[4].rgb, do: api.send });
    w('wrap', 'Wrap it up', ['Wrap'], '#1f63ad', { jacket: api.JACKETS[4].rgb, do: api.wrap });
    w('clear', 'Clear the drawing', ['Clear'], '#0d6e62', { jacket: TEAL, do: api.clear });
    S('x', cross());
    S('+', sign(true));
    S('-', sign(false));
    S('bg', backdrop());
    S('nobg', alone());
    const pale = [0.72, 0.42, 0.26];
    item('back', 'Go back', { pic: 'x', jacket: pale, do: api.home });
    S('loud', speaker(true));
    S('quiet', speaker(false));
    item('sound', 'Sound', { pic: 'loud', jacket: pale, do: api.toggleSound });
    item('in', 'Zoom in', { pic: '+', jacket: pale, do: () => api.zoomBy(0.86) });
    item('out', 'Zoom out', { pic: '-', jacket: pale, do: () => api.zoomBy(1.16) });
    api.DETAIL.forEach(([n], i) => {
      item('d' + i, n + ' detail', { pic: 'live', do: () => api.setDetail(i) });
      cap('d' + i, n);
    });
    item('cut', 'Cut out the background', { pic: 'bg', do: api.toggleCut });
    cap('cut', '');
    api.JACKETS.forEach((j, i) => {
      S('k' + i, blob(j.css));
      item('j' + i, j.name + ' rim', { pic: 'k' + i, jacket: j.rgb, do: () => api.setJacket(i) });
    });
    cap('rim', 'Rim');
    api.PENS.forEach(([n, css], i) => {
      S('p' + i, blob(css));
      item('p' + i, n + ' pen', {
        pic: 'p' + i,
        jacket: i === 3 ? [0.09, 0.02, 0.012] : api.JACKETS[i].rgb,
        do: () => api.setPen(i),
      });
    });
    'PHOTOCANDY'.split('').forEach((c, i) => {
      S('l' + c, lettering([c], '#fff4e2', i < 5 ? '#c4143a' : '#0b7d70'));
      const it = item('t' + i, c, { pic: 'l' + c, jacket: i < 5 ? RED : TEAL, tone: i, do() {} });
      it.b.tabIndex = -1;
      it.b.setAttribute('aria-hidden', 'true');
    });
  },
  view(v) {
    view = v;
    t = 0;
    mine++;
    for (let i = 0; i < 3; i++) items['d' + i].pic = 'live';
    words();
  },
  phase(p) {
    phase = p;
  },
  /* margins for the big candy. The name is the other way round from the buttons, light on dark, so that it reads as a name */
  room(v, p, w, h) {
    const wide = w >= h,
      low = h < 430,
      L = v === 'home' ? homeL(w) : Math.min(780, w * 0.45);
    if (v === 'home')
      return wide
        ? { l: L, pad: Math.min(w - L, h) * 0.13 }
        : { t: titleR(w, h) * 4.3 + (p === 'log' ? 10 : h * 0.09), b: Math.min(230, h * 0.29), pad: 18 };
    if (v === 'edit')
      return wide ? { l: L, pad: low ? 14 : Math.min(w - L, h) * 0.09 } : { t: 14, b: boxH(h), pad: 20 };
    if (v === 'draw') return wide ? { l: L, pad: low ? 14 : 40 } : { t: 20, b: Math.min(215, h * 0.32), pad: 16 };
    if (v === 'done')
      return wide ? { l: low ? 220 : 0, b: low ? 0 : 150, pad: 14 } : { t: 10, b: Math.min(190, h * 0.27), pad: 20 };
    if (v === 'play' && (p === 'log' || p === 'wrap')) return { b: wide ? h * 0.14 : h * 0.16, pad: wide ? 14 : 22 };
    return {};
  },
  layout(w, h, room) {
    W = w;
    H = h;
    place(room);
  },
  sync() {
    if (!ui) return;
    items.sound.pic = api.heard ? 'loud' : 'quiet';
    items.sound.b.setAttribute('aria-pressed', api.heard);
    for (let i = 0; i < 3; i++) {
      const on = api.detail === i;
      items['d' + i].on = on;
      items['d' + i].b.setAttribute('aria-pressed', on);
      caps['d' + i].classList.toggle('sel', on);
    }
    api.JACKETS.forEach((_, i) => {
      items['j' + i].on = api.jacket === i;
      items['j' + i].b.setAttribute('aria-pressed', api.jacket === i);
    });
    api.PENS.forEach((_, i) => {
      items['p' + i].on = api.pen === i;
      items['p' + i].b.setAttribute('aria-pressed', api.pen === i);
    });
    const c = items.cut;
    c.pic = api.cutOn || api.cutBefore ? 'nobg' : 'bg';
    c.off = !api.cutReady;
    c.b.setAttribute('aria-pressed', api.cutOn);
    caps.cut.textContent = /Cutting/.test(api.note)
      ? api.note.replace('Cutting out', 'Cutting')
      : api.cutOn
        ? 'Cut out'
        : api.cutBefore
          ? 'Cut already'
          : api.cutReady
            ? 'Whole photo'
            : 'No cutout';
    note.textContent = /Cutting/.test(api.note) ? '' : api.note;
    for (const id of ['make', 'clear']) {
      items[id].off = !api.canMake;
      items[id].b.setAttribute('aria-disabled', !api.canMake);
    }
    api.JACKETS.forEach((_, i) => (items['d' + Math.min(i, 2)].jacket = api.JACKETS[api.jacket].rgb));
    c.jacket = api.JACKETS[api.jacket].rgb;
    place();
  },
  /* show what each detail step does to this very photo */
  async baked(to, compute, alive) {
    const my = ++mine,
      S = api.scene.setExtra;
    S('d' + api.detail, to);
    items['d' + api.detail].pic = 'd' + api.detail;
    if (!compute) return;
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    for (const i of [0, 1, 2]) {
      if (i === api.detail) continue;
      const r = await compute(i).catch(() => null);
      if (my !== mine || !alive() || !r) return;
      c.getContext('2d').putImageData(new ImageData(r, 512, 512), 0, 0);
      S('d' + i, c);
      items['d' + i].pic = 'd' + i;
    }
  },
  guide(k) {
    hand.className = 'hand ' + (k === 'tap' ? '' : k) + (api.touch ? '' : ' mouse');
    line.dataset.k = k;
    words();
  },
  frame(dt) {
    t += dt;
    hand.classList.toggle('held', !!api.held?.());
    if (phase === 'wrap' && !line.hidden) {
      const [a, b] = [-1.22, 1.22].map((z) => api.scene.project([0, 1, -0.65 + z])),
        m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(a[0] - b[0]) / 2];
      if (!at || m.some((v, i) => Math.abs(v - at[i]) > 4)) {
        at = m;
        hand.style.left = m[0] + 'px';
        hand.style.top = m[1] + 'px';
        hand.style.setProperty('--d', m[2] + 'px');
        hand.style.setProperty('--o', Math.min(m[2] * 0.4, m[0] - m[2] - 24) + 'px');
      }
    } else at = null;
    for (const it of order) {
      const goal = it.want * (it.down ? 0.88 : 1) * (it.off ? 0.8 : 1);
      it.v += ((goal - it.r) * 240 - it.v * 17) * dt;
      it.r = Math.max(0, it.r + it.v * dt);
      it.spin = Math.max(0, it.spin - dt * 1.8);
      if (it.want && it.tx !== undefined) {
        it.x += (it.tx - it.x) * (1 - Math.exp(-dt * 12));
        it.y += (it.ty - it.y) * (1 - Math.exp(-dt * 12));
      }
    }
  },
  props() {
    const out = [],
      calm = api.reduce ? 0 : 1;
    for (const it of order) {
      if (it.r < 1) continue;
      const s = it.seed * 1.7,
        k = it.spin * it.spin * (3 - 2 * it.spin);
      out.push({
        at: [it.x, it.y],
        size: it.r,
        pic: it.pic,
        jacket: it.off ? it.jacket.map((c) => c * 0.35 + 0.3) : it.jacket,
        seed: it.seed % 9,
        thick: 0.42,
        tilt: [
          -0.3 + calm * 0.1 * Math.sin(t * 0.9 + s) + k * TAU * calm,
          0.22 + calm * 0.08 * Math.sin(t * 0.7 + s * 1.3) + it.down * 0.2,
          calm * 0.05 * Math.sin(t * 0.6 + s),
        ],
      });
    }
    return out;
  },
};
const TEXT = {
  unwrap: ['Pull the ends apart to unwrap', 'Pull the ends apart to unwrap'],
  stretch: ['Drag to stretch', 'Swipe to stretch'],
  chop: ['Hold to pull it out, let go to chop', 'Hold to pull it out, let go to chop'],
  move: ['Drag to move, scroll to zoom', 'Drag to move, pinch to zoom'],
  draw: ['Draw on the candy', 'Draw on the candy'],
  tap: ['Click a candy, it jumps', 'Tap a candy, it jumps'],
};
function words() {
  const g = line.dataset.k;
  line.textContent = g ? TEXT[g][+api.touch] : view === 'home' ? 'Your photo never leaves this device' : '';
  line.dataset.at = g ? 'guide' : 'foot';
  line.classList.toggle('loud', !!g && view !== 'edit' && view !== 'draw');
  place();
}
const boxH = (h) => Math.min(Math.max(330, h * 0.36), h * 0.47);
const homeL = (w) => Math.min(980, w * 0.52),
  titleR = (w, h) => (w >= h ? Math.min(homeL(w) / 10.9, h * 0.105) : Math.min(w / 10.9, h * 0.052, 72));
let lastRoom = null;
function place(room = lastRoom) {
  if (!ui || !room || !items) return;
  lastRoom = room;
  const wide = W >= H,
    low = H < 430,
    L = wide ? (view === 'home' ? homeL(W) : Math.min(780, W * 0.45)) : W,
    set = {},
    S = (id, x, y, r) => (set[id] = [x, y, r]),
    C = {};
  if (view === 'home') {
    const r = titleR(W, H),
      g = r * 2.06,
      cx = L / 2,
      y = wide ? H * (low ? 0.17 : 0.21) : r + 12;
    for (let i = 0; i < 10; i++)
      S('t' + i, cx + ((i % 5) - 2) * g, y + (i > 4 ? g * 0.98 : 0) + Math.sin(i * 2.4) * r * 0.12, r);
    if (wide) {
      const R = Math.min(r * 1.7, H * (low ? 0.19 : 0.15)),
        yb = y + g * 0.98 + r + R * (low ? 1.12 : 1.35);
      S('photo', cx - R * 0.75, yb, R);
      S('draw', cx + R * 1.12, yb + R * 0.2, R * 0.7);
    } else {
      const b = H - Math.min(230, H * 0.29),
        R = Math.min(74, H * 0.088);
      S('photo', cx - R * 0.72, b + R * 1.12, R);
      S('draw', cx + R * 1.12, b + R * 1.42, R * 0.68);
    }
  }
  if (view === 'edit') {
    const x0 = wide ? 0 : W / 2 - Math.min(W, 620) / 2,
      w = wide ? L : Math.min(W, 620),
      top = wide ? 0 : H - boxH(H),
      hh = wide ? H : H - top,
      u = Math.min(w / 9.5, hh / (wide ? (low ? 7.6 : 9) : 8)),
      y = (k) => (wide ? H * (low ? [0.22, 0.52, 0.82] : [0.27, 0.5, 0.74])[k] : top + u * [1.35, 3.85, 6.45][k]),
      c = x0 + w / 2 + u * 0.2;
    for (let i = 0; i < 3; i++) {
      S('d' + i, c + (i - 1.62) * u * 2.12, y(0), u * (api.detail === i ? 0.98 : 0.78));
      C['d' + i] = [c + (i - 1.62) * u * 2.12, y(0) + u * 1.08];
    }
    S('cut', c + u * 2.95, y(0), u * 0.92);
    C.cut = [c + u * 2.95, y(0) + u * 1.08];
    for (let i = 0; i < 5; i++) S('j' + i, c + (i - 2) * u * 1.62, y(1), u * (api.jacket === i ? 0.86 : 0.6));
    C.rim = [c, y(1) + u * 0.95];
    ui.style.setProperty('--cap', clamp(u * 0.31, 13, 20) + 'px');
    S('back', c - u * 2.75, y(2), u * 0.62);
    S('make', c, y(2), u * 1.2);
    const f = room.size * 0.98;
    S('out', room.cx + f * 0.52, room.cy + f * 0.94, clamp(u * 0.5, 16, 30));
    S('in', room.cx + f * 0.8, room.cy + f * 0.72, clamp(u * 0.5, 16, 30));
  }
  if (view === 'draw') {
    const w = wide ? L : Math.min(W, 620),
      c = wide ? L / 2 : W / 2,
      u = Math.min(w / 8.4, wide ? H / 7 : Math.min(215, H * 0.32) / 4.9),
      y0 = wide ? H * 0.34 : H - u * 3.75,
      y1 = wide ? H * 0.7 : H - u * 1.45;
    for (let i = 0; i < 4; i++) S('p' + i, c + (i - 1.5) * u * 1.95, y0, u * (api.pen === i ? 0.95 : 0.68));
    S('back', c - u * 2.75, y1, u * 0.62);
    S('make', c, y1, u * 1.2);
    S('clear', c + u * 2.75, y1, u * 0.8);
  }
  if (view === 'play') {
    S('back', 34, 34, 20);
    if (phase === 'wrap' && api.wrapped && api.canSend) {
      const r = Math.min(50, H * 0.085);
      S('send', wide ? W - r * 1.9 : W / 2, H - r * (wide ? 1.7 : 1.45), r);
    }
  }
  if (view === 'done') {
    const ids = ['again', 'other', 'save', 'wrap'],
      n = ids.length;
    if (wide && low) {
      const r = Math.min(38, H / (n * 2.3));
      ids.forEach((id, i) => S(id, i % 2 ? 172 : 100, (H * (i + 0.7)) / (n + 0.4), r * (i ? 1 : 1.15)));
    } else {
      const w = Math.min(W, 620),
        r = Math.min(w / (n * 2.35), 58, H * 0.075),
        y = H - r - (wide ? 34 : Math.min(56, H * 0.06));
      let x = W / 2 - (n * 2.2 * r) / 2 + r * 1.1;
      ids.forEach((id, i) => S(id, x + i * r * 2.2, y + (i % 2 ? -r * 0.3 : r * 0.05), r * (i ? 0.94 : 1.12)));
    }
    S('back', 34, 34, 20);
  }
  S('sound', W - 34, view === 'home' && !wide ? H - (W < 350 ? 64 : 34) : 34, 20);
  for (const it of order) {
    const s = set[it.id];
    if (s) {
      if (!it.want && it.r < 1) {
        it.x = s[0];
        it.y = s[1];
      }
      it.tx = s[0];
      it.ty = s[1];
      it.want = s[2];
      const r = Math.max(22, s[2] * 1.02);
      it.b.style.cssText = `left:${s[0] - r}px;top:${s[1] - r}px;width:${2 * r}px;height:${2 * r}px`;
    } else it.want = 0;
    it.b.hidden = !s;
  }
  for (const k in caps) {
    const c = C[k];
    caps[k].hidden = !c;
    if (c) caps[k].style.cssText = `left:${c[0]}px;top:${c[1]}px`;
  }
  note.hidden = view !== 'edit' || !note.textContent;
  note.style.cssText = `left:${room.cx}px;top:${wide ? H - 30 : 6}px`;
  const g = line.dataset.at === 'guide';
  line.hidden = !line.textContent;
  line.style.cssText =
    view === 'home'
      ? wide
        ? `left:${L / 2}px;top:${set.photo[1] + set.photo[2] * 1.22}px`
        : `left:${W / 2}px;bottom:14px`
      : view === 'edit' || view === 'draw'
        ? `left:${room.cx}px;top:${view === 'edit' && !wide ? 8 : 10}px`
        : `left:50%;bottom:${view === 'done' ? (wide && low ? 16 : Math.min(170, H * 0.25)) : phase === 'wrap' && !wide ? H * 0.27 : Math.max(40, H * 0.09)}px`;
  hand.style.left = (wide ? W * 0.5 : W * 0.5) + 'px';
  hand.style.top = H * 0.52 + 'px';
  at = null;
}
