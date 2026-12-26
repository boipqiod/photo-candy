# Third-party notices

Photo Candy ships with the work of others. The licence texts, and a copy of this file, are in the `licenses` and `fonts` folders of each version, so that `webgl` and `skia` stay complete when they are copied on their own. File names below are inside those two folders.

## In both versions

| What | Version | Licence | Copyright | Files |
| --- | --- | --- | --- | --- |
| [Rapier](https://github.com/dimforge/rapier.js) (`@dimforge/rapier3d-compat`) | 0.14.0 | Apache-2.0 | 2020 Dimforge EURL | `vendor/rapier.es.js`, unchanged |
| [TensorFlow.js](https://github.com/tensorflow/tfjs) core and WebAssembly backend | 4.22.0 | Apache-2.0 | 2024 Google LLC | `vendor/tf-core.min.js`, `vendor/tf-backend-wasm.min.js`, `vendor/tfjs-backend-wasm*.wasm`, unchanged |
| [XNNPACK](https://github.com/google/XNNPACK), inside the TensorFlow.js WebAssembly files | | BSD 3-Clause | Facebook, Inc. and its affiliates, 2019 Google LLC | see above |
| [seedrandom](https://github.com/davidbau/seedrandom), inside `tf-core.min.js` | 3.0.5 | MIT | 2019 David Bau | see above |
| [long.js](https://github.com/dcodeIO/long.js), inside `tf-core.min.js` | 4.0.0 | Apache-2.0 | Daniel Wirtz | see above |
| [U²-Net](https://github.com/xuebinqin/U-2-Net), the small model (`u2netp`) | | Apache-2.0 | the U²-Net authors: Xuebin Qin, Zichen Zhang, Chenyang Huang, Masood Dehghan, Osmar R. Zaiane, Martin Jagersand | `model/u2netp.bin`, `model/u2netp.json`. **Changed:** converted from ONNX to 16-bit floats and a list of steps by `tools/convert_u2netp.py` |
| [Bagel Fat One](https://github.com/JAMO-TYPEFACE/BagelFat) | | SIL OFL 1.1 | 2022 The Bagel Fat Project Authors | `fonts/bagel.woff2` |
| [Figtree](https://github.com/erikdkennedy/figtree) | | SIL OFL 1.1 | 2022 The Figtree Project Authors | `fonts/figtree.woff2` |

Texts: `licenses/Apache-2.0.txt`, `licenses/xnnpack-BSD.txt`, `licenses/seedrandom-MIT.txt`, `fonts/Bagel-OFL.txt`, `fonts/Figtree-OFL.txt`.

## In the Skia version only

| What | Version | Licence | Copyright | Files |
| --- | --- | --- | --- | --- |
| [React Native Skia](https://www.npmjs.com/package/react-native-skia) (`react-native-skia`) | 3.15.1 | MIT | 2026-present William Candillon, 2021-2026 Shopify Inc. | `vendor/react-native-skia.js`, its web part bundled by `tools/skia-bundle`, code unchanged |
| [CanvasKit](https://www.npmjs.com/package/canvaskit-wasm), which is [Skia](https://skia.org) for the web | 0.41.1 | BSD 3-Clause | 2011 Google Inc. | `vendor/canvaskit.js`, `vendor/canvaskit.wasm`, unchanged |
| FreeType, HarfBuzz, ICU, libjpeg-turbo, libpng, libwebp, zlib, Wuffs, inside `canvaskit.wasm` | | their own | see the text | see above |

Texts: `licenses/react-native-skia-MIT.txt`, `licenses/canvaskit-skia-BSD.txt`, `licenses/canvaskit-third-party.txt`.

Portions of this software are copyright The FreeType Project (www.freetype.org). All rights reserved.
This software is based in part on the work of the Independent JPEG Group.

## Pictures

| What | Licence | Files |
| --- | --- | --- |
| Chelsea the cat, by Stefan van der Walt, from the [scikit-image](https://scikit-image.org) sample pictures | CC0 | `tests/photos/cat.jpg`, and the candy in the README pictures |
| Coffee cup, by Rachel Michetti, from the scikit-image sample pictures | CC0 | `tests/photos/coffee.jpg` |

`tests/photos/star.png` was drawn for the tests.
