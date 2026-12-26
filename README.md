# Photo Candy

Drop in a photo and it ends up inside a stick of handmade rock candy. You can pull it, chop it, watch the slices drop into a tray, and wrap one up for a friend.

![A photo of a cat, the candy log made from it, and the slices in the tray](docs/hero.webp)

I built it twice. Both play the same, but they draw things differently:

- **[`webgl`](webgl)**: plain WebGL2 and GLSL, no graphics library.
- **[`skia`](skia)**: [React Native Skia](https://www.npmjs.com/package/react-native-skia) running in the browser, with SkSL shaders.

No build step, no server. Your photo stays in the browser and is never uploaded.

## Try it

You need [Node](https://nodejs.org) 22.12 or newer:

```sh
node tools/serve.mjs
```

It prints a URL for each version. No Node? Run `python3 -m http.server` here and open `/webgl/` or `/skia/`. Any static host works too, and each folder runs on its own. Just don't open `index.html` straight from disk, since browsers won't load modules or workers over `file://`.

You'll need a browser with WebGL2 for either version. I only run the tests in Chrome.

**How to play:** add a photo (or draw something) and press Make. Swipe to stretch the candy. Hold to pull it forward, then let go to chop. A tap gives you a thin slice, a long hold gives you a long piece. Mouse, touch and space bar all work, you can drag in or paste a photo, and M toggles sound.

## Two versions, side by side

![The same moment in both versions, WebGL2 on the left and Skia on the right](docs/side-by-side.webp)

| | `webgl` | `skia` |
| --- | --- | --- |
| Draws with | WebGL2, called directly | React Native Skia on CanvasKit, which is Skia compiled to WebAssembly |
| Shaders | GLSL, [`js/shaders.js`](webgl/js/shaders.js) | SkSL, [`js/sksl.js`](skia/js/sksl.js) |
| Shapes | Triangle meshes, turned into place by vertex shaders | An outline as a Skia path. For every pixel inside it, the shader works out where the line of sight meets the candy |
| Depth | The depth buffer | Skia has no depth buffer. Distance is packed into three colour channels, and blending keeps the nearest |
| Wrapper and crumbs | Meshes | Skia vertices |
| Extra download at the start | None | About 3 MB with gzip (7.4 MB without), nearly all of it CanvasKit |

With software rendering, both take about the same time per frame while you're pulling. That doesn't tell you much about real GPUs, and I haven't compared them on actual phones or tablets. To check your own device, add `#speed` to the URL or press F.

Three things stopped Skia from being slow in the browser:

- Skia fills a bent outline on the CPU. So the scene is built from simple convex shapes, and a mask gives the real outline ([`scene.js`](skia/js/scene.js)).
- The Lighten blend mode copies the whole picture before every shape. Where the nearest thing has to win, I let the GPU compare the values itself ([`skia.js`](skia/js/skia.js), `greatest`).
- Shaders only finish compiling on their first draw, so the loading screen draws one of everything up front ([`scene.js`](skia/js/scene.js), `warm`).

In the Skia version, the whole 3D scene is Skia: candy, table, tray, knife, wrapper, crumbs, shadows, blur and the candy buttons. Captions, the loading screen and the little hints are HTML and CSS. There are also invisible HTML buttons over the candy ones, so keyboards and screen readers work.

Apart from drawing, the two are almost the same code. Photo handling, cut-out, physics, sound, links and game rules are shared, with only a few lines different in `core.js` and `rope.js`. The shared files are actually two identical copies. That way each folder runs alone and changing one version can't break the other, and `tests/same.mjs` makes sure the copies don't drift.

## How it works

1. **Find the subject.** A small neural network (U²-Net) cuts it out of the background in a worker ([`cutout-worker.js`](webgl/js/cutout-worker.js)).
2. **Turn it into candy.** A Kuwahara filter flattens the photo, k-means in OKLab reduces it to a few sugar colours, and the shapes get dark outlines ([`candify.js`](webgl/js/candify.js)).
3. **Draw it.** The shader follows the line of sight as it bends into the sugar, so the picture looks like it's inside the candy, not stuck on top ([`shaders.js`](webgl/js/shaders.js), [`sksl.js`](skia/js/sksl.js)).
4. **Pull and chop.** The rope keeps its volume, so it gets thinner as it gets longer ([`rope.js`](webgl/js/rope.js)). Cut slices become rigid bodies in a physics engine ([`physics.js`](webgl/js/physics.js)).
5. **Sound.** No audio files. Every sound is generated in the browser and timed to the movement ([`tones.js`](webgl/js/tones.js), [`sound.js`](webgl/js/sound.js)).
6. **Share.** Press Wrap, then Send. The link itself holds the candy picture (not your photo), so there's no server involved ([`link.js`](webgl/js/link.js)). Saving and sending are turned off if the page is embedded in another one.

### Libraries

| Library | What it does here |
| --- | --- |
| [Rapier](https://rapier.rs) | Physics: slices falling, bumping and settling in the tray |
| [TensorFlow.js](https://github.com/tensorflow/tfjs), WebAssembly backend | Runs the cut-out network |
| [U²-Net](https://github.com/xuebinqin/U-2-Net), small model | Finds the subject of the photo |
| [React Native Skia](https://www.npmjs.com/package/react-native-skia) and [CanvasKit](https://www.npmjs.com/package/canvaskit-wasm) | The 3D scene in the `skia` version |

Everything is checked into the repo, under `vendor` and `model`.

## Tests

```sh
npm install
npm test
```

The tests play through both pages in headless Chrome, from the first tap to the last slice, at phone, tablet and desktop sizes, with touch, mouse and keyboard. They also cover broken files, a lost graphics context, sound, the wrapper and links.

`node tests/run.mjs 3` runs three rounds, and `node tests/run.mjs 1 skia touch` runs just one part. It all renders in software, so a round takes a while.

## Folders

| | |
| --- | --- |
| `webgl`, `skia` | The two pages, each complete in itself |
| `tests` | The tests and their sample photos |
| `tools/serve.mjs` | A small server for trying the pages |
| `tools/convert_u2netp.py` | Turns the U²-Net model into the files in `model`. Needs numpy, onnx and onnxruntime. Copy the result to the other version too |
| `tools/skia-bundle` | Rebuilds `skia/vendor/react-native-skia.js` from the npm package |

## Licences

The libraries, the model, the fonts and the sample photos keep their own licences: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
