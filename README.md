# Photo Candy

Put in a photo and it becomes the picture inside a stick of handmade rock candy. Pull it, chop it, watch the slices tumble into a tray, and wrap one up for a friend.

![A photo of a cat, the candy log made from it, and the slices in the tray](docs/hero.webp)

The same toy is here twice. It plays the same in both, but everything you see is drawn in a different way:

- **[`webgl`](webgl)** draws the scene with hand-written WebGL2 and GLSL, without a graphics library.
- **[`skia`](skia)** draws the scene with [React Native Skia](https://www.npmjs.com/package/react-native-skia), in the browser, with shaders in SkSL.

There is nothing to build and no server side. The photo is processed in the browser and is never uploaded.

## Try it

You need [Node](https://nodejs.org) 22.12 or newer, or any other static file server. Opening `index.html` straight from the disk does not work, because browsers do not load modules and workers from `file://`.

```sh
node tools/serve.mjs
```

It prints one address for each version. Without Node, `python3 -m http.server` in this folder does the same: open `/webgl/` or `/skia/`. Each folder also works on its own, so you can put either one on any static host.

The browser needs WebGL2, in both versions. The tests run in Chrome only.

**How to play:** add a photo or draw something, and press Make. Swipe to stretch the candy. Hold to pull the candy forward and let go to chop: a tap cuts a thin slice, a long hold cuts a long piece. Mouse, touch and the space bar all work, and photos can be dropped or pasted in. M turns the sound off and on.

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

In a software renderer, a frame takes about the same time in both while the candy is being pulled. That says little about real graphics chips, and the two have not been compared on real phones or tablets. To see how either runs on your device, add `#speed` to the address or press F.

Three things kept Skia from being slow in the browser:

- A bent outline would be filled in by the processor, so the scene is built from simple convex shapes, and the true outline comes from a mask ([`scene.js`](skia/js/scene.js)).
- The Lighten blend mode copies the picture before every shape. Where the nearest thing has to win, the graphics chip compares the values itself ([`skia.js`](skia/js/skia.js), `greatest`).
- Shaders are finished the first time they draw, so one of everything is drawn while the page loads ([`scene.js`](skia/js/scene.js), `warm`).

In the Skia version, Skia draws the whole 3D scene: candy, table, tray, knife, wrapper, crumbs, shadows, blur and the candy buttons. The captions, the loading screen and the small hints around the scene are HTML and CSS. So are the invisible buttons on top of the candy ones, which make them work with a keyboard and a screen reader.

Outside the drawing, the two are nearly the same: photo, cut-out, physics, sound, links and the rules of the game are shared files, and only `core.js` and `rope.js` differ in a few lines. The shared files are kept as two identical copies, so that each folder runs alone and a change to one version cannot break the other. `tests/same.mjs` checks that the copies stay identical.

## How it works

1. **Find the subject.** U²-Net, a small neural network, cuts the subject out of its background in a worker ([`cutout-worker.js`](webgl/js/cutout-worker.js)).
2. **Turn it into candy.** A Kuwahara filter flattens the photo, k-means in the OKLab colour space brings it down to a few sugar colours, and dark lines go round the shapes ([`candify.js`](webgl/js/candify.js)).
3. **Draw it.** The candy shader follows the bent line of sight into the sugar, so the picture sits inside the candy and not on its surface ([`shaders.js`](webgl/js/shaders.js), [`sksl.js`](skia/js/sksl.js)).
4. **Pull and chop.** The rope keeps its volume while it gets longer and thinner ([`rope.js`](webgl/js/rope.js)). The cut slices are rigid bodies in a physics engine ([`physics.js`](webgl/js/physics.js)).
5. **Make it sound.** There are no recordings. Every sound is calculated in the browser and played along with the movement ([`tones.js`](webgl/js/tones.js), [`sound.js`](webgl/js/sound.js)).
6. **Send it.** Press Wrap, then Send. The candy picture, not the photo, is packed into the link itself, so sharing needs no server ([`link.js`](webgl/js/link.js)). Saving and sending are switched off when the page is embedded in another one.

### Libraries

| Library | What it does here |
| --- | --- |
| [Rapier](https://rapier.rs) | Physics: slices falling, bumping and settling in the tray |
| [TensorFlow.js](https://github.com/tensorflow/tfjs), WebAssembly backend | Runs the cut-out network |
| [U²-Net](https://github.com/xuebinqin/U-2-Net), small model | Finds the subject of the photo |
| [React Native Skia](https://www.npmjs.com/package/react-native-skia) and [CanvasKit](https://www.npmjs.com/package/canvaskit-wasm) | The 3D scene in the `skia` version |

They are all in the repository, in the `vendor` and `model` folders.

## Tests

```sh
npm install
npm test
```

The tests play both pages in a headless Chrome from the first tap to the last slice, on phone, tablet and computer sizes, by touch, mouse and keyboard. They also cover broken files, a lost graphics context, the sound, the wrapper and the links. `node tests/run.mjs 3` plays three rounds, and `node tests/run.mjs 1 skia touch` only one part. Everything is drawn in software, so a round takes a while.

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
