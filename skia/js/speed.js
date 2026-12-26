/* A small readout of how smoothly the page runs on this device. Off unless asked for: add #speed to the
   address, or press F. Copy gives plain text to send on. Nothing is sent by the page itself. */
export function createMeter(box, about) {
  const el = document.createElement('div');
  el.className = 'speed';
  const pre = document.createElement('pre'),
    b = document.createElement('button');
  b.type = 'button';
  b.textContent = 'Copy';
  el.append(pre, b);
  box.append(el);
  const parts = {},
    order = ['home', 'edit', 'draw', 'wrap', 'log', 'pull', 'chop', 'settle', 'hero', 'tray'];
  let shown = 0,
    before = 0;
  const text = () =>
    order
      .filter((k) => parts[k])
      .map((k) => {
        const p = parts[k],
          g = p.gaps.slice().sort((x, y) => x - y);
        return `${k.padEnd(6)} ${(1000 / (p.sum / p.n)).toFixed(0).padStart(3)} fps  slowest ${(g[Math.min(g.length - 1, (g.length * 0.95) | 0)] || 0).toFixed(0)}/${p.worst.toFixed(0)} ms  script ${(p.js / p.n).toFixed(1)}  dots ${p.dots.toFixed(2)}`;
      })
      .join('\n') +
    '\n' +
    about();
  b.onclick = async () => {
    try {
      await navigator.clipboard.writeText(text());
      b.textContent = 'Copied';
    } catch {
      const r = document.createRange();
      r.selectNodeContents(pre);
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(r);
      b.textContent = 'Select and copy';
    }
    setTimeout(() => (b.textContent = 'Copy'), 1500);
  };
  return {
    el,
    frame(now, ms, js, where, dots) {
      if (ms > 0 && before && now - before < 1000) {
        const p = parts[where] || (parts[where] = { n: 0, sum: 0, worst: 0, js: 0, gaps: [] });
        p.n++;
        p.sum += ms;
        p.js += js;
        p.dots = dots;
        p.worst = Math.max(p.worst, ms);
        p.gaps.push(ms);
        if (p.gaps.length > 600) p.gaps.shift();
      }
      before = now;
      if (now - shown > 500) {
        shown = now;
        pre.textContent = text();
      }
    },
  };
}
