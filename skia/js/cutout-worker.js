/* Finds the main subject of a picture, on the device. Runs U^2-Net (small) on
   TensorFlow.js' WASM backend, in a worker so that the page never freezes.
   in:  {id, rgba: Uint8ClampedArray of 320x320x4}
   out: {id, mask: Uint8Array of 320x320} | {id, error} | {progress: 0..1} */
importScripts('../vendor/tf-core.min.js', '../vendor/tf-backend-wasm.min.js');

/* 16-bit to 32-bit floats */
function half(h) {
  const f = new Float32Array(h.length);
  for (let i = 0; i < h.length; i++) {
    const e = (h[i] >> 10) & 31,
      m = h[i] & 1023;
    f[i] = (h[i] & 32768 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -24 * m);
  }
  return f;
}

let ready = null;
function load() {
  return (ready ||= (async () => {
    tf.env().set('WASM_HAS_MULTITHREAD_SUPPORT', false); // needs special server headers, so never rely on it
    tf.wasm.setWasmPaths(new URL('../vendor/', self.location).href);
    await tf.setBackend('wasm');
    await tf.ready();
    const get = async (f) => {
      const r = await fetch('../model/' + f);
      if (!r.ok) throw new Error(f + ' ' + r.status);
      return r;
    };
    const net = await (await get('u2netp.json')).json();
    const buf = await (await get('u2netp.bin')).arrayBuffer();
    const weights = net.steps.map((s) => {
      if (s[0] !== 'conv') return null;
      const shape = s[3],
        n = shape[0] * shape[1] * shape[2] * shape[3];
      return [
        tf.tensor4d(half(new Uint16Array(buf, s[5], n)), shape),
        tf.tensor1d(new Float32Array(buf, s[6], shape[3]).slice()),
      ];
    });
    return { net, weights };
  })());
}

function run({ net, weights }, rgba) {
  return tf.tidy(() => {
    const N = net.size,
      x = new Float32Array(N * N * 3),
      mean = [0.485, 0.456, 0.406],
      std = [0.229, 0.224, 0.225];
    let top = 1;
    for (let i = 0; i < rgba.length; i++) if (i % 4 < 3 && rgba[i] > top) top = rgba[i];
    for (let i = 0; i < N * N; i++)
      for (let c = 0; c < 3; c++) x[i * 3 + c] = (rgba[i * 4 + c] / top - mean[c]) / std[c];
    // a value is freed right after the last step that reads it
    const last = [];
    net.steps.forEach((s, i) => {
      const from = s[0] === 'cat' ? s[1] : s[0] === 'add' ? [s[1], s[2]] : [s[1]];
      from.forEach((f) => (last[f] = i));
    });
    last[net.output] = Infinity;
    const v = [];
    v[net.input] = tf.tensor4d(x, [1, N, N, 3]);
    net.steps.forEach((s, i) => {
      const [op, a, b] = s;
      let from = [a];
      if (op === 'conv') {
        const c = tf.conv2d(v[a], weights[i][0], 1, 'same', 'NHWC', s[4]);
        v[b] = tf.add(c, weights[i][1]);
        c.dispose();
      } else if (op === 'relu') v[b] = tf.relu(v[a]);
      else if (op === 'sigmoid') v[b] = tf.sigmoid(v[a]);
      else if (op === 'pool') v[b] = tf.maxPool(v[a], 2, 2, 'same');
      else if (op === 'up') v[b] = tf.image.resizeBilinear(v[a], [s[3], s[3]], false, true);
      else if (op === 'add') {
        v[s[3]] = tf.add(v[a], v[b]);
        from = [a, b];
      } else if (op === 'cat') {
        v[b] = tf.concat(
          a.map((k) => v[k]),
          3,
        );
        from = a;
      }
      from.forEach((f) => {
        if (last[f] === i && v[f]) {
          v[f].dispose();
          v[f] = null;
        }
      });
      if (i % 25 === 0) postMessage({ progress: i / net.steps.length });
    });
    return v[net.output].dataSync();
  });
}

onmessage = async ({ data }) => {
  try {
    const net = await load();
    const out = run(net, data.rgba);
    let lo = 1,
      hi = 0;
    for (const a of out) {
      if (a < lo) lo = a;
      if (a > hi) hi = a;
    }
    const mask = new Uint8Array(out.length);
    for (let i = 0; i < out.length; i++) mask[i] = ((out[i] - lo) / (hi - lo + 1e-6)) * 255;
    postMessage({ id: data.id, mask, peak: hi }, [mask.buffer]);
  } catch (e) {
    ready = null;
    postMessage({ id: data.id, error: String((e && e.message) || e) });
  }
};
