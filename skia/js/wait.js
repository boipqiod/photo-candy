/* While Skia is on its way (about 3 MB, the first time only): a candy that fills up with colour as the bytes arrive.
   A plain script, so that the download starts before anything else is read. skia.js picks up what it brings. */
window.skiaFile = (async () => {
  const all = 7159342,
    r = await fetch('vendor/canvaskit.wasm');
  if (!r.ok) throw new Error('canvaskit ' + r.status); // the size once unpacked, which is how the bytes arrive
  const show = (k) => document.getElementById('wait')?.style.setProperty('--k', Math.min(1, k));
  if (!r.body) return r.arrayBuffer();
  const bits = [],
    from = r.body.getReader();
  let n = 0;
  for (;;) {
    const { done, value } = await from.read();
    if (done) break;
    bits.push(value);
    n += value.length;
    show(n / all);
  }
  const whole = new Uint8Array(n);
  let at = 0;
  for (const b of bits) {
    whole.set(b, at);
    at += b.length;
  }
  return whole.buffer;
})();
window.skiaFile.catch(() => {});
/* if a part of the page never arrives, say so instead of waiting for ever */
addEventListener(
  'error',
  () => {
    const t = document.querySelector('#wait span');
    if (t) t.textContent = 'The candy could not be loaded. Please reload the page.';
  },
  true,
);
