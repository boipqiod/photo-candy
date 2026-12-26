/* Starts React Native Skia on this page's own canvas. In a browser it runs on CanvasKit, which is Skia itself,
   compiled for the web. Everything the page draws goes through the Skia object made here. */
import { JsiSkApi, getSharedWebGLContext } from '../vendor/react-native-skia.js';
export * from '../vendor/react-native-skia.js';

export async function startSkia(cv) {
  const gl = cv.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: true,
    powerPreference: 'high-performance',
  });
  if (!gl) return null;
  /* wait.js has been fetching the engine since the page opened, and counting the bytes. CanvasKit is handed that copy when it asks */
  const get = globalThis.fetch,
    mine = globalThis.skiaFile;
  globalThis.fetch = (u, ...a) =>
    mine && String(u).endsWith('canvaskit.wasm')
      ? mine.then(
          (b) => new Response(b, { headers: { 'content-type': 'application/wasm' } }),
          () => get(u, ...a),
        )
      : get(u, ...a);
  let CanvasKit;
  try {
    CanvasKit = await globalThis.CanvasKitInit({ locateFile: (f) => new URL('../vendor/' + f, import.meta.url).href });
  } finally {
    globalThis.fetch = get;
    delete globalThis.skiaFile;
  }
  /* the library would draw on a hidden canvas and copy every frame over. Handing it ours saves that copy */
  const was = globalThis.OffscreenCanvas;
  globalThis.OffscreenCanvas = function () {
    return cv;
  };
  let shared;
  try {
    shared = getSharedWebGLContext(CanvasKit);
  } finally {
    globalThis.OffscreenCanvas = was;
  }
  gl.drawingBufferColorSpace = 'srgb'; // the buttons' colours and the page around them are plain sRGB
  /* "The greater one wins" is Skia's blend mode Lighten. On WebGL Skia has to copy what is already there before every single shape
     drawn that way. A graphics chip can do it by itself: inside greatest(), adding (Plus) is turned into keeping the greater of the two */
  // Everything drawn before must have been flushed by then, or it would be blended that way, too.
  const equation = gl.blendEquation;
  let on = false;
  gl.blendEquation = (m) => equation.call(gl, on && m === gl.FUNC_ADD ? gl.MAX : m);
  const greatest = (draw) => {
    equation.call(gl, gl.MAX);
    on = true;
    try {
      return draw();
    } finally {
      on = false;
      equation.call(gl, gl.FUNC_ADD);
    }
  };
  return {
    Skia: JsiSkApi(CanvasKit),
    gl,
    greatest,
    screen(w, h) {
      shared.deleteScreens();
      cv.width = w;
      cv.height = h;
      return shared.acquireScreen(w, h);
    },
  };
}
