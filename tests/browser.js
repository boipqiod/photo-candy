// Opens a headless Chrome that draws WebGL in software, so the tests run on a machine without a graphics chip.
const puppeteer = require('puppeteer');

const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
if (process.getuid?.() === 0) args.push('--no-sandbox');

exports.open = async (w = 390, h = 844, dpr = 1) => {
  const b = await puppeteer.launch({ args, headless: 'shell', protocolTimeout: 600000 });
  const p = await b.newPage();
  await p.setViewport({ width: w, height: h, deviceScaleFactor: dpr });
  p.on('console', (m) => console.log('[page]', m.text().slice(0, 400)));
  p.on('pageerror', (e) => console.log('[err]', String(e.stack || e).slice(0, 700)));
  return { b, p };
};
