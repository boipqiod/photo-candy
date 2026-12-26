// node_modules/react-native-skia/lib/module/skia/types/Errors.js
function _defineProperty(e, r, t) {
  return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: true, configurable: true, writable: true }) : e[r] = t, e;
}
function _toPropertyKey(t) {
  var i = _toPrimitive(t, "string");
  return "symbol" == typeof i ? i : i + "";
}
function _toPrimitive(t, r) {
  if ("object" != typeof t || !t) return t;
  var e = t[Symbol.toPrimitive];
  if (void 0 !== e) {
    var i = e.call(t, r || "default");
    if ("object" != typeof i) return i;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  return ("string" === r ? String : Number)(t);
}
var SkiaErrorBrand = "__rnskiaError";
var SkiaError = class extends Error {
  constructor(message, name = "SkiaError") {
    super(message);
    this.name = name;
    Object.defineProperty(this, SkiaErrorBrand, {
      value: true
    });
    Object.setPrototypeOf(this, new.target.prototype);
  }
};
var SkiaDecodeError = class extends SkiaError {
  constructor(message, format) {
    super(message, "SkiaDecodeError");
    _defineProperty(this, "format", void 0);
    this.format = format;
  }
};
var SkSLCompilationError = class extends SkiaError {
  constructor(message, messages) {
    super(message, "SkSLCompilationError");
    _defineProperty(this, "messages", void 0);
    this.messages = messages;
  }
};
var SkiaValidationError = class extends SkiaError {
  constructor(message) {
    super(message, "SkiaValidationError");
  }
};
var SkiaOutOfMemoryError = class extends SkiaError {
  constructor(message) {
    super(message, "SkiaOutOfMemoryError");
  }
};
var SkiaSurfaceUnavailableError = class extends SkiaError {
  constructor(message, context) {
    super(message, "SkiaSurfaceUnavailableError");
    _defineProperty(this, "context", void 0);
    this.context = context;
  }
};
var SkiaInternalError = class extends SkiaError {
  constructor(message) {
    super(message, "SkiaInternalError");
  }
};

// node_modules/react-native-skia/lib/module/skia/web/Host.js
function _defineProperty2(e, r, t) {
  return (r = _toPropertyKey2(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: true, configurable: true, writable: true }) : e[r] = t, e;
}
function _toPropertyKey2(t) {
  var i = _toPrimitive2(t, "string");
  return "symbol" == typeof i ? i : i + "";
}
function _toPrimitive2(t, r) {
  if ("object" != typeof t || !t) return t;
  var e = t[Symbol.toPrimitive];
  if (void 0 !== e) {
    var i = e.call(t, r || "default");
    if ("object" != typeof i) return i;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  return ("string" === r ? String : Number)(t);
}
var throwNotImplementedOnRNWeb = () => {
  if (typeof jest !== "undefined") {
    return jest.fn();
  }
  throw new SkiaError("Not implemented on React Native Web", "NotSupportedError");
};
var Host = class {
  constructor(CanvasKit) {
    _defineProperty2(this, "CanvasKit", void 0);
    this.CanvasKit = CanvasKit;
    Object.defineProperty(this, "CanvasKit", {
      enumerable: false
    });
  }
};
var BaseHostObject = class extends Host {
  constructor(CanvasKit, ref, typename) {
    super(CanvasKit);
    _defineProperty2(this, "__typename__", void 0);
    _defineProperty2(this, "ref", void 0);
    this.ref = ref;
    this.__typename__ = typename;
  }
  dispose() {
    this[Symbol.dispose]();
  }
  [Symbol.dispose]() {
    if (this.ref !== null && typeof this.ref === "object" && "delete" in this.ref && typeof this.ref.delete === "function") {
      const ref = this.ref;
      if (typeof ref.isDeleted === "function" && ref.isDeleted()) {
        return;
      }
      this.ref.delete();
    }
  }
};
var HostObject = class extends BaseHostObject {
  static fromValue(value) {
    return value.ref;
  }
};
var getEnum = (CanvasKit, name, v) => {
  const e = CanvasKit[name];
  if (typeof e !== "function") {
    throw new Error(`${name} is not an number`);
  }
  const result = Object.values(e).find((entry) => entry !== null && typeof entry === "object" && "value" in entry && entry.value === v);
  if (!result) {
    throw new Error(`Enum ${name} does not have value ${v} on React Native Web`);
  }
  return result;
};
var optEnum = (CanvasKit, name, v) => {
  return v === void 0 ? void 0 : getEnum(CanvasKit, name, v);
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkPoint.js
var JsiSkPoint = class _JsiSkPoint extends BaseHostObject {
  static fromValue(point) {
    if (point instanceof _JsiSkPoint) {
      return point.ref;
    }
    return new Float32Array([point.x, point.y]);
  }
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "Point");
  }
  equals(other) {
    return this.ref.every((value, i) => value === other.ref[i]);
  }
  get x() {
    return this.ref[0];
  }
  get y() {
    return this.ref[1];
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkColorFilter.js
var JsiSkColorFilter = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "ColorFilter");
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkImageFilter.js
var JsiSkImageFilter = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "ImageFilter");
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkMaskFilter.js
var JsiSkMaskFilter = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "MaskFilter");
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkPathEffect.js
var JsiSkPathEffect = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "PathEffect");
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkShader.js
var JsiSkShader = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "Shader");
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkPaint.js
var kBlendModePlusDarker = 1001;
var kBlendModePlusLighter = 1002;
var plusDarkerSkSL = `
    vec4 main(vec4 src, vec4 dst) {
        float outAlpha = min(1.0, src.a + dst.a);
        vec3 c = max(vec3(0.0), outAlpha - ((dst.a - dst.rgb) + (src.a - src.rgb)));
        return vec4(c, outAlpha);
    }
`;
var blenderCache = /* @__PURE__ */ new WeakMap();
var getBlenderCache = (ck) => {
  let cache = blenderCache.get(ck);
  if (!cache) {
    cache = {
      plusDarker: null
    };
    blenderCache.set(ck, cache);
  }
  return cache;
};
var JsiSkPaint = class _JsiSkPaint extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "Paint");
  }
  copy() {
    return new _JsiSkPaint(this.CanvasKit, this.ref.copy());
  }
  assign(paint) {
    const previous = this.ref;
    this.ref = paint.ref.copy();
    previous.delete();
  }
  reset() {
    const previous = this.ref;
    this.ref = new this.CanvasKit.Paint();
    previous.delete();
  }
  getAlphaf() {
    return this.getColor()[3];
  }
  getColor() {
    return this.ref.getColor();
  }
  getStrokeCap() {
    return this.ref.getStrokeCap().value;
  }
  getStrokeJoin() {
    return this.ref.getStrokeJoin().value;
  }
  getStrokeMiter() {
    return this.ref.getStrokeMiter();
  }
  getStrokeWidth() {
    return this.ref.getStrokeWidth();
  }
  setAlphaf(alpha) {
    this.ref.setAlphaf(alpha);
  }
  setAntiAlias(aa) {
    this.ref.setAntiAlias(aa);
  }
  setDither(dither) {
    this.ref.setDither(dither);
  }
  setBlendMode(blendMode) {
    if (blendMode === kBlendModePlusDarker) {
      const cache = getBlenderCache(this.CanvasKit);
      if (!cache.plusDarker) {
        const effect = this.CanvasKit.RuntimeEffect.MakeForBlender(plusDarkerSkSL);
        if (effect) {
          cache.plusDarker = effect.makeBlender([]);
        }
      }
      if (cache.plusDarker) {
        this.ref.setBlender(cache.plusDarker);
      }
    } else if (blendMode === kBlendModePlusLighter) {
      this.ref.setBlendMode(this.CanvasKit.BlendMode.Plus);
    } else {
      this.ref.setBlendMode(getEnum(this.CanvasKit, "BlendMode", blendMode));
    }
  }
  setColor(color) {
    this.ref.setColor(color);
  }
  setColorFilter(filter) {
    this.ref.setColorFilter(filter ? JsiSkColorFilter.fromValue(filter) : null);
  }
  setImageFilter(filter) {
    this.ref.setImageFilter(filter ? JsiSkImageFilter.fromValue(filter) : null);
  }
  setMaskFilter(filter) {
    this.ref.setMaskFilter(filter ? JsiSkMaskFilter.fromValue(filter) : null);
  }
  setPathEffect(effect) {
    this.ref.setPathEffect(effect ? JsiSkPathEffect.fromValue(effect) : null);
  }
  setShader(shader) {
    this.ref.setShader(shader ? JsiSkShader.fromValue(shader) : null);
  }
  setStrokeCap(cap) {
    this.ref.setStrokeCap(getEnum(this.CanvasKit, "StrokeCap", cap));
  }
  setStrokeJoin(join) {
    this.ref.setStrokeJoin(getEnum(this.CanvasKit, "StrokeJoin", join));
  }
  setStrokeMiter(limit) {
    this.ref.setStrokeMiter(limit);
  }
  setStrokeWidth(width) {
    this.ref.setStrokeWidth(width);
  }
  setStyle(style) {
    this.ref.setStyle({
      value: style
    });
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkRect.js
function _defineProperty3(e, r, t) {
  return (r = _toPropertyKey3(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: true, configurable: true, writable: true }) : e[r] = t, e;
}
function _toPropertyKey3(t) {
  var i = _toPrimitive3(t, "string");
  return "symbol" == typeof i ? i : i + "";
}
function _toPrimitive3(t, r) {
  if ("object" != typeof t || !t) return t;
  var e = t[Symbol.toPrimitive];
  if (void 0 !== e) {
    var i = e.call(t, r || "default");
    if ("object" != typeof i) return i;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  return ("string" === r ? String : Number)(t);
}
var JsiSkRect = class _JsiSkRect extends BaseHostObject {
  static fromValue(CanvasKit, rect) {
    if (rect instanceof _JsiSkRect) {
      return rect.ref;
    }
    return CanvasKit.XYWHRect(rect.x, rect.y, rect.width, rect.height);
  }
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "Rect");
    _defineProperty3(this, "isMutated", false);
  }
  setXYWH(x, y, width, height) {
    this.isMutated = true;
    this.ref[0] = x;
    this.ref[1] = y;
    this.ref[2] = x + width;
    this.ref[3] = y + height;
  }
  // A rect that was ever changed in place equals nothing (see NodeProps.ts).
  equals(other) {
    return !this.isMutated && !other.isMutated && this.ref.every((value, i) => value === other.ref[i]);
  }
  get x() {
    return this.ref[0];
  }
  get y() {
    return this.ref[1];
  }
  get width() {
    return this.ref[2] - this.ref[0];
  }
  get height() {
    return this.ref[3] - this.ref[1];
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkColor.js
var alphaf = (c) => (c >> 24 & 255) / 255;
var red = (c) => c >> 16 & 255;
var green = (c) => c >> 8 & 255;
var blue = (c) => c & 255;
var CSSColorTable = {
  transparent: Float32Array.of(0, 0, 0, 0),
  aliceblue: Float32Array.of(240, 248, 255, 1),
  antiquewhite: Float32Array.of(250, 235, 215, 1),
  aqua: Float32Array.of(0, 255, 255, 1),
  aquamarine: Float32Array.of(127, 255, 212, 1),
  azure: Float32Array.of(240, 255, 255, 1),
  beige: Float32Array.of(245, 245, 220, 1),
  bisque: Float32Array.of(255, 228, 196, 1),
  black: Float32Array.of(0, 0, 0, 1),
  blanchedalmond: Float32Array.of(255, 235, 205, 1),
  blue: Float32Array.of(0, 0, 255, 1),
  blueviolet: Float32Array.of(138, 43, 226, 1),
  brown: Float32Array.of(165, 42, 42, 1),
  burlywood: Float32Array.of(222, 184, 135, 1),
  cadetblue: Float32Array.of(95, 158, 160, 1),
  chartreuse: Float32Array.of(127, 255, 0, 1),
  chocolate: Float32Array.of(210, 105, 30, 1),
  coral: Float32Array.of(255, 127, 80, 1),
  cornflowerblue: Float32Array.of(100, 149, 237, 1),
  cornsilk: Float32Array.of(255, 248, 220, 1),
  crimson: Float32Array.of(220, 20, 60, 1),
  cyan: Float32Array.of(0, 255, 255, 1),
  darkblue: Float32Array.of(0, 0, 139, 1),
  darkcyan: Float32Array.of(0, 139, 139, 1),
  darkgoldenrod: Float32Array.of(184, 134, 11, 1),
  darkgray: Float32Array.of(169, 169, 169, 1),
  darkgreen: Float32Array.of(0, 100, 0, 1),
  darkgrey: Float32Array.of(169, 169, 169, 1),
  darkkhaki: Float32Array.of(189, 183, 107, 1),
  darkmagenta: Float32Array.of(139, 0, 139, 1),
  darkolivegreen: Float32Array.of(85, 107, 47, 1),
  darkorange: Float32Array.of(255, 140, 0, 1),
  darkorchid: Float32Array.of(153, 50, 204, 1),
  darkred: Float32Array.of(139, 0, 0, 1),
  darksalmon: Float32Array.of(233, 150, 122, 1),
  darkseagreen: Float32Array.of(143, 188, 143, 1),
  darkslateblue: Float32Array.of(72, 61, 139, 1),
  darkslategray: Float32Array.of(47, 79, 79, 1),
  darkslategrey: Float32Array.of(47, 79, 79, 1),
  darkturquoise: Float32Array.of(0, 206, 209, 1),
  darkviolet: Float32Array.of(148, 0, 211, 1),
  deeppink: Float32Array.of(255, 20, 147, 1),
  deepskyblue: Float32Array.of(0, 191, 255, 1),
  dimgray: Float32Array.of(105, 105, 105, 1),
  dimgrey: Float32Array.of(105, 105, 105, 1),
  dodgerblue: Float32Array.of(30, 144, 255, 1),
  firebrick: Float32Array.of(178, 34, 34, 1),
  floralwhite: Float32Array.of(255, 250, 240, 1),
  forestgreen: Float32Array.of(34, 139, 34, 1),
  fuchsia: Float32Array.of(255, 0, 255, 1),
  gainsboro: Float32Array.of(220, 220, 220, 1),
  ghostwhite: Float32Array.of(248, 248, 255, 1),
  gold: Float32Array.of(255, 215, 0, 1),
  goldenrod: Float32Array.of(218, 165, 32, 1),
  gray: Float32Array.of(128, 128, 128, 1),
  green: Float32Array.of(0, 128, 0, 1),
  greenyellow: Float32Array.of(173, 255, 47, 1),
  grey: Float32Array.of(128, 128, 128, 1),
  honeydew: Float32Array.of(240, 255, 240, 1),
  hotpink: Float32Array.of(255, 105, 180, 1),
  indianred: Float32Array.of(205, 92, 92, 1),
  indigo: Float32Array.of(75, 0, 130, 1),
  ivory: Float32Array.of(255, 255, 240, 1),
  khaki: Float32Array.of(240, 230, 140, 1),
  lavender: Float32Array.of(230, 230, 250, 1),
  lavenderblush: Float32Array.of(255, 240, 245, 1),
  lawngreen: Float32Array.of(124, 252, 0, 1),
  lemonchiffon: Float32Array.of(255, 250, 205, 1),
  lightblue: Float32Array.of(173, 216, 230, 1),
  lightcoral: Float32Array.of(240, 128, 128, 1),
  lightcyan: Float32Array.of(224, 255, 255, 1),
  lightgoldenrodyellow: Float32Array.of(250, 250, 210, 1),
  lightgray: Float32Array.of(211, 211, 211, 1),
  lightgreen: Float32Array.of(144, 238, 144, 1),
  lightgrey: Float32Array.of(211, 211, 211, 1),
  lightpink: Float32Array.of(255, 182, 193, 1),
  lightsalmon: Float32Array.of(255, 160, 122, 1),
  lightseagreen: Float32Array.of(32, 178, 170, 1),
  lightskyblue: Float32Array.of(135, 206, 250, 1),
  lightslategray: Float32Array.of(119, 136, 153, 1),
  lightslategrey: Float32Array.of(119, 136, 153, 1),
  lightsteelblue: Float32Array.of(176, 196, 222, 1),
  lightyellow: Float32Array.of(255, 255, 224, 1),
  lime: Float32Array.of(0, 255, 0, 1),
  limegreen: Float32Array.of(50, 205, 50, 1),
  linen: Float32Array.of(250, 240, 230, 1),
  magenta: Float32Array.of(255, 0, 255, 1),
  maroon: Float32Array.of(128, 0, 0, 1),
  mediumaquamarine: Float32Array.of(102, 205, 170, 1),
  mediumblue: Float32Array.of(0, 0, 205, 1),
  mediumorchid: Float32Array.of(186, 85, 211, 1),
  mediumpurple: Float32Array.of(147, 112, 219, 1),
  mediumseagreen: Float32Array.of(60, 179, 113, 1),
  mediumslateblue: Float32Array.of(123, 104, 238, 1),
  mediumspringgreen: Float32Array.of(0, 250, 154, 1),
  mediumturquoise: Float32Array.of(72, 209, 204, 1),
  mediumvioletred: Float32Array.of(199, 21, 133, 1),
  midnightblue: Float32Array.of(25, 25, 112, 1),
  mintcream: Float32Array.of(245, 255, 250, 1),
  mistyrose: Float32Array.of(255, 228, 225, 1),
  moccasin: Float32Array.of(255, 228, 181, 1),
  navajowhite: Float32Array.of(255, 222, 173, 1),
  navy: Float32Array.of(0, 0, 128, 1),
  oldlace: Float32Array.of(253, 245, 230, 1),
  olive: Float32Array.of(128, 128, 0, 1),
  olivedrab: Float32Array.of(107, 142, 35, 1),
  orange: Float32Array.of(255, 165, 0, 1),
  orangered: Float32Array.of(255, 69, 0, 1),
  orchid: Float32Array.of(218, 112, 214, 1),
  palegoldenrod: Float32Array.of(238, 232, 170, 1),
  palegreen: Float32Array.of(152, 251, 152, 1),
  paleturquoise: Float32Array.of(175, 238, 238, 1),
  palevioletred: Float32Array.of(219, 112, 147, 1),
  papayawhip: Float32Array.of(255, 239, 213, 1),
  peachpuff: Float32Array.of(255, 218, 185, 1),
  peru: Float32Array.of(205, 133, 63, 1),
  pink: Float32Array.of(255, 192, 203, 1),
  plum: Float32Array.of(221, 160, 221, 1),
  powderblue: Float32Array.of(176, 224, 230, 1),
  purple: Float32Array.of(128, 0, 128, 1),
  rebeccapurple: Float32Array.of(102, 51, 153, 1),
  red: Float32Array.of(255, 0, 0, 1),
  rosybrown: Float32Array.of(188, 143, 143, 1),
  royalblue: Float32Array.of(65, 105, 225, 1),
  saddlebrown: Float32Array.of(139, 69, 19, 1),
  salmon: Float32Array.of(250, 128, 114, 1),
  sandybrown: Float32Array.of(244, 164, 96, 1),
  seagreen: Float32Array.of(46, 139, 87, 1),
  seashell: Float32Array.of(255, 245, 238, 1),
  sienna: Float32Array.of(160, 82, 45, 1),
  silver: Float32Array.of(192, 192, 192, 1),
  skyblue: Float32Array.of(135, 206, 235, 1),
  slateblue: Float32Array.of(106, 90, 205, 1),
  slategray: Float32Array.of(112, 128, 144, 1),
  slategrey: Float32Array.of(112, 128, 144, 1),
  snow: Float32Array.of(255, 250, 250, 1),
  springgreen: Float32Array.of(0, 255, 127, 1),
  steelblue: Float32Array.of(70, 130, 180, 1),
  tan: Float32Array.of(210, 180, 140, 1),
  teal: Float32Array.of(0, 128, 128, 1),
  thistle: Float32Array.of(216, 191, 216, 1),
  tomato: Float32Array.of(255, 99, 71, 1),
  turquoise: Float32Array.of(64, 224, 208, 1),
  violet: Float32Array.of(238, 130, 238, 1),
  wheat: Float32Array.of(245, 222, 179, 1),
  white: Float32Array.of(255, 255, 255, 1),
  whitesmoke: Float32Array.of(245, 245, 245, 1),
  yellow: Float32Array.of(255, 255, 0, 1),
  yellowgreen: Float32Array.of(154, 205, 50, 1)
};
var clampCSSByte = (j) => {
  const i = Math.round(j);
  return i < 0 ? 0 : i > 255 ? 255 : i;
};
var clampCSSFloat = (f) => {
  return f < 0 ? 0 : f > 1 ? 1 : f;
};
var parseCSSInt = (str) => {
  if (str[str.length - 1] === "%") {
    return clampCSSByte(parseFloat(str) / 100 * 255);
  }
  return clampCSSByte(parseInt(str));
};
var parseCSSFloat = (str) => {
  if (str === void 0) {
    return 1;
  }
  if (str[str.length - 1] === "%") {
    return clampCSSFloat(parseFloat(str) / 100);
  }
  return clampCSSFloat(parseFloat(str));
};
var CSSHueToRGB = (m1, m2, h) => {
  if (h < 0) {
    h += 1;
  } else if (h > 1) {
    h -= 1;
  }
  if (h * 6 < 1) {
    return m1 + (m2 - m1) * h * 6;
  }
  if (h * 2 < 1) {
    return m2;
  }
  if (h * 3 < 2) {
    return m1 + (m2 - m1) * (2 / 3 - h) * 6;
  }
  return m1;
};
var parseCSSColor = (cssStr) => {
  var str = cssStr.replace(/ /g, "").toLowerCase();
  if (str in CSSColorTable) {
    const cl = CSSColorTable[str];
    if (cl) {
      return Float32Array.of(...cl);
    }
    return null;
  }
  if (str[0] === "#") {
    if (str.length === 4) {
      var iv = parseInt(str.slice(1), 16);
      if (!(iv >= 0 && iv <= 4095)) {
        return null;
      }
      return [(iv & 3840) >> 4 | (iv & 3840) >> 8, iv & 240 | (iv & 240) >> 4, iv & 15 | (iv & 15) << 4, 1];
    } else if (str.length === 5) {
      var iv = parseInt(str.slice(1), 16);
      if (!(iv >= 0 && iv <= 65535)) {
        return null;
      }
      return [(iv & 61440) >> 8 | (iv & 61440) >> 12, (iv & 3840) >> 4 | (iv & 3840) >> 8, iv & 240 | (iv & 240) >> 4, (iv & 15 | (iv & 15) << 4) / 255];
    } else if (str.length === 7) {
      var iv = parseInt(str.slice(1), 16);
      if (!(iv >= 0 && iv <= 16777215)) {
        return null;
      }
      return [(iv & 16711680) >> 16, (iv & 65280) >> 8, iv & 255, 1];
    } else if (str.length === 9) {
      var iv = parseInt(str.slice(1), 16);
      if (!(iv >= 0 && iv <= 4294967295)) {
        return null;
      }
      return [(iv & 4278190080) >> 24 & 255, (iv & 16711680) >> 16, (iv & 65280) >> 8, (iv & 255) / 255];
    }
    return null;
  }
  var op = str.indexOf("("), ep = str.indexOf(")");
  if (op !== -1 && ep + 1 === str.length) {
    var fname = str.slice(0, op);
    var params = str.slice(op + 1, ep).split(",");
    var alpha = 1;
    switch (fname) {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      //@ts-expect-error
      case "rgba":
        if (params.length !== 4) {
          return null;
        }
        alpha = parseCSSFloat(params.pop());
      // Fall through.
      case "rgb":
        if (params.length !== 3) {
          return null;
        }
        return [parseCSSInt(params[0]), parseCSSInt(params[1]), parseCSSInt(params[2]), alpha];
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      //@ts-expect-error
      case "hsla":
        if (params.length !== 4) {
          return null;
        }
        alpha = parseCSSFloat(params.pop());
      // Fall through.
      case "hsl":
        if (params.length !== 3) {
          return null;
        }
        var h = (parseFloat(params[0]) % 360 + 360) % 360 / 360;
        var s = parseCSSFloat(params[1]);
        var l = parseCSSFloat(params[2]);
        var m2 = l <= 0.5 ? l * (s + 1) : l + s - l * s;
        var m1 = l * 2 - m2;
        return [clampCSSByte(CSSHueToRGB(m1, m2, h + 1 / 3) * 255), clampCSSByte(CSSHueToRGB(m1, m2, h) * 255), clampCSSByte(CSSHueToRGB(m1, m2, h - 1 / 3) * 255), alpha];
      default:
        return null;
    }
  }
  return null;
};
var Color = (color) => {
  if (color instanceof Float32Array) {
    return color;
  } else if (Array.isArray(color)) {
    return new Float32Array(color);
  } else if (typeof color === "string") {
    const r = parseCSSColor(color);
    const rgba = r === null ? CSSColorTable.black : r;
    return Float32Array.of(rgba[0] / 255, rgba[1] / 255, rgba[2] / 255, rgba[3]);
  } else {
    return Float32Array.of(red(color) / 255, green(color) / 255, blue(color) / 255, alphaf(color));
  }
};

// node_modules/react-native-skia/lib/module/skia/types/Vertices/Vertices.js
var VertexMode = /* @__PURE__ */ (function(VertexMode2) {
  VertexMode2[VertexMode2["Triangles"] = 0] = "Triangles";
  VertexMode2[VertexMode2["TriangleStrip"] = 1] = "TriangleStrip";
  VertexMode2[VertexMode2["TriangleFan"] = 2] = "TriangleFan";
  return VertexMode2;
})({});

// node_modules/react-native-skia/lib/module/skia/types/Image/Image.js
var FilterMode = /* @__PURE__ */ (function(FilterMode2) {
  FilterMode2[FilterMode2["Nearest"] = 0] = "Nearest";
  FilterMode2[FilterMode2["Linear"] = 1] = "Linear";
  return FilterMode2;
})({});
var MipmapMode = /* @__PURE__ */ (function(MipmapMode2) {
  MipmapMode2[MipmapMode2["None"] = 0] = "None";
  MipmapMode2[MipmapMode2["Nearest"] = 1] = "Nearest";
  MipmapMode2[MipmapMode2["Linear"] = 2] = "Linear";
  return MipmapMode2;
})({});
var ImageFormat = /* @__PURE__ */ (function(ImageFormat2) {
  ImageFormat2[ImageFormat2["JPEG"] = 3] = "JPEG";
  ImageFormat2[ImageFormat2["PNG"] = 4] = "PNG";
  ImageFormat2[ImageFormat2["WEBP"] = 6] = "WEBP";
  return ImageFormat2;
})({});
var isCubicSampling = (sampling) => {
  "worklet";
  return "B" in sampling && "C" in sampling;
};
var MitchellCubicSampling = {
  B: 1 / 3,
  C: 1 / 3
};
var CatmullRomCubicSampling = {
  B: 0,
  C: 1 / 2
};

// node_modules/react-native-skia/lib/module/skia/types/Image/ImageFactory.js
var AlphaType = /* @__PURE__ */ (function(AlphaType2) {
  AlphaType2[AlphaType2["Unknown"] = 0] = "Unknown";
  AlphaType2[AlphaType2["Opaque"] = 1] = "Opaque";
  AlphaType2[AlphaType2["Premul"] = 2] = "Premul";
  AlphaType2[AlphaType2["Unpremul"] = 3] = "Unpremul";
  return AlphaType2;
})({});

// node_modules/react-native-skia/lib/module/skia/types/Image/ColorType.js
var ColorType = /* @__PURE__ */ (function(ColorType2) {
  ColorType2[ColorType2["Unknown"] = 0] = "Unknown";
  ColorType2[ColorType2["Alpha_8"] = 1] = "Alpha_8";
  ColorType2[ColorType2["RGB_565"] = 2] = "RGB_565";
  ColorType2[ColorType2["ARGB_4444"] = 3] = "ARGB_4444";
  ColorType2[ColorType2["RGBA_8888"] = 4] = "RGBA_8888";
  ColorType2[ColorType2["RGB_888x"] = 5] = "RGB_888x";
  ColorType2[ColorType2["BGRA_8888"] = 6] = "BGRA_8888";
  ColorType2[ColorType2["RGBA_1010102"] = 7] = "RGBA_1010102";
  ColorType2[ColorType2["BGRA_1010102"] = 8] = "BGRA_1010102";
  ColorType2[ColorType2["RGB_101010x"] = 9] = "RGB_101010x";
  ColorType2[ColorType2["BGR_101010x"] = 10] = "BGR_101010x";
  ColorType2[ColorType2["BGR_101010x_XR"] = 11] = "BGR_101010x_XR";
  ColorType2[ColorType2["BGRA_10101010_XR"] = 12] = "BGRA_10101010_XR";
  ColorType2[ColorType2["RGBA_10x6"] = 13] = "RGBA_10x6";
  ColorType2[ColorType2["Gray_8"] = 14] = "Gray_8";
  ColorType2[ColorType2["RGBA_F16Norm"] = 15] = "RGBA_F16Norm";
  ColorType2[ColorType2["RGBA_F16"] = 16] = "RGBA_F16";
  ColorType2[ColorType2["RGB_F16F16F16x"] = 17] = "RGB_F16F16F16x";
  ColorType2[ColorType2["RGBA_F32"] = 18] = "RGBA_F32";
  return ColorType2;
})({});

// node_modules/react-native-skia/lib/module/skia/types/ImageFilter/ImageFilter.js
var TileMode = /* @__PURE__ */ (function(TileMode2) {
  TileMode2[TileMode2["Clamp"] = 0] = "Clamp";
  TileMode2[TileMode2["Repeat"] = 1] = "Repeat";
  TileMode2[TileMode2["Mirror"] = 2] = "Mirror";
  TileMode2[TileMode2["Decal"] = 3] = "Decal";
  return TileMode2;
})({});

// node_modules/react-native-skia/lib/module/skia/types/Font/Font.js
var fontStyle = (weight, width, slant) => ({
  weight,
  width,
  slant
});
var FontWeight = /* @__PURE__ */ (function(FontWeight2) {
  FontWeight2[FontWeight2["Invisible"] = 0] = "Invisible";
  FontWeight2[FontWeight2["Thin"] = 100] = "Thin";
  FontWeight2[FontWeight2["ExtraLight"] = 200] = "ExtraLight";
  FontWeight2[FontWeight2["Light"] = 300] = "Light";
  FontWeight2[FontWeight2["Normal"] = 400] = "Normal";
  FontWeight2[FontWeight2["Medium"] = 500] = "Medium";
  FontWeight2[FontWeight2["SemiBold"] = 600] = "SemiBold";
  FontWeight2[FontWeight2["Bold"] = 700] = "Bold";
  FontWeight2[FontWeight2["ExtraBold"] = 800] = "ExtraBold";
  FontWeight2[FontWeight2["Black"] = 900] = "Black";
  FontWeight2[FontWeight2["ExtraBlack"] = 1e3] = "ExtraBlack";
  return FontWeight2;
})({});
var FontWidth = /* @__PURE__ */ (function(FontWidth2) {
  FontWidth2[FontWidth2["UltraCondensed"] = 1] = "UltraCondensed";
  FontWidth2[FontWidth2["ExtraCondensed"] = 2] = "ExtraCondensed";
  FontWidth2[FontWidth2["Condensed"] = 3] = "Condensed";
  FontWidth2[FontWidth2["SemiCondensed"] = 4] = "SemiCondensed";
  FontWidth2[FontWidth2["Normal"] = 5] = "Normal";
  FontWidth2[FontWidth2["SemiExpanded"] = 6] = "SemiExpanded";
  FontWidth2[FontWidth2["Expanded"] = 7] = "Expanded";
  FontWidth2[FontWidth2["ExtraExpanded"] = 8] = "ExtraExpanded";
  FontWidth2[FontWidth2["UltraExpanded"] = 9] = "UltraExpanded";
  return FontWidth2;
})({});
var FontSlant = /* @__PURE__ */ (function(FontSlant2) {
  FontSlant2[FontSlant2["Upright"] = 0] = "Upright";
  FontSlant2[FontSlant2["Italic"] = 1] = "Italic";
  FontSlant2[FontSlant2["Oblique"] = 2] = "Oblique";
  return FontSlant2;
})({});
var FontStyle = {
  Normal: fontStyle(FontWeight.Normal, FontWidth.Normal, FontSlant.Upright),
  Bold: fontStyle(FontWeight.Bold, FontWidth.Normal, FontSlant.Upright),
  Italic: fontStyle(FontWeight.Normal, FontWidth.Normal, FontSlant.Italic),
  BoldItalic: fontStyle(FontWeight.Bold, FontWidth.Normal, FontSlant.Italic)
};

// node_modules/react-native-skia/lib/module/skia/types/Paint/BlendMode.js
var BlendMode = /* @__PURE__ */ (function(BlendMode2) {
  BlendMode2[BlendMode2["Clear"] = 0] = "Clear";
  BlendMode2[BlendMode2["Src"] = 1] = "Src";
  BlendMode2[BlendMode2["Dst"] = 2] = "Dst";
  BlendMode2[BlendMode2["SrcOver"] = 3] = "SrcOver";
  BlendMode2[BlendMode2["DstOver"] = 4] = "DstOver";
  BlendMode2[BlendMode2["SrcIn"] = 5] = "SrcIn";
  BlendMode2[BlendMode2["DstIn"] = 6] = "DstIn";
  BlendMode2[BlendMode2["SrcOut"] = 7] = "SrcOut";
  BlendMode2[BlendMode2["DstOut"] = 8] = "DstOut";
  BlendMode2[BlendMode2["SrcATop"] = 9] = "SrcATop";
  BlendMode2[BlendMode2["DstATop"] = 10] = "DstATop";
  BlendMode2[BlendMode2["Xor"] = 11] = "Xor";
  BlendMode2[BlendMode2["Plus"] = 12] = "Plus";
  BlendMode2[BlendMode2["Modulate"] = 13] = "Modulate";
  BlendMode2[BlendMode2["Screen"] = 14] = "Screen";
  BlendMode2[BlendMode2["Overlay"] = 15] = "Overlay";
  BlendMode2[BlendMode2["Darken"] = 16] = "Darken";
  BlendMode2[BlendMode2["Lighten"] = 17] = "Lighten";
  BlendMode2[BlendMode2["ColorDodge"] = 18] = "ColorDodge";
  BlendMode2[BlendMode2["ColorBurn"] = 19] = "ColorBurn";
  BlendMode2[BlendMode2["HardLight"] = 20] = "HardLight";
  BlendMode2[BlendMode2["SoftLight"] = 21] = "SoftLight";
  BlendMode2[BlendMode2["Difference"] = 22] = "Difference";
  BlendMode2[BlendMode2["Exclusion"] = 23] = "Exclusion";
  BlendMode2[BlendMode2["Multiply"] = 24] = "Multiply";
  BlendMode2[BlendMode2["Hue"] = 25] = "Hue";
  BlendMode2[BlendMode2["Saturation"] = 26] = "Saturation";
  BlendMode2[BlendMode2["Color"] = 27] = "Color";
  BlendMode2[BlendMode2["Luminosity"] = 28] = "Luminosity";
  BlendMode2[BlendMode2["PlusDarker"] = 1001] = "PlusDarker";
  BlendMode2[BlendMode2["PlusLighter"] = 1002] = "PlusLighter";
  return BlendMode2;
})({});

// node_modules/react-native-skia/lib/module/skia/types/Path/Path.js
var PathVerb = /* @__PURE__ */ (function(PathVerb2) {
  PathVerb2[PathVerb2["Move"] = 0] = "Move";
  PathVerb2[PathVerb2["Line"] = 1] = "Line";
  PathVerb2[PathVerb2["Quad"] = 2] = "Quad";
  PathVerb2[PathVerb2["Conic"] = 3] = "Conic";
  PathVerb2[PathVerb2["Cubic"] = 4] = "Cubic";
  PathVerb2[PathVerb2["Close"] = 5] = "Close";
  return PathVerb2;
})({});

// node_modules/react-native-skia/lib/module/skia/types/Matrix4.js
var toMatrix3 = (m) => {
  "worklet";
  return [m[0], m[1], m[3], m[4], m[5], m[7], m[12], m[13], m[15]];
};

// node_modules/react-native-skia/lib/module/skia/types/Paragraph/ParagraphBuilder.js
var PlaceholderAlignment = /* @__PURE__ */ (function(PlaceholderAlignment2) {
  PlaceholderAlignment2[PlaceholderAlignment2["Baseline"] = 0] = "Baseline";
  PlaceholderAlignment2[PlaceholderAlignment2["AboveBaseline"] = 1] = "AboveBaseline";
  PlaceholderAlignment2[PlaceholderAlignment2["BelowBaseline"] = 2] = "BelowBaseline";
  PlaceholderAlignment2[PlaceholderAlignment2["Top"] = 3] = "Top";
  PlaceholderAlignment2[PlaceholderAlignment2["Bottom"] = 4] = "Bottom";
  PlaceholderAlignment2[PlaceholderAlignment2["Middle"] = 5] = "Middle";
  return PlaceholderAlignment2;
})({});

// node_modules/react-native-skia/lib/module/skia/types/Paragraph/ParagraphStyle.js
var TextDirection = /* @__PURE__ */ (function(TextDirection2) {
  TextDirection2[TextDirection2["RTL"] = 0] = "RTL";
  TextDirection2[TextDirection2["LTR"] = 1] = "LTR";
  return TextDirection2;
})({});

// node_modules/react-native-skia/lib/module/skia/types/Paragraph/TextStyle.js
var TextBaseline = /* @__PURE__ */ (function(TextBaseline2) {
  TextBaseline2[TextBaseline2["Alphabetic"] = 0] = "Alphabetic";
  TextBaseline2[TextBaseline2["Ideographic"] = 1] = "Ideographic";
  return TextBaseline2;
})({});

// node_modules/react-native-skia/lib/module/skia/web/JsiSkRRect.js
var JsiSkRRect = class extends BaseHostObject {
  [Symbol.dispose]() {
  }
  static fromValue(CanvasKit, rect) {
    if (rect instanceof JsiSkRect) {
      return rect.ref;
    }
    if ("topLeft" in rect && "topRight" in rect && "bottomRight" in rect && "bottomLeft" in rect) {
      return Float32Array.of(rect.rect.x, rect.rect.y, rect.rect.x + rect.rect.width, rect.rect.y + rect.rect.height, rect.topLeft.x, rect.topLeft.y, rect.topRight.x, rect.topRight.y, rect.bottomRight.x, rect.bottomRight.y, rect.bottomLeft.x, rect.bottomLeft.y);
    }
    return CanvasKit.RRectXY(JsiSkRect.fromValue(CanvasKit, rect.rect), rect.rx, rect.ry);
  }
  constructor(CanvasKit, rect, rx, ry) {
    if (rx === Infinity || ry === Infinity) {
      rx = ry = 0;
    }
    if (rect.width < rx + rx || rect.height < ry + ry) {
      const scale = Math.min(rect.width / (rx + rx), rect.height / (ry + ry));
      rx *= scale;
      ry *= scale;
    }
    const ref = CanvasKit.RRectXY(JsiSkRect.fromValue(CanvasKit, rect), rx, ry);
    super(CanvasKit, ref, "RRect");
  }
  equals(other) {
    return this.ref.every((value, i) => value === other.ref[i]);
  }
  get rx() {
    return this.ref[4];
  }
  get ry() {
    return this.ref[5];
  }
  get rect() {
    return new JsiSkRect(this.CanvasKit, Float32Array.of(this.ref[0], this.ref[1], this.ref[2], this.ref[3]));
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkMatrix.js
var isMatrixHostObject = (obj) => !Array.isArray(obj);
var JsiSkMatrix = class _JsiSkMatrix extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "Matrix");
  }
  preMultiply(matrix) {
    this.ref.set(this.CanvasKit.Matrix.multiply(this.ref, matrix));
  }
  postMultiply(matrix) {
    this.ref.set(this.CanvasKit.Matrix.multiply(matrix, this.ref));
  }
  concat(matrix) {
    this.preMultiply(
      // eslint-disable-next-line no-nested-ternary
      isMatrixHostObject(matrix) ? _JsiSkMatrix.fromValue(matrix) : matrix.length === 16 ? toMatrix3(matrix) : [...matrix]
    );
    return this;
  }
  translate(x, y) {
    this.preMultiply(this.CanvasKit.Matrix.translated(x, y));
    return this;
  }
  postTranslate(x, y) {
    this.postMultiply(this.CanvasKit.Matrix.translated(x, y));
    return this;
  }
  scale(x, y) {
    this.preMultiply(this.CanvasKit.Matrix.scaled(x, y !== null && y !== void 0 ? y : x));
    return this;
  }
  postScale(x, y) {
    this.postMultiply(this.CanvasKit.Matrix.scaled(x, y !== null && y !== void 0 ? y : x));
    return this;
  }
  skew(x, y) {
    this.preMultiply(this.CanvasKit.Matrix.skewed(x, y));
    return this;
  }
  postSkew(x, y) {
    this.postMultiply(this.CanvasKit.Matrix.skewed(x, y));
    return this;
  }
  rotate(value) {
    this.preMultiply(this.CanvasKit.Matrix.rotated(value));
    return this;
  }
  postRotate(value) {
    this.postMultiply(this.CanvasKit.Matrix.rotated(value));
    return this;
  }
  identity() {
    this.ref.set(this.CanvasKit.Matrix.identity());
    return this;
  }
  get() {
    return Array.from(this.ref);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkImage.js
var zeroPixels = (info) => {
  const count = info.width * info.height;
  switch (info.colorType) {
    case ColorType.RGBA_F32:
      return new Float32Array(count * 4);
    case ColorType.Alpha_8:
    case ColorType.Gray_8:
      return new Uint8Array(count);
    case ColorType.RGB_565:
    case ColorType.ARGB_4444:
      return new Uint8Array(count * 2);
    case ColorType.RGBA_F16Norm:
    case ColorType.RGBA_F16:
    case ColorType.RGB_F16F16F16x:
    case ColorType.BGRA_10101010_XR:
    case ColorType.RGBA_10x6:
      return new Uint8Array(count * 8);
    default:
      return new Uint8Array(count * 4);
  }
};
var toBase64String = (bytes) => {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  } else {
    var CHUNK_SIZE = 32768;
    var index = 0;
    var {
      length
    } = bytes;
    var result = "";
    var slice;
    while (index < length) {
      slice = bytes.slice(index, Math.min(index + CHUNK_SIZE, length));
      result += String.fromCharCode.apply(null, slice);
      index += CHUNK_SIZE;
    }
    return btoa(result);
  }
};
var JsiSkImage = class _JsiSkImage extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "Image");
  }
  height() {
    return this.ref.height();
  }
  width() {
    return this.ref.width();
  }
  getImageInfo() {
    const info = this.ref.getImageInfo();
    return {
      width: info.width,
      height: info.height,
      colorType: info.colorType.value,
      alphaType: info.alphaType.value
    };
  }
  makeShaderOptions(tx, ty, fm, mm, localMatrix) {
    return new JsiSkShader(this.CanvasKit, this.ref.makeShaderOptions(getEnum(this.CanvasKit, "TileMode", tx), getEnum(this.CanvasKit, "TileMode", ty), getEnum(this.CanvasKit, "FilterMode", fm), getEnum(this.CanvasKit, "MipmapMode", mm), localMatrix ? JsiSkMatrix.fromValue(localMatrix) : void 0));
  }
  makeShaderCubic(tx, ty, B, C, localMatrix) {
    return new JsiSkShader(this.CanvasKit, this.ref.makeShaderCubic(getEnum(this.CanvasKit, "TileMode", tx), getEnum(this.CanvasKit, "TileMode", ty), B, C, localMatrix ? JsiSkMatrix.fromValue(localMatrix) : void 0));
  }
  // CanvasKit encodes and reads back synchronously; the results are
  // promises like on native, where the GPU is asynchronous. Run inside the
  // promise so that a failure rejects it rather than throwing.
  encodeToBytes(fmt, quality) {
    return new Promise((resolve) => {
      resolve(this.encode("encodeToBytes", fmt, quality));
    });
  }
  encodeToBase64(fmt, quality) {
    return new Promise((resolve) => {
      resolve(toBase64String(this.encode("encodeToBase64", fmt, quality)));
    });
  }
  encode(method, fmt, quality) {
    if (fmt !== void 0 && fmt !== ImageFormat.PNG && fmt !== ImageFormat.JPEG && fmt !== ImageFormat.WEBP) {
      throw new SkiaValidationError(`${method}: the format must be ImageFormat.PNG, ImageFormat.JPEG or ImageFormat.WEBP`);
    }
    const bytes = this.encodeWith(fmt, quality);
    if (!bytes) {
      throw new SkiaInternalError(`${method}: encoding the image failed`);
    }
    return bytes;
  }
  encodeWith(fmt, quality) {
    if (fmt !== void 0 && quality !== void 0) {
      return this.ref.encodeToBytes(getEnum(this.CanvasKit, "ImageFormat", fmt), Math.max(quality, 1));
    }
    if (fmt !== void 0) {
      return this.ref.encodeToBytes(getEnum(this.CanvasKit, "ImageFormat", fmt));
    }
    return this.ref.encodeToBytes();
  }
  readPixels(srcX, srcY, imageInfo) {
    return new Promise((resolve) => {
      const info = imageInfo !== null && imageInfo !== void 0 ? imageInfo : this.getImageInfo();
      const x = srcX !== null && srcX !== void 0 ? srcX : 0;
      const y = srcY !== null && srcY !== void 0 ? srcY : 0;
      if (info.width <= 0 || info.height <= 0 || info.colorType === ColorType.Unknown) {
        throw new SkiaValidationError(`readPixels: the image info describes no pixels (${info.width}x${info.height}, or an unknown color type)`);
      }
      const pixels = this.readPixelsSync(srcX, srcY, imageInfo);
      if (pixels) {
        resolve(pixels);
      } else if (x >= this.width() || y >= this.height() || x + info.width <= 0 || y + info.height <= 0) {
        resolve(zeroPixels(info));
      } else {
        throw new SkiaInternalError("readPixels: the pixels cannot be converted to the image info");
      }
    });
  }
  readPixelsSync(srcX, srcY, imageInfo) {
    var _imageInfo$width, _imageInfo$height;
    const info = this.getImageInfo();
    const pxInfo = {
      colorSpace: this.CanvasKit.ColorSpace.SRGB,
      width: (_imageInfo$width = imageInfo === null || imageInfo === void 0 ? void 0 : imageInfo.width) !== null && _imageInfo$width !== void 0 ? _imageInfo$width : info.width,
      height: (_imageInfo$height = imageInfo === null || imageInfo === void 0 ? void 0 : imageInfo.height) !== null && _imageInfo$height !== void 0 ? _imageInfo$height : info.height,
      alphaType: getEnum(this.CanvasKit, "AlphaType", (imageInfo !== null && imageInfo !== void 0 ? imageInfo : info).alphaType),
      colorType: getEnum(this.CanvasKit, "ColorType", (imageInfo !== null && imageInfo !== void 0 ? imageInfo : info).colorType)
    };
    return this.ref.readPixels(srcX !== null && srcX !== void 0 ? srcX : 0, srcY !== null && srcY !== void 0 ? srcY : 0, pxInfo);
  }
  makeTextureImage(_opts) {
    return this;
  }
  makeRasterImage() {
    return new Promise((resolve) => resolve(this.copyToRaster()));
  }
  copyToRaster() {
    const partialInfo = this.ref.getImageInfo();
    const colorSpace = this.ref.getColorSpace();
    const info = {
      ...partialInfo,
      colorSpace
    };
    const pixels = this.ref.readPixels(0, 0, info);
    if (!pixels) {
      throw new SkiaInternalError("makeRasterImage: reading the image back failed");
    }
    const img = this.CanvasKit.MakeImage(info, pixels, info.width * 4);
    if (!img) {
      throw new SkiaOutOfMemoryError("makeRasterImage: no memory for the copy of the image");
    }
    return new _JsiSkImage(this.CanvasKit, img);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkVertices.js
var JsiSkVertices = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "Vertices");
  }
  bounds() {
    return new JsiSkRect(this.CanvasKit, this.ref.bounds());
  }
  uniqueID() {
    return this.ref.uniqueID();
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkPath.js
var CommandCount = {
  [PathVerb.Move]: 3,
  [PathVerb.Line]: 3,
  [PathVerb.Quad]: 5,
  [PathVerb.Conic]: 6,
  [PathVerb.Cubic]: 7,
  [PathVerb.Close]: 1
};
var toMatrix3x3 = (m) => {
  let matrix = m instanceof JsiSkMatrix ? Array.from(JsiSkMatrix.fromValue(m)) : m;
  if (matrix.length === 16) {
    matrix = [matrix[0], matrix[1], matrix[3], matrix[4], matrix[5], matrix[7], matrix[12], matrix[13], matrix[15]];
  } else if (matrix.length !== 9) {
    throw new Error(`Invalid matrix length: ${matrix.length}`);
  }
  return matrix;
};
var JsiSkPath = class _JsiSkPath extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "Path");
  }
  /** Returns an immutable CK Path snapshot for read-only operations. */
  asPath() {
    return this.ref.snapshot();
  }
  /** Extract an immutable CK Path from a JsiSkPath value (for CK interop). */
  static pathFromValue(value) {
    return _JsiSkPath.fromValue(value).snapshot();
  }
  // ---- Query methods (use snapshot for read-only) ----
  countPoints() {
    return this.ref.countPoints();
  }
  computeTightBounds() {
    const path = this.asPath();
    const result = new JsiSkRect(this.CanvasKit, path.computeTightBounds());
    path.delete();
    return result;
  }
  contains(x, y) {
    const path = this.asPath();
    const result = path.contains(x, y);
    path.delete();
    return result;
  }
  copy() {
    const path = this.asPath();
    const result = new _JsiSkPath(this.CanvasKit, new this.CanvasKit.PathBuilder(path));
    path.delete();
    return result;
  }
  equals(other) {
    const p1 = this.asPath();
    const p2 = _JsiSkPath.fromValue(other).snapshot();
    const result = p1.equals(p2);
    p1.delete();
    p2.delete();
    return result;
  }
  getBounds() {
    return new JsiSkRect(this.CanvasKit, this.ref.getBounds());
  }
  getFillType() {
    const path = this.asPath();
    const result = path.getFillType().value;
    path.delete();
    return result;
  }
  getPoint(index) {
    const path = this.asPath();
    const result = new JsiSkPoint(this.CanvasKit, path.getPoint(index));
    path.delete();
    return result;
  }
  isEmpty() {
    return this.ref.isEmpty();
  }
  isVolatile() {
    return false;
  }
  getLastPt() {
    const count = this.ref.countPoints();
    if (count === 0) {
      return {
        x: 0,
        y: 0
      };
    }
    const path = this.asPath();
    const pt = path.getPoint(count - 1);
    path.delete();
    return {
      x: pt[0],
      y: pt[1]
    };
  }
  toSVGString() {
    const path = this.asPath();
    const result = path.toSVGString();
    path.delete();
    return result;
  }
  isInterpolatable(path2) {
    const p1 = this.asPath();
    const p2 = _JsiSkPath.fromValue(path2).snapshot();
    const result = this.CanvasKit.Path.CanInterpolate(p1, p2);
    p1.delete();
    p2.delete();
    return result;
  }
  interpolate(end, weight) {
    const p1 = this.asPath();
    const p2 = _JsiSkPath.fromValue(end).snapshot();
    const path = this.CanvasKit.Path.MakeFromPathInterpolation(p1, p2, weight);
    p1.delete();
    p2.delete();
    if (path === null) {
      return null;
    }
    const result = new _JsiSkPath(this.CanvasKit, new this.CanvasKit.PathBuilder(path));
    path.delete();
    return result;
  }
  toCmds() {
    const path = this.asPath();
    const cmds = path.toCmds();
    path.delete();
    const result = cmds.reduce((acc, cmd, i) => {
      if (i === 0) {
        acc.push([]);
      }
      const current = acc[acc.length - 1];
      if (current.length === 0) {
        current.push(cmd);
        const length = CommandCount[current[0]];
        if (current.length === length && i !== cmds.length - 1) {
          acc.push([]);
        }
      } else {
        const length = CommandCount[current[0]];
        if (current.length < length) {
          current.push(cmd);
        }
        if (current.length === length && i !== cmds.length - 1) {
          acc.push([]);
        }
      }
      return acc;
    }, []);
    return result;
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkTypeface.js
var JsiSkTypeface = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "Typeface");
  }
  get bold() {
    console.warn("Typeface.bold is deprecated and will be removed in a future release. The property will return false.");
    return false;
  }
  get italic() {
    console.warn("Typeface.italic is deprecated and will be removed in a future release. The property will return false.");
    return false;
  }
  getGlyphIDs(str, numCodePoints) {
    return Array.from(this.ref.getGlyphIDs(str, numCodePoints));
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkFont.js
var JsiSkFont = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "Font");
  }
  measureText(text, paint) {
    const glyphs = this.ref.getGlyphIDs(text);
    if (glyphs.length === 0) {
      return new JsiSkRect(this.CanvasKit, this.CanvasKit.XYWHRect(0, 0, 0, 0));
    }
    const skPaint = paint ? JsiSkPaint.fromValue(paint) : null;
    const bounds = this.ref.getGlyphBounds(glyphs, skPaint);
    const advances = this.ref.getGlyphWidths(glyphs, skPaint);
    let left = 0;
    let top = 0;
    let right = 0;
    let bottom = 0;
    let isEmpty = true;
    let xPos = 0;
    for (let i = 0; i < glyphs.length; i++) {
      const l = bounds[i * 4] + xPos;
      const t = bounds[i * 4 + 1];
      const r = bounds[i * 4 + 2] + xPos;
      const b = bounds[i * 4 + 3];
      xPos += advances[i];
      if (l >= r || t >= b) {
        continue;
      }
      if (isEmpty) {
        left = l;
        top = t;
        right = r;
        bottom = b;
        isEmpty = false;
      } else {
        left = Math.min(left, l);
        top = Math.min(top, t);
        right = Math.max(right, r);
        bottom = Math.max(bottom, b);
      }
    }
    return new JsiSkRect(this.CanvasKit, this.CanvasKit.LTRBRect(left, top, right, bottom));
  }
  getTextWidth(text, paint) {
    const ids = this.getGlyphIDs(text);
    const widths = this.getGlyphWidths(ids, paint);
    return widths.reduce((a, b) => a + b, 0);
  }
  getMetrics() {
    const result = this.ref.getMetrics();
    return {
      ascent: result.ascent,
      descent: result.descent,
      leading: result.leading,
      bounds: result.bounds ? new JsiSkRect(this.CanvasKit, result.bounds) : void 0
    };
  }
  getGlyphIDs(str, numCodePoints) {
    return [...this.ref.getGlyphIDs(str, numCodePoints)];
  }
  // TODO: Fix return value in the C++ implementation, it return float32
  getGlyphWidths(glyphs, paint) {
    return [...this.ref.getGlyphWidths(glyphs, paint ? JsiSkPaint.fromValue(paint) : null)];
  }
  getGlyphIntercepts(glyphs, positions, top, bottom) {
    return [...this.ref.getGlyphIntercepts(glyphs, positions.map((p) => Array.from(JsiSkPoint.fromValue(p))).flat(), top, bottom)];
  }
  getScaleX() {
    return this.ref.getScaleX();
  }
  getSize() {
    return this.ref.getSize();
  }
  getSkewX() {
    return this.ref.getSkewX();
  }
  isEmbolden() {
    return this.ref.isEmbolden();
  }
  getTypeface() {
    const tf = this.ref.getTypeface();
    return tf ? new JsiSkTypeface(this.CanvasKit, tf) : null;
  }
  setEdging(edging) {
    this.ref.setEdging(getEnum(this.CanvasKit, "FontEdging", edging));
  }
  setEmbeddedBitmaps(embeddedBitmaps) {
    this.ref.setEmbeddedBitmaps(embeddedBitmaps);
  }
  setHinting(hinting) {
    this.ref.setHinting(getEnum(this.CanvasKit, "FontHinting", hinting));
  }
  setLinearMetrics(linearMetrics) {
    this.ref.setLinearMetrics(linearMetrics);
  }
  setScaleX(sx) {
    this.ref.setScaleX(sx);
  }
  setSize(points) {
    this.ref.setSize(points);
  }
  setSkewX(sx) {
    this.ref.setSkewX(sx);
  }
  setEmbolden(embolden) {
    this.ref.setEmbolden(embolden);
  }
  setSubpixel(subpixel) {
    this.ref.setSubpixel(subpixel);
  }
  setTypeface(face) {
    this.ref.setTypeface(face ? JsiSkTypeface.fromValue(face) : null);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkTextBlob.js
var JsiSkTextBlob = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "TextBlob");
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkShapeBlob.js
function _defineProperty4(e, r, t) {
  return (r = _toPropertyKey4(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: true, configurable: true, writable: true }) : e[r] = t, e;
}
function _toPropertyKey4(t) {
  var i = _toPrimitive4(t, "string");
  return "symbol" == typeof i ? i : i + "";
}
function _toPrimitive4(t, r) {
  if ("object" != typeof t || !t) return t;
  var e = t[Symbol.toPrimitive];
  if (void 0 !== e) {
    var i = e.call(t, r || "default");
    if ("object" != typeof i) return i;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  return ("string" === r ? String : Number)(t);
}
var Kind = {
  Rect: 0,
  RRect: 1,
  Circle: 2
};
var VERTICES_PER_SHAPE = 6;
var MIN_SCALE_RATIO = 0.75;
var MAX_SCALE_RATIO = 1.5;
var MAX_SPRITE_PIXELS = 2048;
var ATLAS_ROW_WIDTH = 2048;
var shapeBlobDeviceScale = (a, b, c, d) => {
  const s = a * a + b * b + c * c + d * d;
  const det = a * d - b * c;
  const disc = Math.max(0, s * s - 4 * det * det);
  return Math.sqrt((s + Math.sqrt(disc)) / 2);
};
var shapeBlobCoverage = (kind, w, h, rx, ry, mx, my, px, py) => {
  if (w <= 0 || h <= 0) {
    return 0;
  }
  if (kind === Kind.Rect || kind === Kind.RRect && (rx <= 0 || ry <= 0)) {
    const ox = Math.max(0, Math.min(px + 1, mx + w) - Math.max(px, mx));
    const oy = Math.max(0, Math.min(py + 1, my + h) - Math.max(py, my));
    return Math.min(1, ox * oy);
  }
  const dx = px + 0.5 - (mx + w / 2);
  const dy = py + 0.5 - (my + h / 2);
  let d;
  if (kind === Kind.Circle) {
    d = Math.sqrt(dx * dx + dy * dy) - w / 2;
  } else {
    const bx = w / 2;
    const by = h / 2;
    const rrx = Math.min(rx, bx);
    const rry = Math.min(ry, by);
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);
    const kx = bx - rrx;
    const ky = by - rry;
    if (ax > kx && ay > ky) {
      const qx = ax - kx;
      const qy = ay - ky;
      if (rrx === rry) {
        d = Math.sqrt(qx * qx + qy * qy) - rrx;
      } else {
        const f = qx * qx / (rrx * rrx) + qy * qy / (rry * rry) - 1;
        const gx = 2 * qx / (rrx * rrx);
        const gy = 2 * qy / (rry * rry);
        const g = Math.sqrt(gx * gx + gy * gy);
        d = g > 0 ? f / g : -Math.min(rrx, rry);
      }
    } else {
      d = Math.max(ax - bx, ay - by);
    }
  }
  return Math.min(1, Math.max(0, 0.5 - d));
};
var colorToInt = (color) => ((color[3] * 255 & 255) << 24 | (color[0] * 255 & 255) << 16 | (color[1] * 255 & 255) << 8 | color[2] * 255 & 255) >>> 0;
var JsiSkShapeBlob = class extends Host {
  constructor(CanvasKit, options) {
    super(CanvasKit);
    _defineProperty4(this, "__typename__", "ShapeBlob");
    _defineProperty4(this, "fixedScale", void 0);
    _defineProperty4(this, "sprites", []);
    _defineProperty4(this, "spriteIds", /* @__PURE__ */ new Map());
    _defineProperty4(this, "n", 0);
    _defineProperty4(this, "anchors", new Float32Array(0));
    _defineProperty4(this, "spriteOf", new Uint32Array(0));
    _defineProperty4(this, "positions", new Float32Array(0));
    _defineProperty4(this, "texs", new Float32Array(0));
    _defineProperty4(this, "colors", new Uint32Array(0));
    _defineProperty4(this, "laidOut", false);
    _defineProperty4(this, "requestedScale", 0);
    _defineProperty4(this, "rasterScale", 0);
    _defineProperty4(this, "verticesDirty", true);
    _defineProperty4(this, "vertices", null);
    _defineProperty4(this, "image", null);
    _defineProperty4(this, "shader", null);
    const scale = options === null || options === void 0 ? void 0 : options.rasterScale;
    this.fixedScale = typeof scale === "number" && scale > 0 ? scale : 0;
  }
  get count() {
    return this.n;
  }
  addRect(rect, color) {
    const x = Math.min(rect.x, rect.x + rect.width);
    const y = Math.min(rect.y, rect.y + rect.height);
    return this.add(Kind.Rect, x, y, Math.abs(rect.width), Math.abs(rect.height), 0, 0, color);
  }
  addRRect(rrect, color) {
    const {
      rect
    } = rrect;
    const x = Math.min(rect.x, rect.x + rect.width);
    const y = Math.min(rect.y, rect.y + rect.height);
    return this.add(Kind.RRect, x, y, Math.abs(rect.width), Math.abs(rect.height), rrect.rx, rrect.ry, color);
  }
  addCircle(cx, cy, r, color) {
    const d = 2 * Math.max(0, r);
    return this.add(Kind.Circle, cx, cy, d, d, 0, 0, color);
  }
  setPosition(index, x, y) {
    this.checkIndex(index, "setPosition");
    this.anchors[index * 2] = x;
    this.anchors[index * 2 + 1] = y;
    if (this.laidOut) {
      this.writePositions(index);
    }
    this.verticesDirty = true;
  }
  setColor(index, color) {
    this.checkIndex(index, "setColor");
    const at = index * VERTICES_PER_SHAPE;
    this.colors.fill(colorToInt(color), at, at + VERTICES_PER_SHAPE);
    this.verticesDirty = true;
  }
  /** Draws every shape with one drawVertices call (canvas.drawShapes). */
  draw(canvas, paint) {
    if (this.n === 0) {
      return;
    }
    const m = canvas.getLocalToDevice();
    const perspective = m[12] !== 0 || m[13] !== 0 || m[15] !== 1;
    const deviceScale = perspective ? -1 : shapeBlobDeviceScale(m[0], m[1], m[4], m[5]);
    const scale = this.scaleToRasterize(deviceScale);
    if (scale > 0 || this.shader === null) {
      this.rasterize(scale > 0 ? scale : this.rasterScale || 1);
    }
    if (this.verticesDirty || this.vertices === null) {
      var _this$vertices;
      (_this$vertices = this.vertices) === null || _this$vertices === void 0 || _this$vertices.delete();
      const count = this.n * VERTICES_PER_SHAPE;
      this.vertices = this.CanvasKit.MakeVertices(this.CanvasKit.VertexMode.Triangles, this.positions.subarray(0, count * 2), this.texs.subarray(0, count * 2), this.colors.subarray(0, count));
      this.verticesDirty = false;
    }
    const p = paint ? paint.copy() : new this.CanvasKit.Paint();
    p.setStyle(this.CanvasKit.PaintStyle.Fill);
    p.setPathEffect(null);
    p.setMaskFilter(null);
    p.setShader(this.shader);
    canvas.drawVertices(this.vertices, this.CanvasKit.BlendMode.Modulate, p);
    p.delete();
  }
  dispose() {
    this[Symbol.dispose]();
  }
  [Symbol.dispose]() {
    var _this$vertices2, _this$shader, _this$image;
    (_this$vertices2 = this.vertices) === null || _this$vertices2 === void 0 || _this$vertices2.delete();
    (_this$shader = this.shader) === null || _this$shader === void 0 || _this$shader.delete();
    (_this$image = this.image) === null || _this$image === void 0 || _this$image.delete();
    this.vertices = null;
    this.shader = null;
    this.image = null;
    this.laidOut = false;
  }
  static fromValue(value) {
    return value;
  }
  checkIndex(index, method) {
    if (!(index >= 0 && index < this.n)) {
      throw new RangeError(`ShapeBlob.${method}: index ${index} is out of range`);
    }
  }
  add(kind, x, y, width, height, rx, ry, color) {
    const key = `${kind}:${width}:${height}:${rx}:${ry}`;
    let sprite = this.spriteIds.get(key);
    if (sprite === void 0) {
      sprite = this.sprites.length;
      this.sprites.push({
        kind,
        width,
        height,
        rx,
        ry,
        u: 0,
        v: 0,
        cw: 0,
        ch: 0,
        left: 0,
        top: 0,
        marginX: 0,
        marginY: 0
      });
      this.spriteIds.set(key, sprite);
      this.laidOut = false;
    }
    const index = this.n;
    this.reserve(index + 1);
    this.n++;
    this.anchors[index * 2] = x;
    this.anchors[index * 2 + 1] = y;
    this.spriteOf[index] = sprite;
    const at = index * VERTICES_PER_SHAPE;
    this.colors.fill(colorToInt(color), at, at + VERTICES_PER_SHAPE);
    if (this.laidOut) {
      this.writeQuad(index);
    }
    this.verticesDirty = true;
    return index;
  }
  reserve(count) {
    if (count <= this.spriteOf.length) {
      return;
    }
    const capacity = Math.max(count, this.spriteOf.length * 2, 16);
    const grow = (array, size, make) => {
      const next = make(size);
      next.set(array);
      return next;
    };
    const vertices = capacity * VERTICES_PER_SHAPE;
    this.anchors = grow(this.anchors, capacity * 2, (s) => new Float32Array(s));
    this.spriteOf = grow(this.spriteOf, capacity, (s) => new Uint32Array(s));
    this.positions = grow(this.positions, vertices * 2, (s) => new Float32Array(s));
    this.texs = grow(this.texs, vertices * 2, (s) => new Float32Array(s));
    this.colors = grow(this.colors, vertices, (s) => new Uint32Array(s));
  }
  scaleToRasterize(deviceScale) {
    let target = this.fixedScale > 0 ? this.fixedScale : deviceScale;
    if (!(target > 0) || !Number.isFinite(target)) {
      if (this.laidOut) {
        return 0;
      }
      target = 1;
    }
    if (!this.laidOut) {
      return target;
    }
    if (this.fixedScale > 0) {
      return 0;
    }
    if (target < this.requestedScale * MIN_SCALE_RATIO || target > this.requestedScale * MAX_SCALE_RATIO) {
      return target;
    }
    return 0;
  }
  rasterize(requestedScale) {
    var _this$shader2, _this$image2, _this$image$makeShade, _this$image3;
    let maxSide = 0;
    for (const s of this.sprites) {
      maxSide = Math.max(maxSide, s.width, s.height);
    }
    let scale = requestedScale;
    if (maxSide * scale > MAX_SPRITE_PIXELS) {
      scale = MAX_SPRITE_PIXELS / maxSide;
    }
    this.requestedScale = requestedScale;
    this.rasterScale = scale;
    let x = 0;
    let y = 0;
    let rowHeight = 0;
    let width = 0;
    for (const s of this.sprites) {
      const w = Math.fround(s.width * scale);
      const h = Math.fround(s.height * scale);
      const cw = Math.ceil(w) + 2;
      const ch = Math.ceil(h) + 2;
      if (x > 0 && x + cw > ATLAS_ROW_WIDTH) {
        x = 0;
        y += rowHeight;
        rowHeight = 0;
      }
      s.u = x;
      s.v = y;
      s.cw = cw;
      s.ch = ch;
      s.marginX = (cw - w) / 2;
      s.marginY = (ch - h) / 2;
      s.left = s.kind === Kind.Circle ? -cw / 2 / scale : -s.marginX / scale;
      s.top = s.kind === Kind.Circle ? -ch / 2 / scale : -s.marginY / scale;
      x += cw;
      rowHeight = Math.max(rowHeight, ch);
      width = Math.max(width, x);
    }
    const atlasWidth = Math.max(width, 1);
    const atlasHeight = Math.max(y + rowHeight, 1);
    const pixels = new Uint8Array(atlasWidth * atlasHeight * 4);
    for (const s of this.sprites) {
      const w = Math.fround(s.width * scale);
      const h = Math.fround(s.height * scale);
      for (let py = 0; py < s.ch; py++) {
        for (let px = 0; px < s.cw; px++) {
          const cov = shapeBlobCoverage(s.kind, w, h, s.rx * scale, s.ry * scale, s.marginX, s.marginY, px, py);
          const value = Math.round(cov * 255);
          const at = ((s.v + py) * atlasWidth + s.u + px) * 4;
          pixels[at] = value;
          pixels[at + 1] = value;
          pixels[at + 2] = value;
          pixels[at + 3] = value;
        }
      }
    }
    (_this$shader2 = this.shader) === null || _this$shader2 === void 0 || _this$shader2.delete();
    (_this$image2 = this.image) === null || _this$image2 === void 0 || _this$image2.delete();
    this.image = this.CanvasKit.MakeImage({
      width: atlasWidth,
      height: atlasHeight,
      alphaType: this.CanvasKit.AlphaType.Premul,
      colorType: this.CanvasKit.ColorType.RGBA_8888,
      colorSpace: this.CanvasKit.ColorSpace.SRGB
    }, pixels, atlasWidth * 4);
    this.shader = (_this$image$makeShade = (_this$image3 = this.image) === null || _this$image3 === void 0 ? void 0 : _this$image3.makeShaderOptions(this.CanvasKit.TileMode.Clamp, this.CanvasKit.TileMode.Clamp, this.CanvasKit.FilterMode.Linear, this.CanvasKit.MipmapMode.None)) !== null && _this$image$makeShade !== void 0 ? _this$image$makeShade : null;
    this.laidOut = true;
    for (let i = 0; i < this.n; i++) {
      this.writeQuad(i);
    }
    this.verticesDirty = true;
  }
  // Direct writes: setPosition runs per frame and must not allocate.
  writePositions(index) {
    const s = this.sprites[this.spriteOf[index]];
    const l = this.anchors[index * 2] + s.left;
    const t = this.anchors[index * 2 + 1] + s.top;
    const r = l + s.cw / this.rasterScale;
    const b = t + s.ch / this.rasterScale;
    writeTriangles(this.positions, index * VERTICES_PER_SHAPE * 2, l, t, r, b);
  }
  writeQuad(index) {
    this.writePositions(index);
    const s = this.sprites[this.spriteOf[index]];
    writeTriangles(this.texs, index * VERTICES_PER_SHAPE * 2, s.u, s.v, s.u + s.cw, s.v + s.ch);
  }
};
var writeTriangles = (out, at, l, t, r, b) => {
  out[at] = l;
  out[at + 1] = t;
  out[at + 2] = r;
  out[at + 3] = t;
  out[at + 4] = r;
  out[at + 5] = b;
  out[at + 6] = l;
  out[at + 7] = t;
  out[at + 8] = r;
  out[at + 9] = b;
  out[at + 10] = l;
  out[at + 11] = b;
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkPicture.js
var JsiSkPicture = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "Picture");
  }
  makeShader(tmx, tmy, mode, localMatrix, tileRect) {
    return new JsiSkShader(this.CanvasKit, this.ref.makeShader(getEnum(this.CanvasKit, "TileMode", tmx), getEnum(this.CanvasKit, "TileMode", tmy), getEnum(this.CanvasKit, "FilterMode", mode), localMatrix ? JsiSkMatrix.fromValue(localMatrix) : void 0, tileRect ? JsiSkRect.fromValue(this.CanvasKit, tileRect) : void 0));
  }
  serialize() {
    const bytes = this.ref.serialize();
    if (bytes === null) {
      throw new SkiaInternalError("Picture.serialize: serialization failed");
    }
    return bytes;
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkRSXform.js
var JsiSkRSXform = class _JsiSkRSXform extends BaseHostObject {
  static fromValue(rsxform) {
    if (rsxform instanceof _JsiSkRSXform) {
      return rsxform.ref;
    }
    return Float32Array.of(rsxform.scos, rsxform.ssin, rsxform.tx, rsxform.ty);
  }
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "RSXform");
  }
  set(scos, ssin, tx, ty) {
    this.ref[0] = scos;
    this.ref[1] = ssin;
    this.ref[2] = tx;
    this.ref[3] = ty;
  }
  get scos() {
    return this.ref[0];
  }
  get ssin() {
    return this.ref[1];
  }
  get tx() {
    return this.ref[2];
  }
  get ty() {
    return this.ref[3];
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkCanvas.js
var JsiSkCanvas = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "Canvas");
  }
  drawRect(rect, paint) {
    this.ref.drawRect(JsiSkRect.fromValue(this.CanvasKit, rect), JsiSkPaint.fromValue(paint));
  }
  drawImage(image, x, y, paint) {
    this.ref.drawImage(JsiSkImage.fromValue(image), x, y, paint ? JsiSkPaint.fromValue(paint) : void 0);
  }
  drawImageRect(img, src, dest, paint, fastSample) {
    this.ref.drawImageRect(JsiSkImage.fromValue(img), JsiSkRect.fromValue(this.CanvasKit, src), JsiSkRect.fromValue(this.CanvasKit, dest), JsiSkPaint.fromValue(paint), fastSample);
  }
  drawImageCubic(img, left, top, B, C, paint) {
    this.ref.drawImageCubic(JsiSkImage.fromValue(img), left, top, B, C, paint ? JsiSkPaint.fromValue(paint) : paint);
  }
  drawImageOptions(img, left, top, fm, mm, paint) {
    this.ref.drawImageOptions(JsiSkImage.fromValue(img), left, top, getEnum(this.CanvasKit, "FilterMode", fm), getEnum(this.CanvasKit, "MipmapMode", mm), paint ? JsiSkPaint.fromValue(paint) : paint);
  }
  drawImageNine(img, center, dest, filter, paint) {
    this.ref.drawImageNine(JsiSkImage.fromValue(img), Array.from(JsiSkRect.fromValue(this.CanvasKit, center)), JsiSkRect.fromValue(this.CanvasKit, dest), getEnum(this.CanvasKit, "FilterMode", filter), paint ? JsiSkPaint.fromValue(paint) : paint);
  }
  drawImageRectCubic(img, src, dest, B, C, paint) {
    this.ref.drawImageRectCubic(JsiSkImage.fromValue(img), JsiSkRect.fromValue(this.CanvasKit, src), JsiSkRect.fromValue(this.CanvasKit, dest), B, C, paint ? JsiSkPaint.fromValue(paint) : paint);
  }
  drawImageRectOptions(img, src, dest, fm, mm, paint) {
    this.ref.drawImageRectOptions(JsiSkImage.fromValue(img), JsiSkRect.fromValue(this.CanvasKit, src), JsiSkRect.fromValue(this.CanvasKit, dest), getEnum(this.CanvasKit, "FilterMode", fm), getEnum(this.CanvasKit, "MipmapMode", mm), paint ? JsiSkPaint.fromValue(paint) : paint);
  }
  drawPaint(paint) {
    this.ref.drawPaint(JsiSkPaint.fromValue(paint));
  }
  drawLine(x0, y0, x1, y1, paint) {
    this.ref.drawLine(x0, y0, x1, y1, JsiSkPaint.fromValue(paint));
  }
  drawCircle(cx, cy, radius, paint) {
    this.ref.drawCircle(cx, cy, radius, JsiSkPaint.fromValue(paint));
  }
  drawVertices(verts, mode, paint) {
    this.ref.drawVertices(JsiSkVertices.fromValue(verts), getEnum(this.CanvasKit, "BlendMode", mode), JsiSkPaint.fromValue(paint));
  }
  drawPatch(cubics, colors, texs, mode, paint) {
    this.withPaint(paint, (p) => {
      this.ref.drawPatch(cubics.map(({
        x,
        y
      }) => [x, y]).flat(), colors !== null && colors !== void 0 ? colors : null, texs ? texs.flatMap((pt) => Array.from(JsiSkPoint.fromValue(pt))) : null, mode !== void 0 && mode !== null ? getEnum(this.CanvasKit, "BlendMode", mode) : null, p);
    });
  }
  // Draws with the caller's paint if given, otherwise with a temporary
  // CanvasKit paint that is deleted right after the call. Canvas wrappers
  // are rarely disposed, so caching the paint on them would leak it.
  withPaint(paint, draw) {
    if (paint) {
      draw(JsiSkPaint.fromValue(paint));
      return;
    }
    const defaultPaint = new this.CanvasKit.Paint();
    try {
      draw(defaultPaint);
    } finally {
      defaultPaint.delete();
    }
  }
  restoreToCount(saveCount) {
    this.ref.restoreToCount(saveCount);
  }
  getTotalMatrix() {
    return new JsiSkMatrix(this.CanvasKit, Float32Array.of(...this.ref.getTotalMatrix()));
  }
  drawPoints(mode, points, paint) {
    if (points.length === 0) {
      return;
    }
    this.ref.drawPoints(getEnum(this.CanvasKit, "PointMode", mode), points.map(({
      x,
      y
    }) => [x, y]).flat(), JsiSkPaint.fromValue(paint));
  }
  drawArc(oval, startAngle, sweepAngle, useCenter, paint) {
    this.ref.drawArc(JsiSkRect.fromValue(this.CanvasKit, oval), startAngle, sweepAngle, useCenter, JsiSkPaint.fromValue(paint));
  }
  drawRRect(rrect, paint) {
    this.ref.drawRRect(JsiSkRRect.fromValue(this.CanvasKit, rrect), JsiSkPaint.fromValue(paint));
  }
  drawDRRect(outer, inner, paint) {
    this.ref.drawDRRect(JsiSkRRect.fromValue(this.CanvasKit, outer), JsiSkRRect.fromValue(this.CanvasKit, inner), JsiSkPaint.fromValue(paint));
  }
  drawOval(oval, paint) {
    this.ref.drawOval(JsiSkRect.fromValue(this.CanvasKit, oval), JsiSkPaint.fromValue(paint));
  }
  drawPath(path, paint) {
    const p = JsiSkPath.pathFromValue(path);
    this.ref.drawPath(p, JsiSkPaint.fromValue(paint));
    p.delete();
  }
  drawText(str, x, y, paint, font) {
    this.ref.drawText(str, x, y, JsiSkPaint.fromValue(paint), JsiSkFont.fromValue(font));
  }
  drawTextBlob(blob, x, y, paint) {
    this.ref.drawTextBlob(JsiSkTextBlob.fromValue(blob), x, y, JsiSkPaint.fromValue(paint));
  }
  drawShapes(blob, paint) {
    JsiSkShapeBlob.fromValue(blob).draw(this.ref, paint ? JsiSkPaint.fromValue(paint) : null);
  }
  drawGlyphs(glyphs, positions, x, y, font, paint) {
    this.ref.drawGlyphs(glyphs, positions.map((p) => [p.x, p.y]).flat(), x, y, JsiSkFont.fromValue(font), JsiSkPaint.fromValue(paint));
  }
  drawSVG(svg, _width, _height) {
    const image = this.CanvasKit.MakeImageFromCanvasImageSource(svg.ref);
    this.ref.drawImage(image, 0, 0);
  }
  save() {
    return this.ref.save();
  }
  saveLayer(paint, bounds, backdrop, flags) {
    return this.ref.saveLayer(paint ? JsiSkPaint.fromValue(paint) : void 0, bounds ? JsiSkRect.fromValue(this.CanvasKit, bounds) : bounds, backdrop ? JsiSkImageFilter.fromValue(backdrop) : backdrop, flags);
  }
  restore() {
    this.ref.restore();
  }
  rotate(rotationInDegrees, rx, ry) {
    this.ref.rotate(rotationInDegrees, rx, ry);
  }
  scale(sx, sy) {
    this.ref.scale(sx, sy);
  }
  skew(sx, sy) {
    this.ref.skew(sx, sy);
  }
  translate(dx, dy) {
    this.ref.translate(dx, dy);
  }
  drawColor(color, blendMode) {
    this.ref.drawColor(color, blendMode !== void 0 ? getEnum(this.CanvasKit, "BlendMode", blendMode) : void 0);
  }
  clear(color) {
    this.ref.clear(color);
  }
  clipPath(path, op, doAntiAlias) {
    const p = JsiSkPath.pathFromValue(path);
    this.ref.clipPath(p, getEnum(this.CanvasKit, "PathOp", op), doAntiAlias);
    p.delete();
  }
  clipRect(rect, op, doAntiAlias) {
    this.ref.clipRect(JsiSkRect.fromValue(this.CanvasKit, rect), getEnum(this.CanvasKit, "PathOp", op), doAntiAlias);
  }
  clipRRect(rrect, op, doAntiAlias) {
    this.ref.clipRRect(JsiSkRRect.fromValue(this.CanvasKit, rrect), getEnum(this.CanvasKit, "PathOp", op), doAntiAlias);
  }
  concat(m) {
    this.ref.concat(Array.isArray(m) ? m : JsiSkMatrix.fromValue(m));
  }
  drawPicture(skp) {
    this.ref.drawPicture(JsiSkPicture.fromValue(skp));
  }
  drawAtlas(atlas, srcs, dsts, paint, blendMode, colors, sampling) {
    const src = srcs.flatMap((s) => Array.from(JsiSkRect.fromValue(this.CanvasKit, s)));
    const dst = dsts.flatMap((s) => Array.from(JsiSkRSXform.fromValue(s)));
    let cls;
    if (colors) {
      cls = new Uint32Array(colors.length);
      for (let i = 0; i < colors.length; i++) {
        const [r, g, b, a] = colors[i];
        cls[i] = this.CanvasKit.ColorAsInt(r * 255, g * 255, b * 255, a * 255);
      }
    }
    let ckSampling = {
      filter: this.CanvasKit.FilterMode.Linear,
      mipmap: this.CanvasKit.MipmapMode.None
    };
    if (sampling && isCubicSampling(sampling)) {
      ckSampling = sampling;
    } else if (sampling) {
      ckSampling = {
        filter: getEnum(this.CanvasKit, "FilterMode", sampling.filter),
        mipmap: sampling.mipmap !== void 0 ? getEnum(this.CanvasKit, "MipmapMode", sampling.mipmap) : this.CanvasKit.MipmapMode.None
      };
    }
    this.ref.drawAtlas(JsiSkImage.fromValue(atlas), src, dst, JsiSkPaint.fromValue(paint), blendMode !== void 0 && blendMode !== null ? getEnum(this.CanvasKit, "BlendMode", blendMode) : this.CanvasKit.BlendMode.DstOver, cls, ckSampling);
  }
  readPixels(srcX, srcY, imageInfo) {
    const pxInfo = {
      width: imageInfo.width,
      height: imageInfo.height,
      colorSpace: this.CanvasKit.ColorSpace.SRGB,
      alphaType: getEnum(this.CanvasKit, "AlphaType", imageInfo.alphaType),
      colorType: getEnum(this.CanvasKit, "ColorType", imageInfo.colorType)
    };
    return new Promise((resolve) => {
      const pixels = this.ref.readPixels(srcX, srcY, pxInfo);
      if (!pixels) {
        throw new SkiaValidationError("readPixels: this canvas has no pixels to read (it records a picture), or the rectangle lies outside of it");
      }
      resolve(pixels);
    });
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkSurface.js
function _defineProperty5(e, r, t) {
  return (r = _toPropertyKey5(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: true, configurable: true, writable: true }) : e[r] = t, e;
}
function _toPropertyKey5(t) {
  var i = _toPrimitive5(t, "string");
  return "symbol" == typeof i ? i : i + "";
}
function _toPrimitive5(t, r) {
  if ("object" != typeof t || !t) return t;
  var e = t[Symbol.toPrimitive];
  if (void 0 !== e) {
    var i = e.call(t, r || "default");
    if ("object" != typeof i) return i;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  return ("string" === r ? String : Number)(t);
}
var JsiSkSurface = class extends HostObject {
  constructor(CanvasKit, ref, lease) {
    super(CanvasKit, ref, "Surface");
    this.lease = lease;
    _defineProperty5(this, "canvas", void 0);
  }
  assertAlive() {
    if (this.lease && !this.lease.isAlive()) {
      throw new Error("The WebGL context this surface was created on was lost: create a new surface.");
    }
  }
  [Symbol.dispose]() {
    this.ref.dispose();
  }
  flush(_sync) {
    this.assertAlive();
    this.ref.flush();
  }
  flushAsync() {
    this.assertAlive();
    this.ref.flush();
    return Promise.resolve();
  }
  width() {
    return this.ref.width();
  }
  height() {
    return this.ref.height();
  }
  getCanvas() {
    this.assertAlive();
    if (!this.canvas) {
      this.canvas = new JsiSkCanvas(this.CanvasKit, this.ref.getCanvas());
    }
    return this.canvas;
  }
  asImage() {
    return this.makeImageSnapshot();
  }
  makeImageSnapshot(bounds, outputImage) {
    this.assertAlive();
    const image = this.ref.makeImageSnapshot(bounds ? Array.from(JsiSkRect.fromValue(this.CanvasKit, bounds)) : void 0);
    if (!image) {
      throw new SkiaValidationError("makeImageSnapshot: the bounds lie outside of the surface");
    }
    if (outputImage) {
      outputImage.ref = image;
    }
    return new JsiSkImage(this.CanvasKit, image);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/SharedWebGLContext.js
function _defineProperty6(e, r, t) {
  return (r = _toPropertyKey6(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: true, configurable: true, writable: true }) : e[r] = t, e;
}
function _toPropertyKey6(t) {
  var i = _toPrimitive6(t, "string");
  return "symbol" == typeof i ? i : i + "";
}
function _toPrimitive6(t, r) {
  if ("object" != typeof t || !t) return t;
  var e = t[Symbol.toPrimitive];
  if (void 0 !== e) {
    var i = e.call(t, r || "default");
    if ("object" != typeof i) return i;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  return ("string" === r ? String : Number)(t);
}
var deleteContextHandle = (CanvasKit, handle) => {
  CanvasKit.deleteContext(handle);
  CanvasKit.MakeWebGLContext(handle);
};
var makeSharedCanvas = () => {
  if (typeof OffscreenCanvas !== "undefined") {
    return new OffscreenCanvas(1, 1);
  }
  if (typeof document !== "undefined") {
    return document.createElement("canvas");
  }
  return null;
};
var getGL = (canvas) => {
  var _element$getContext;
  const element = canvas;
  return (_element$getContext = element.getContext("webgl2")) !== null && _element$getContext !== void 0 ? _element$getContext : element.getContext("webgl");
};
var MAX_SCREENS = 64;
var SharedWebGLContext = class {
  constructor(CanvasKit, canvas) {
    this.CanvasKit = CanvasKit;
    this.canvas = canvas;
    _defineProperty6(this, "gl", void 0);
    _defineProperty6(this, "handle", 0);
    _defineProperty6(this, "grContext", null);
    _defineProperty6(this, "generation", 0);
    _defineProperty6(this, "screens", /* @__PURE__ */ new Map());
    _defineProperty6(this, "restoreListeners", /* @__PURE__ */ new Set());
    _defineProperty6(this, "warnedAboutSurface", false);
    const handle = this.createHandle();
    const gl = getGL(canvas);
    if (!gl) {
      deleteContextHandle(CanvasKit, handle);
      throw new SkiaSurfaceUnavailableError("Could not create a WebGL context", "webgl");
    }
    this.gl = gl;
    this.build(handle);
    const target = canvas;
    target.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      this.release();
    });
    target.addEventListener("webglcontextrestored", () => {
      this.build(this.createHandle());
      this.restoreListeners.forEach((listener) => listener());
    });
  }
  // Registers the canvas's context with CanvasKit, creating the context the
  // first time. Emscripten enables the extensions and caches their objects
  // per registration, and a context loss invalidates both: a restored
  // context is registered anew.
  createHandle() {
    const handle = this.CanvasKit.GetWebGLContext(this.canvas);
    if (!handle) {
      throw new SkiaSurfaceUnavailableError("Could not create a WebGL context", "webgl");
    }
    return handle;
  }
  build(handle) {
    let grContext = null;
    try {
      grContext = this.CanvasKit.MakeWebGLContext(handle);
    } finally {
      if (!grContext) {
        deleteContextHandle(this.CanvasKit, handle);
      }
    }
    if (!grContext) {
      throw new SkiaSurfaceUnavailableError("Could not create a graphics context", "graphics");
    }
    this.handle = handle;
    this.grContext = grContext;
    this.generation++;
    this.gl.drawingBufferColorSpace = "display-p3";
  }
  // Frees everything built on the context. The GL objects are already gone
  // when the browser took the context away; what is released here is what
  // CanvasKit and Skia hold.
  release() {
    if (this.grContext) {
      this.grContext.releaseResourcesAndAbandonContext();
    }
    this.deleteScreens();
    if (this.grContext) {
      this.grContext.delete();
      this.grContext = null;
    }
    if (this.handle) {
      deleteContextHandle(this.CanvasKit, this.handle);
      this.handle = 0;
    }
  }
  /**
   * The graphics context to build surfaces on, or null while the WebGL
   * context is lost (the browser restores it, see onRestored()).
   */
  getGrContext() {
    if (!this.grContext || this.gl.isContextLost()) {
      return null;
    }
    return this.grContext;
  }
  deleteScreens() {
    this.screens.forEach((screen) => screen.ref.delete());
    this.screens.clear();
  }
  /**
   * A surface of the given size on the canvas's drawing buffer, in its
   * bottom-left corner. The buffer holds one frame at a time: draw, flush,
   * then present() it before the next draw.
   *
   * Null when there is nothing to draw on: the context is lost, or it can't
   * make a surface of that size (larger than the GPU allows, say).
   */
  acquireScreen(width, height) {
    const grContext = this.getGrContext();
    if (!grContext) {
      return null;
    }
    const {
      canvas,
      screens
    } = this;
    if (canvas.width < width || canvas.height < height) {
      this.deleteScreens();
      canvas.width = Math.max(canvas.width, width);
      canvas.height = Math.max(canvas.height, height);
    }
    const key = `${width}x${height}`;
    const known = screens.get(key);
    if (known) {
      screens.delete(key);
      screens.set(key, known);
      return known;
    }
    const surface = this.CanvasKit.MakeOnScreenGLSurface(grContext, width, height, this.CanvasKit.ColorSpace.SRGB);
    if (!surface) {
      if (!this.warnedAboutSurface) {
        this.warnedAboutSurface = true;
        console.warn(`[react-native-skia] Could not create a ${width}x${height} surface on the WebGL context: the canvas stays blank.`);
      }
      return null;
    }
    if (screens.size === MAX_SCREENS) {
      const leastRecent = screens.keys().next().value;
      screens.get(leastRecent).ref.delete();
      screens.delete(leastRecent);
    }
    const screen = new JsiSkSurface(this.CanvasKit, surface);
    screens.set(key, screen);
    return screen;
  }
  /**
   * Copies the frame just drawn on a surface of that size onto a view's
   * element.
   */
  present(ctx, width, height) {
    const {
      canvas
    } = this;
    ctx.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
  }
  /**
   * A lease on the current context, for a surface built on it now.
   */
  lease() {
    const {
      generation
    } = this;
    return {
      isAlive: () => generation === this.generation && this.getGrContext() !== null
    };
  }
  /**
   * Calls the listener each time the context was lost and is back, with
   * everything built on the old one gone. Returns the unsubscribe function.
   */
  onRestored(listener) {
    this.restoreListeners.add(listener);
    return () => {
      this.restoreListeners.delete(listener);
    };
  }
};
var contexts = /* @__PURE__ */ new WeakMap();
var getSharedWebGLContext = (CanvasKit) => {
  let shared = contexts.get(CanvasKit);
  if (!shared) {
    const canvas = makeSharedCanvas();
    if (!canvas) {
      return null;
    }
    shared = new SharedWebGLContext(CanvasKit, canvas);
    contexts.set(CanvasKit, shared);
  }
  return shared;
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkSurfaceFactory.js
var validateSize = (method, width, height) => {
  if (!(width >= 1 && height >= 1)) {
    throw new SkiaValidationError(`${method}: the size must be at least 1x1, got ${width}x${height}`);
  }
};
var JsiSkSurfaceFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  MakeRaster(width, height) {
    validateSize("MakeRaster", width, height);
    const surface = this.CanvasKit.MakeSurface(width, height);
    if (!surface) {
      throw new SkiaOutOfMemoryError(`MakeRaster: no memory for a ${width}x${height} surface`);
    }
    return new JsiSkSurface(this.CanvasKit, surface);
  }
  // A render target on the WebGL context the page shares with its views
  // (see SharedWebGLContext): no context of its own, and a snapshot of it
  // can be drawn by any view.
  MakeOffscreen(width, height) {
    validateSize("MakeOffscreen", width, height);
    const shared = getSharedWebGLContext(this.CanvasKit);
    if (!shared) {
      return this.MakeRaster(width, height);
    }
    const grContext = shared.getGrContext();
    if (!grContext) {
      return this.MakeRaster(width, height);
    }
    const surface = this.CanvasKit.MakeRenderTarget(grContext, width, height);
    if (!surface) {
      throw new SkiaOutOfMemoryError(`MakeOffscreen: no GPU memory for a ${width}x${height} surface`);
    }
    return new JsiSkSurface(this.CanvasKit, surface, shared.lease());
  }
  MakeFromGPUTexture(_texture) {
    return throwNotImplementedOnRNWeb();
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkContourMeasure.js
var JsiSkContourMeasure = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "ContourMeasure");
  }
  getPosTan(distance) {
    const posTan = this.ref.getPosTan(distance);
    return [new JsiSkPoint(this.CanvasKit, posTan.slice(0, 2)), new JsiSkPoint(this.CanvasKit, posTan.slice(2))];
  }
  getSegment(startD, stopD, startWithMoveTo) {
    const segment = this.ref.getSegment(startD, stopD, startWithMoveTo);
    const builder = new this.CanvasKit.PathBuilder(segment);
    segment.delete();
    return new JsiSkPath(this.CanvasKit, builder);
  }
  isClosed() {
    return this.ref.isClosed();
  }
  length() {
    return this.ref.length();
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkContourMeasureIter.js
var JsiSkContourMeasureIter = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "ContourMeasureIter");
  }
  next() {
    const result = this.ref.next();
    if (result === null) {
      return null;
    }
    return new JsiSkContourMeasure(this.CanvasKit, result);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkPictureRecorder.js
var JsiSkPictureRecorder = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "PictureRecorder");
  }
  beginRecording(bounds) {
    return new JsiSkCanvas(this.CanvasKit, this.ref.beginRecording(bounds ? JsiSkRect.fromValue(this.CanvasKit, bounds) : Float32Array.of(0, 0, 2e6, 2e6)));
  }
  finishRecordingAsPicture() {
    return new JsiSkPicture(this.CanvasKit, this.ref.finishRecordingAsPicture());
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkData.js
var JsiSkData = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "Data");
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkPictureFactory.js
var JsiSkPictureFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  Make(bytes) {
    if (bytes === null || typeof bytes !== "object") {
      throw new TypeError("Picture.Make expects an SkData, a Uint8Array or an ArrayBuffer");
    }
    const data = bytes instanceof Uint8Array || bytes instanceof ArrayBuffer ? bytes : JsiSkData.fromValue(bytes);
    const pic = this.CanvasKit.MakePicture(data);
    if (pic === null) {
      throw new SkiaDecodeError("Picture.Make: the data is not a serialized picture", "picture");
    }
    return new JsiSkPicture(this.CanvasKit, pic);
  }
  MakeEmpty() {
    const recorder = new this.CanvasKit.PictureRecorder();
    recorder.beginRecording(this.CanvasKit.XYWHRect(0, 0, 0, 0));
    const pic = recorder.finishRecordingAsPicture();
    recorder.delete();
    return new JsiSkPicture(this.CanvasKit, pic);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkPathFactory.js
var pinT = (t) => Math.min(Math.max(t, 0), 1);
var PathVerbArity = [2, 2, 4, 5, 6, 0];
var PathVerbNames = ["move", "line", "quad", "conic", "cubic", "close"];
var validatePathCommands = (cmds) => {
  cmds.forEach((cmd, i) => {
    if (cmd.length < 1) {
      throw new TypeError(`MakeFromCmds: command ${i} is an empty array`);
    }
    const verb = cmd[0];
    const arity = PathVerbArity[verb];
    if (arity === void 0) {
      throw new TypeError(`MakeFromCmds: command ${i} has an unknown verb ${verb}`);
    }
    if (cmd.length < arity + 1) {
      throw new TypeError(`MakeFromCmds: command ${i} (${PathVerbNames[verb]}) needs ${arity} numbers, got ${cmd.length - 1}`);
    }
  });
};
var JsiSkPathFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  Make() {
    return new JsiSkPath(this.CanvasKit, new this.CanvasKit.PathBuilder());
  }
  MakeFromSVGString(str) {
    const path = this.CanvasKit.Path.MakeFromSVGString(str);
    if (path === null) {
      throw new SkiaDecodeError(`MakeFromSVGString: invalid SVG path string "${str.length > 64 ? str.slice(0, 64) + "..." : str}"`, "path");
    }
    const result = new JsiSkPath(this.CanvasKit, new this.CanvasKit.PathBuilder(path));
    path.delete();
    return result;
  }
  MakeFromOp(one, two, op) {
    const p1 = JsiSkPath.fromValue(one).snapshot();
    const p2 = JsiSkPath.fromValue(two).snapshot();
    const path = this.CanvasKit.Path.MakeFromOp(p1, p2, getEnum(this.CanvasKit, "PathOp", op));
    p1.delete();
    p2.delete();
    if (path === null) {
      return null;
    }
    const result = new JsiSkPath(this.CanvasKit, new this.CanvasKit.PathBuilder(path));
    path.delete();
    return result;
  }
  MakeFromCmds(cmds) {
    validatePathCommands(cmds);
    const path = this.CanvasKit.Path.MakeFromCmds(cmds.flat());
    if (path === null) {
      throw new TypeError("MakeFromCmds: invalid path commands");
    }
    const result = new JsiSkPath(this.CanvasKit, new this.CanvasKit.PathBuilder(path));
    path.delete();
    return result;
  }
  MakeFromText(_text, _x, _y, _font) {
    return throwNotImplementedOnRNWeb();
  }
  // Static shape factories
  Rect(rect, isCCW) {
    const builder = new this.CanvasKit.PathBuilder();
    builder.addRect(JsiSkRect.fromValue(this.CanvasKit, rect), isCCW);
    return new JsiSkPath(this.CanvasKit, builder);
  }
  Oval(rect, isCCW, startIndex) {
    const builder = new this.CanvasKit.PathBuilder();
    builder.addOval(JsiSkRect.fromValue(this.CanvasKit, rect), isCCW, startIndex);
    return new JsiSkPath(this.CanvasKit, builder);
  }
  Circle(x, y, r) {
    const builder = new this.CanvasKit.PathBuilder();
    builder.addCircle(x, y, r);
    return new JsiSkPath(this.CanvasKit, builder);
  }
  RRect(rrect, isCCW) {
    const builder = new this.CanvasKit.PathBuilder();
    builder.addRRect(JsiSkRRect.fromValue(this.CanvasKit, rrect), isCCW);
    return new JsiSkPath(this.CanvasKit, builder);
  }
  Line(p1, p2) {
    const builder = new this.CanvasKit.PathBuilder();
    const pt1 = JsiSkPoint.fromValue(p1);
    const pt2 = JsiSkPoint.fromValue(p2);
    builder.moveTo(pt1[0], pt1[1]);
    builder.lineTo(pt2[0], pt2[1]);
    return new JsiSkPath(this.CanvasKit, builder);
  }
  Polygon(points, close) {
    const builder = new this.CanvasKit.PathBuilder();
    builder.addPolygon(points.map((p) => Array.from(JsiSkPoint.fromValue(p))).flat(), close);
    return new JsiSkPath(this.CanvasKit, builder);
  }
  // Static path operations
  Stroke(srcPath, opts) {
    const path = JsiSkPath.fromValue(srcPath).snapshot();
    const result = path.makeStroked(opts === void 0 ? void 0 : {
      width: opts.width,
      // eslint-disable-next-line camelcase
      miter_limit: opts.miter_limit,
      precision: opts.precision,
      join: optEnum(this.CanvasKit, "StrokeJoin", opts.join),
      cap: optEnum(this.CanvasKit, "StrokeCap", opts.cap)
    });
    path.delete();
    if (result === null) {
      return null;
    }
    const r = new JsiSkPath(this.CanvasKit, new this.CanvasKit.PathBuilder(result));
    result.delete();
    return r;
  }
  Trim(srcPath, start, end, isComplement) {
    const startT = pinT(start);
    const stopT = pinT(end);
    const path = JsiSkPath.fromValue(srcPath).snapshot();
    if (startT <= 0 && stopT >= 1 && !isComplement) {
      const r2 = new JsiSkPath(this.CanvasKit, new this.CanvasKit.PathBuilder(path));
      path.delete();
      return r2;
    }
    const result = path.makeTrimmed(startT, stopT, isComplement);
    path.delete();
    if (result === null) {
      return null;
    }
    const r = new JsiSkPath(this.CanvasKit, new this.CanvasKit.PathBuilder(result));
    result.delete();
    return r;
  }
  Simplify(srcPath) {
    const path = JsiSkPath.fromValue(srcPath).snapshot();
    const result = path.makeSimplified();
    path.delete();
    if (result === null) {
      return null;
    }
    const r = new JsiSkPath(this.CanvasKit, new this.CanvasKit.PathBuilder(result));
    result.delete();
    return r;
  }
  Dash(srcPath, on, off, phase) {
    const path = JsiSkPath.fromValue(srcPath).snapshot();
    const result = path.makeDashed(on, off, phase);
    path.delete();
    if (result === null) {
      return null;
    }
    const r = new JsiSkPath(this.CanvasKit, new this.CanvasKit.PathBuilder(result));
    result.delete();
    return r;
  }
  AsWinding(srcPath) {
    const path = JsiSkPath.fromValue(srcPath).snapshot();
    const result = path.makeAsWinding();
    path.delete();
    if (result === null) {
      return null;
    }
    const r = new JsiSkPath(this.CanvasKit, new this.CanvasKit.PathBuilder(result));
    result.delete();
    return r;
  }
  Interpolate(start, end, weight) {
    const p1 = JsiSkPath.fromValue(start).snapshot();
    const p2 = JsiSkPath.fromValue(end).snapshot();
    const path = this.CanvasKit.Path.MakeFromPathInterpolation(p1, p2, weight);
    p1.delete();
    p2.delete();
    if (path === null) {
      return null;
    }
    const r = new JsiSkPath(this.CanvasKit, new this.CanvasKit.PathBuilder(path));
    path.delete();
    return r;
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkPathBuilder.js
var JsiSkPathBuilder = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "PathBuilder");
  }
  // Movement methods
  moveTo(x, y) {
    this.ref.moveTo(x, y);
    return this;
  }
  rMoveTo(x, y) {
    this.ref.rMoveTo(x, y);
    return this;
  }
  lineTo(x, y) {
    this.ref.lineTo(x, y);
    return this;
  }
  rLineTo(x, y) {
    this.ref.rLineTo(x, y);
    return this;
  }
  // Curve methods
  quadTo(x1, y1, x2, y2) {
    this.ref.quadTo(x1, y1, x2, y2);
    return this;
  }
  rQuadTo(x1, y1, x2, y2) {
    this.ref.rQuadTo(x1, y1, x2, y2);
    return this;
  }
  conicTo(x1, y1, x2, y2, w) {
    this.ref.conicTo(x1, y1, x2, y2, w);
    return this;
  }
  rConicTo(x1, y1, x2, y2, w) {
    this.ref.rConicTo(x1, y1, x2, y2, w);
    return this;
  }
  cubicTo(x1, y1, x2, y2, x3, y3) {
    this.ref.cubicTo(x1, y1, x2, y2, x3, y3);
    return this;
  }
  rCubicTo(x1, y1, x2, y2, x3, y3) {
    this.ref.rCubicTo(x1, y1, x2, y2, x3, y3);
    return this;
  }
  close() {
    this.ref.close();
    return this;
  }
  // Arc methods
  arcToOval(oval, startAngleInDegrees, sweepAngleInDegrees, forceMoveTo) {
    this.ref.arcToOval(JsiSkRect.fromValue(this.CanvasKit, oval), startAngleInDegrees, sweepAngleInDegrees, forceMoveTo);
    return this;
  }
  arcToRotated(rx, ry, xAxisRotateInDegrees, useSmallArc, isCCW, x, y) {
    this.ref.arcToRotated(rx, ry, xAxisRotateInDegrees, useSmallArc, isCCW, x, y);
    return this;
  }
  rArcTo(rx, ry, xAxisRotateInDegrees, useSmallArc, isCCW, dx, dy) {
    this.ref.rArcTo(rx, ry, xAxisRotateInDegrees, useSmallArc, isCCW, dx, dy);
    return this;
  }
  arcToTangent(x1, y1, x2, y2, radius) {
    this.ref.arcToTangent(x1, y1, x2, y2, radius);
    return this;
  }
  // Shape methods
  addRect(rect, isCCW) {
    this.ref.addRect(JsiSkRect.fromValue(this.CanvasKit, rect), isCCW);
    return this;
  }
  addOval(oval, isCCW, startIndex) {
    this.ref.addOval(JsiSkRect.fromValue(this.CanvasKit, oval), isCCW, startIndex);
    return this;
  }
  addArc(oval, startAngleInDegrees, sweepAngleInDegrees) {
    this.ref.addArc(JsiSkRect.fromValue(this.CanvasKit, oval), startAngleInDegrees, sweepAngleInDegrees);
    return this;
  }
  addRRect(rrect, isCCW) {
    this.ref.addRRect(JsiSkRRect.fromValue(this.CanvasKit, rrect), isCCW);
    return this;
  }
  addCircle(x, y, r, isCCW) {
    this.ref.addCircle(x, y, r, isCCW);
    return this;
  }
  addPoly(points, close) {
    this.ref.addPolygon(points.map((p) => Array.from(JsiSkPoint.fromValue(p))).flat(), close);
    return this;
  }
  addPath(src, matrix, extend = false) {
    const srcPath = JsiSkPath.pathFromValue(src);
    const args = [srcPath, ...matrix ? JsiSkMatrix.fromValue(matrix) : [], extend];
    this.ref.addPath(...args);
    srcPath.delete();
    return this;
  }
  // Configuration methods
  setFillType(fill) {
    this.ref.setFillType(getEnum(this.CanvasKit, "FillType", fill));
    return this;
  }
  setIsVolatile(_isVolatile) {
    return this;
  }
  reset() {
    const newBuilder = new this.CanvasKit.PathBuilder();
    if (this.ref !== null && typeof this.ref === "object" && "delete" in this.ref && typeof this.ref.delete === "function") {
      this.ref.delete();
    }
    this.ref = newBuilder;
    return this;
  }
  offset(dx, dy) {
    this.ref.offset(dx, dy);
    return this;
  }
  transform(m) {
    const matrix = toMatrix3x3(m);
    this.ref.transform(matrix);
    return this;
  }
  // Query methods
  computeBounds() {
    return new JsiSkRect(this.CanvasKit, this.ref.getBounds());
  }
  isEmpty() {
    return this.ref.isEmpty();
  }
  getLastPt() {
    const count = this.ref.countPoints();
    if (count === 0) {
      return {
        x: 0,
        y: 0
      };
    }
    const path = this.ref.snapshot();
    const pt = path.getPoint(count - 1);
    path.delete();
    return {
      x: pt[0],
      y: pt[1]
    };
  }
  countPoints() {
    return this.ref.countPoints();
  }
  // Build methods
  build() {
    const path = this.ref.snapshot();
    const builder = new this.CanvasKit.PathBuilder(path);
    path.delete();
    return new JsiSkPath(this.CanvasKit, builder);
  }
  detach() {
    const path = this.ref.detach();
    const builder = new this.CanvasKit.PathBuilder(path);
    path.delete();
    return new JsiSkPath(this.CanvasKit, builder);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkPathBuilderFactory.js
var JsiSkPathBuilderFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  Make() {
    return new JsiSkPathBuilder(this.CanvasKit, new this.CanvasKit.PathBuilder());
  }
  MakeFromPath(path) {
    const srcBuilder = JsiSkPath.fromValue(path);
    const srcPath = srcBuilder.snapshot();
    const builder = new this.CanvasKit.PathBuilder(srcPath);
    srcPath.delete();
    return new JsiSkPathBuilder(this.CanvasKit, builder);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkColorFilterFactory.js
var JsiSkColorFilterFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  MakeMatrix(cMatrix) {
    return new JsiSkColorFilter(this.CanvasKit, this.CanvasKit.ColorFilter.MakeMatrix(cMatrix));
  }
  MakeBlend(color, mode) {
    return new JsiSkColorFilter(this.CanvasKit, this.CanvasKit.ColorFilter.MakeBlend(color, getEnum(this.CanvasKit, "BlendMode", mode)));
  }
  MakeCompose(outer, inner) {
    return new JsiSkColorFilter(this.CanvasKit, this.CanvasKit.ColorFilter.MakeCompose(JsiSkColorFilter.fromValue(outer), JsiSkColorFilter.fromValue(inner)));
  }
  MakeLerp(t, dst, src) {
    return new JsiSkColorFilter(this.CanvasKit, this.CanvasKit.ColorFilter.MakeLerp(t, JsiSkColorFilter.fromValue(dst), JsiSkColorFilter.fromValue(src)));
  }
  MakeLinearToSRGBGamma() {
    return new JsiSkColorFilter(this.CanvasKit, this.CanvasKit.ColorFilter.MakeLinearToSRGBGamma());
  }
  MakeSRGBToLinearGamma() {
    return new JsiSkColorFilter(this.CanvasKit, this.CanvasKit.ColorFilter.MakeSRGBToLinearGamma());
  }
  MakeLuma() {
    return new JsiSkColorFilter(this.CanvasKit, this.CanvasKit.ColorFilter.MakeLuma());
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkTypefaceFactory.js
var JsiSkTypefaceFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  MakeFromData(data) {
    const tf = this.CanvasKit.Typeface.MakeFreeTypeFaceFromData(JsiSkTypeface.fromValue(data));
    if (tf === null) {
      throw new SkiaDecodeError("Typeface.MakeFromData: the data is not a font Skia can read", "typeface");
    }
    return new JsiSkTypeface(this.CanvasKit, tf);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkMaskFilterFactory.js
var JsiSkMaskFilterFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  MakeBlur(style, sigma, respectCTM) {
    return new JsiSkMaskFilter(this.CanvasKit, this.CanvasKit.MaskFilter.MakeBlur(getEnum(this.CanvasKit, "BlurStyle", style), sigma, respectCTM));
  }
};

// node_modules/react-native-skia/lib/module/skia/web/SkSLErrorText.js
var parseSkSLErrorText = (errorText) => {
  const messages = [];
  let echoed = false;
  let truncated = false;
  for (const line of errorText.split("\n")) {
    const match = /^(error|warning): (?:(\d+): )?(.*)$/.exec(line);
    if (match) {
      messages.push({
        type: match[1],
        lineNum: match[2] !== void 0 ? parseInt(match[2], 10) : 0,
        linePos: 0,
        message: match[3]
      });
      echoed = false;
      continue;
    }
    if (messages.length === 0) {
      continue;
    }
    if (!echoed) {
      echoed = true;
      truncated = line.startsWith("...");
      continue;
    }
    const last = messages[messages.length - 1];
    if (/^[ .^]*\^[ .^]*$/.test(line) && !truncated && last.linePos === 0) {
      last.linePos = line.indexOf("^") + 1;
    }
  }
  if (messages.length === 0 && errorText.length > 0) {
    messages.push({
      type: "error",
      message: errorText,
      lineNum: 0,
      linePos: 0
    });
  }
  return messages;
};
var describeSkSLErrors = (messages) => "SkSL compilation failed:\n" + messages.map((m) => m.lineNum > 0 ? `${m.lineNum}: ${m.message}` : m.message).join("\n");

// node_modules/react-native-skia/lib/module/skia/web/JsiSkRuntimeEffect.js
var JsiSkRuntimeEffect = class extends HostObject {
  constructor(CanvasKit, ref, sksl) {
    super(CanvasKit, ref, "RuntimeEffect");
    this.sksl = sksl;
  }
  source() {
    return this.sksl;
  }
  makeShader(uniforms, localMatrix) {
    return new JsiSkShader(this.CanvasKit, this.ref.makeShader(uniforms, localMatrix !== void 0 ? JsiSkMatrix.fromValue(localMatrix) : localMatrix));
  }
  makeShaderWithChildren(uniforms, children, localMatrix) {
    return new JsiSkShader(this.CanvasKit, this.ref.makeShaderWithChildren(uniforms, children === null || children === void 0 ? void 0 : children.map((child) => JsiSkShader.fromValue(child)), localMatrix !== void 0 ? JsiSkMatrix.fromValue(localMatrix) : localMatrix));
  }
  getUniform(index) {
    return this.ref.getUniform(index);
  }
  getUniformCount() {
    return this.ref.getUniformCount();
  }
  getUniformFloatCount() {
    return this.ref.getUniformFloatCount();
  }
  getUniformName(index) {
    return this.ref.getUniformName(index);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkRuntimeEffectFactory.js
var JsiSkRuntimeEffectFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  Make(sksl) {
    let errorText = "";
    const re = this.CanvasKit.RuntimeEffect.Make(sksl, (error) => {
      errorText += error;
    });
    if (re === null) {
      const messages = parseSkSLErrorText(errorText);
      throw new SkSLCompilationError(describeSkSLErrors(messages), messages);
    }
    return new JsiSkRuntimeEffect(this.CanvasKit, re, sksl);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkImageFilterFactory.js
var JsiSkImageFilterFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  MakeRuntimeShaderWithChildren(_builder, _sampleRadius, _childShaderNames, _inputs) {
    throw throwNotImplementedOnRNWeb();
  }
  MakeArithmetic(_k1, _k2, _k3, _k4, _enforcePMColor, _background, _foreground, _cropRect) {
    throw throwNotImplementedOnRNWeb();
  }
  MakeCrop(_rect, _tileMode, _input) {
    throw throwNotImplementedOnRNWeb();
  }
  MakeEmpty() {
    throw throwNotImplementedOnRNWeb();
  }
  MakeImage(_image, _srcRect, _dstRect, _filterMode, _mipmap) {
    throw throwNotImplementedOnRNWeb();
  }
  MakeMagnifier(_lensBounds, _zoomAmount, _inset, _filterMode, _mipmap, _input, _cropRect) {
    throw throwNotImplementedOnRNWeb();
  }
  MakeMatrixConvolution(_kernelSizeX, _kernelSizeY, _kernel, _gain, _bias, _kernelOffsetX, _kernelOffsetY, _tileMode, _convolveAlpha, _input, _cropRect) {
    throw throwNotImplementedOnRNWeb();
  }
  MakeMatrixTransform(_matrix, _filterMode, _mipmap, _input) {
    throw throwNotImplementedOnRNWeb();
  }
  MakeMerge(_filters, _cropRect) {
    throw throwNotImplementedOnRNWeb();
  }
  MakePicture(_picture, _targetRect) {
    throw throwNotImplementedOnRNWeb();
  }
  MakeTile(_src, _dst, _input) {
    throw throwNotImplementedOnRNWeb();
  }
  MakeDistantLitDiffuse(_direction, _lightColor, _surfaceScale, _kd, _input, _cropRect) {
    throw throwNotImplementedOnRNWeb();
  }
  MakePointLitDiffuse(_location, _lightColor, _surfaceScale, _kd, _input, _cropRect) {
    throw throwNotImplementedOnRNWeb();
  }
  MakeSpotLitDiffuse(_location, _target, _falloffExponent, _cutoffAngle, _lightColor, _surfaceScale, _kd, _input, _cropRect) {
    throw throwNotImplementedOnRNWeb();
  }
  MakeDistantLitSpecular(_direction, _lightColor, _surfaceScale, _ks, _shininess, _input, _cropRect) {
    throw throwNotImplementedOnRNWeb();
  }
  MakePointLitSpecular(_location, _lightColor, _surfaceScale, _ks, _shininess, _input, _cropRect) {
    throw throwNotImplementedOnRNWeb();
  }
  MakeSpotLitSpecular(_location, _target, _falloffExponent, _cutoffAngle, _lightColor, _surfaceScale, _ks, _shininess, _input, _cropRect) {
    throw throwNotImplementedOnRNWeb();
  }
  MakeOffset(dx, dy, input, cropRect) {
    const inputFilter = input === null || input === void 0 ? null : JsiSkImageFilter.fromValue(input);
    if (cropRect) {
      console.warn("cropRect is not supported on React Native Web for MakeOffset");
    }
    const filter = this.CanvasKit.ImageFilter.MakeOffset(dx, dy, inputFilter);
    return new JsiSkImageFilter(this.CanvasKit, filter);
  }
  MakeDisplacementMap(channelX, channelY, scale, in1, input, cropRect) {
    const inputFilter = input === null || input === void 0 ? null : JsiSkImageFilter.fromValue(input);
    if (cropRect) {
      console.warn("cropRect is not supported on React Native Web for MakeDisplacementMap");
    }
    const filter = this.CanvasKit.ImageFilter.MakeDisplacementMap(getEnum(this.CanvasKit, "ColorChannel", channelX), getEnum(this.CanvasKit, "ColorChannel", channelY), scale, JsiSkImageFilter.fromValue(in1), inputFilter);
    return new JsiSkImageFilter(this.CanvasKit, filter);
  }
  MakeShader(shader, dither, cropRect) {
    if (dither !== void 0) {
      console.warn("dither parameter is not supported on React Native Web for MakeShader");
    }
    if (cropRect) {
      console.warn("cropRect is not supported on React Native Web for MakeShader");
    }
    const filter = this.CanvasKit.ImageFilter.MakeShader(JsiSkImageFilter.fromValue(shader));
    return new JsiSkImageFilter(this.CanvasKit, filter);
  }
  MakeBlur(sigmaX, sigmaY, mode, input, cropRect) {
    if (cropRect) {
      console.warn("cropRect is not supported on React Native Web for MakeBlur");
    }
    return new JsiSkImageFilter(this.CanvasKit, this.CanvasKit.ImageFilter.MakeBlur(sigmaX, sigmaY, getEnum(this.CanvasKit, "TileMode", mode), input === null || input === void 0 ? null : JsiSkImageFilter.fromValue(input)));
  }
  MakeColorFilter(colorFilter, input, cropRect) {
    if (cropRect) {
      console.warn("cropRect is not supported on React Native Web for MakeColorFilter");
    }
    return new JsiSkImageFilter(this.CanvasKit, this.CanvasKit.ImageFilter.MakeColorFilter(JsiSkColorFilter.fromValue(colorFilter), input === null || input === void 0 ? null : JsiSkImageFilter.fromValue(input)));
  }
  MakeCompose(outer, inner) {
    return new JsiSkImageFilter(this.CanvasKit, this.CanvasKit.ImageFilter.MakeCompose(outer === null ? null : JsiSkImageFilter.fromValue(outer), inner === null ? null : JsiSkImageFilter.fromValue(inner)));
  }
  MakeDropShadow(dx, dy, sigmaX, sigmaY, color, input, cropRect) {
    const inputFilter = input === null || input === void 0 ? null : JsiSkImageFilter.fromValue(input);
    if (cropRect) {
      console.warn("cropRect is not supported on React Native Web for MakeDropShadow");
    }
    const filter = this.CanvasKit.ImageFilter.MakeDropShadow(dx, dy, sigmaX, sigmaY, color, inputFilter);
    return new JsiSkImageFilter(this.CanvasKit, filter);
  }
  MakeDropShadowOnly(dx, dy, sigmaX, sigmaY, color, input, cropRect) {
    const inputFilter = input === null || input === void 0 ? null : JsiSkImageFilter.fromValue(input);
    if (cropRect) {
      console.warn("cropRect is not supported on React Native Web for MakeDropShadowOnly");
    }
    const filter = this.CanvasKit.ImageFilter.MakeDropShadowOnly(dx, dy, sigmaX, sigmaY, color, inputFilter);
    return new JsiSkImageFilter(this.CanvasKit, filter);
  }
  MakeErode(rx, ry, input, cropRect) {
    const inputFilter = input === null || input === void 0 ? null : JsiSkImageFilter.fromValue(input);
    if (cropRect) {
      console.warn("cropRect is not supported on React Native Web for MakeErode");
    }
    const filter = this.CanvasKit.ImageFilter.MakeErode(rx, ry, inputFilter);
    return new JsiSkImageFilter(this.CanvasKit, filter);
  }
  MakeDilate(rx, ry, input, cropRect) {
    const inputFilter = input === null || input === void 0 ? null : JsiSkImageFilter.fromValue(input);
    if (cropRect) {
      console.warn("cropRect is not supported on React Native Web for MakeDilate");
    }
    const filter = this.CanvasKit.ImageFilter.MakeDilate(rx, ry, inputFilter);
    return new JsiSkImageFilter(this.CanvasKit, filter);
  }
  MakeBlend(mode, background, foreground, cropRect) {
    const inputFilter = foreground === null || foreground === void 0 ? null : JsiSkImageFilter.fromValue(foreground);
    if (cropRect) {
      console.warn("cropRect is not supported on React Native Web for MakeBlend");
    }
    const filter = this.CanvasKit.ImageFilter.MakeBlend(getEnum(this.CanvasKit, "BlendMode", mode), JsiSkImageFilter.fromValue(background), inputFilter);
    return new JsiSkImageFilter(this.CanvasKit, filter);
  }
  MakeRuntimeShader(_builder, _childShaderName, _input) {
    return throwNotImplementedOnRNWeb();
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkShaderFactory.js
var JsiSkShaderFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  MakeLinearGradient(start, end, colors, pos, mode, localMatrix, flags) {
    return new JsiSkShader(this.CanvasKit, this.CanvasKit.Shader.MakeLinearGradient(JsiSkPoint.fromValue(start), JsiSkPoint.fromValue(end), colors, pos, getEnum(this.CanvasKit, "TileMode", mode), localMatrix === void 0 ? void 0 : JsiSkMatrix.fromValue(localMatrix), flags));
  }
  MakeRadialGradient(center, radius, colors, pos, mode, localMatrix, flags) {
    return new JsiSkShader(this.CanvasKit, this.CanvasKit.Shader.MakeRadialGradient(JsiSkPoint.fromValue(center), radius, colors, pos, getEnum(this.CanvasKit, "TileMode", mode), localMatrix === void 0 ? void 0 : JsiSkMatrix.fromValue(localMatrix), flags));
  }
  MakeTwoPointConicalGradient(start, startRadius, end, endRadius, colors, pos, mode, localMatrix, flags) {
    return new JsiSkShader(this.CanvasKit, this.CanvasKit.Shader.MakeTwoPointConicalGradient(JsiSkPoint.fromValue(start), startRadius, JsiSkPoint.fromValue(end), endRadius, colors, pos, getEnum(this.CanvasKit, "TileMode", mode), localMatrix === void 0 ? void 0 : JsiSkMatrix.fromValue(localMatrix), flags));
  }
  MakeSweepGradient(cx, cy, colors, pos, mode, localMatrix, flags, startAngleInDegrees, endAngleInDegrees) {
    return new JsiSkShader(this.CanvasKit, this.CanvasKit.Shader.MakeSweepGradient(cx, cy, colors, pos, getEnum(this.CanvasKit, "TileMode", mode), localMatrix === void 0 || localMatrix === null ? void 0 : JsiSkMatrix.fromValue(localMatrix), flags, startAngleInDegrees, endAngleInDegrees));
  }
  MakeTurbulence(baseFreqX, baseFreqY, octaves, seed, tileW, tileH) {
    return new JsiSkShader(this.CanvasKit, this.CanvasKit.Shader.MakeTurbulence(baseFreqX, baseFreqY, octaves, seed, tileW, tileH));
  }
  MakeFractalNoise(baseFreqX, baseFreqY, octaves, seed, tileW, tileH) {
    return new JsiSkShader(this.CanvasKit, this.CanvasKit.Shader.MakeFractalNoise(baseFreqX, baseFreqY, octaves, seed, tileW, tileH));
  }
  MakeBlend(mode, one, two) {
    return new JsiSkShader(this.CanvasKit, this.CanvasKit.Shader.MakeBlend(getEnum(this.CanvasKit, "BlendMode", mode), JsiSkShader.fromValue(one), JsiSkShader.fromValue(two)));
  }
  MakeColor(color) {
    return new JsiSkShader(this.CanvasKit, this.CanvasKit.Shader.MakeColor(color, this.CanvasKit.ColorSpace.SRGB));
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkPathEffectFactory.js
var JsiSkPathEffectFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  MakeCorner(radius) {
    const pe = this.CanvasKit.PathEffect.MakeCorner(radius);
    if (pe === null) {
      return null;
    }
    return new JsiSkPathEffect(this.CanvasKit, pe);
  }
  MakeDash(intervals, phase) {
    const pe = this.CanvasKit.PathEffect.MakeDash(intervals, phase);
    if (pe === null) {
      throw new SkiaValidationError("MakeDash: the intervals must be an even count of non-negative numbers whose sum is positive");
    }
    return new JsiSkPathEffect(this.CanvasKit, pe);
  }
  MakeDiscrete(segLength, dev, seedAssist) {
    const pe = this.CanvasKit.PathEffect.MakeDiscrete(segLength, dev, seedAssist);
    if (pe === null) {
      throw new SkiaValidationError("MakeDiscrete: segLength must be positive");
    }
    return new JsiSkPathEffect(this.CanvasKit, pe);
  }
  MakeCompose(_outer, _inner) {
    return throwNotImplementedOnRNWeb();
  }
  MakeSum(_outer, _inner) {
    return throwNotImplementedOnRNWeb();
  }
  MakeLine2D(width, matrix) {
    const pe = this.CanvasKit.PathEffect.MakeLine2D(width, JsiSkMatrix.fromValue(matrix));
    if (pe === null) {
      throw new SkiaValidationError("MakeLine2D: the width must be 0 or more and the matrix invertible");
    }
    return new JsiSkPathEffect(this.CanvasKit, pe);
  }
  MakePath1D(path, advance, phase, style) {
    const p = JsiSkPath.pathFromValue(path);
    const pe = this.CanvasKit.PathEffect.MakePath1D(p, advance, phase, getEnum(this.CanvasKit, "Path1DEffect", style));
    p.delete();
    if (pe === null) {
      throw new SkiaValidationError("MakePath1D: the advance must be positive and the path not empty");
    }
    return new JsiSkPathEffect(this.CanvasKit, pe);
  }
  MakePath2D(matrix, path) {
    const p = JsiSkPath.pathFromValue(path);
    const pe = this.CanvasKit.PathEffect.MakePath2D(JsiSkMatrix.fromValue(matrix), p);
    p.delete();
    if (pe === null) {
      throw new SkiaValidationError("MakePath2D: the matrix must be invertible");
    }
    return new JsiSkPathEffect(this.CanvasKit, pe);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkDataFactory.js
var JsiSkDataFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  fromURI(uri) {
    return fetch(uri).then((response) => {
      if (!response.ok) {
        if (response.status === 404 || response.status === 410) {
          throw new SkiaError(`fromURI: no resource at ${uri}`, "NotFoundError");
        }
        throw new TypeError(`fromURI: could not load ${uri} (HTTP ${response.status})`);
      }
      return response.arrayBuffer();
    }).then((data) => new JsiSkData(this.CanvasKit, data));
  }
  /**
   * Creates a new Data object from a byte array.
   * @param bytes An array of bytes representing the data
   */
  fromBytes(bytes) {
    return new JsiSkData(this.CanvasKit, bytes);
  }
  /**
   * Creates a new Data object from a base64 encoded string.
   * @param base64 A Base64 encoded string representing the data
   */
  fromBase64(base64) {
    let decoded;
    try {
      decoded = atob(base64);
    } catch {
      throw new SkiaValidationError("fromBase64: invalid base64 string");
    }
    const bytes = Uint8Array.from(decoded, (c) => c.charCodeAt(0));
    return this.fromBytes(bytes);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkImageFactory.js
var isCanvasImageSource = (buffer) => buffer instanceof HTMLVideoElement || buffer instanceof HTMLCanvasElement || buffer instanceof ImageBitmap || buffer instanceof OffscreenCanvas || typeof VideoFrame !== "undefined" && buffer instanceof VideoFrame || buffer instanceof HTMLImageElement || buffer instanceof SVGImageElement;
var JsiSkImageFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  MakeNull() {
    return new JsiSkImage(this.CanvasKit, null);
  }
  MakeFromNativeBuffer(buffer, surface, image) {
    if (!isCanvasImageSource(buffer)) {
      throw new Error("MakeFromNativeBuffer expects a CanvasImageSource");
    }
    if (!surface) {
      let img;
      if (buffer instanceof HTMLImageElement || buffer instanceof HTMLVideoElement || buffer instanceof ImageBitmap) {
        img = this.CanvasKit.MakeLazyImageFromTextureSource(buffer);
      } else {
        img = this.CanvasKit.MakeImageFromCanvasImageSource(buffer);
      }
      return new JsiSkImage(this.CanvasKit, img);
    } else if (!image) {
      const img = surface.makeImageFromTextureSource(buffer);
      return new JsiSkImage(this.CanvasKit, img);
    } else {
      const img = surface.updateTextureFromSource(image, buffer);
      return new JsiSkImage(this.CanvasKit, img);
    }
  }
  MakeFromEncoded(encoded) {
    const image = this.CanvasKit.MakeImageFromEncoded(JsiSkData.fromValue(encoded));
    if (image === null) {
      throw new SkiaDecodeError("Image.MakeFromEncoded: the data is not an image format Skia can decode", "image");
    }
    return new JsiSkImage(this.CanvasKit, image);
  }
  // CanvasKit decodes on the calling thread: the promise is settled with
  // what it decodes, and rejects with the error the native backend uses.
  MakeFromEncodedAsync(encoded) {
    return new Promise((resolve, reject) => {
      const image = this.CanvasKit.MakeImageFromEncoded(JsiSkData.fromValue(encoded));
      if (image === null) {
        reject(new SkiaDecodeError("Could not decode the image", "image"));
      } else {
        resolve(new JsiSkImage(this.CanvasKit, image));
      }
    });
  }
  MakeRaster(info, data, bytesPerRow) {
    const image = this.CanvasKit.MakeImage({
      alphaType: getEnum(this.CanvasKit, "AlphaType", info.alphaType),
      colorSpace: this.CanvasKit.ColorSpace.SRGB,
      colorType: getEnum(this.CanvasKit, "ColorType", info.colorType),
      height: info.height,
      width: info.width
    }, JsiSkData.fromValue(data), bytesPerRow);
    if (image === null) {
      throw new SkiaValidationError("Image.MakeRaster: the image info is invalid, or bytesPerRow is less than a row of pixels, or the data is shorter than bytesPerRow * height");
    }
    return new JsiSkImage(this.CanvasKit, image);
  }
  MakeFromGPUTexture(_texture) {
    return throwNotImplementedOnRNWeb();
  }
  MakeGPUTextureFromImage(_image) {
    return throwNotImplementedOnRNWeb();
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkSVG.js
var JsiSkSVG = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "SVG");
  }
  width() {
    return this.ref.width;
  }
  height() {
    return this.ref.height;
  }
  [Symbol.dispose]() {
    if (this.ref.parentNode) {
      this.ref.parentNode.removeChild(this.ref);
    }
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkSVGFactory.js
var JsiSkSVGFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  MakeFromData(data) {
    const decoder = new TextDecoder("utf-8");
    const str = decoder.decode(data.ref);
    return this.MakeFromString(str);
  }
  MakeFromString(str) {
    const parser = new DOMParser();
    const svgDoc = parser.parseFromString(str, "image/svg+xml");
    const svgElement = svgDoc.documentElement;
    if (svgElement.nodeName !== "svg" || svgDoc.getElementsByTagName("parsererror").length > 0) {
      throw new SkiaDecodeError("SVG: the document is not an SVG Skia can read", "svg");
    }
    const attrWidth = svgElement.getAttribute("width");
    const attrHeight = svgElement.getAttribute("height");
    let width = attrWidth ? parseFloat(attrWidth) : null;
    let height = attrHeight ? parseFloat(attrHeight) : null;
    const svgDataUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(str);
    const img = new Image();
    img.src = svgDataUrl;
    img.style.display = "none";
    img.alt = "SVG Image";
    if (!width || !height) {
      const viewBox = svgElement.getAttribute("viewBox");
      if (viewBox) {
        const viewBoxValues = viewBox.split(" ");
        if (viewBoxValues.length === 4) {
          width = width || parseFloat(viewBoxValues[2]);
          height = height || parseFloat(viewBoxValues[3]);
        }
      }
    }
    if (width && height) {
      img.width = width;
      img.height = height;
    }
    img.onerror = (e) => {
      console.error("SVG failed to load", e);
    };
    document.body.appendChild(img);
    return new JsiSkSVG(this.CanvasKit, img);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkTextBlobFactory.js
var JsiSkTextBlobFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  MakeFromText(str, font) {
    return new JsiSkTextBlob(this.CanvasKit, this.CanvasKit.TextBlob.MakeFromText(str, JsiSkFont.fromValue(font)));
  }
  MakeFromGlyphs(glyphs, font) {
    return new JsiSkTextBlob(this.CanvasKit, this.CanvasKit.TextBlob.MakeFromGlyphs(glyphs, JsiSkFont.fromValue(font)));
  }
  MakeFromRSXform(str, rsxforms, font) {
    return new JsiSkTextBlob(this.CanvasKit, this.CanvasKit.TextBlob.MakeFromRSXform(str, rsxforms.map((f) => Array.from(JsiSkRSXform.fromValue(f))).flat(), JsiSkFont.fromValue(font)));
  }
  MakeFromRSXformGlyphs(glyphs, rsxforms, font) {
    const transforms = rsxforms.flatMap((s) => Array.from(JsiSkRSXform.fromValue(s)));
    return new JsiSkTextBlob(this.CanvasKit, this.CanvasKit.TextBlob.MakeFromRSXformGlyphs(glyphs, transforms, JsiSkFont.fromValue(font)));
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkVerticesFactory.js
var concat = (...arrays) => {
  let totalLength = 0;
  for (const arr of arrays) {
    totalLength += arr.length;
  }
  const result = new Float32Array(totalLength);
  let offset = 0;
  for (const arr of arrays) {
    result.set(arr, offset);
    offset += arr.length;
  }
  return result;
};
var flatten = (points) => points instanceof Float32Array ? points : points.flatMap(({
  x,
  y
}) => [x, y]);
var MakeVertices = (CanvasKit, mode, positions, textureCoordinates, colors, indices, isVolatile) => new JsiSkVertices(CanvasKit, CanvasKit.MakeVertices(getEnum(CanvasKit, "VertexMode", mode), flatten(positions), flatten(textureCoordinates || []), !colors ? null : colors.reduce((a, c) => concat(a, c)), indices, isVolatile));

// node_modules/react-native-skia/lib/module/skia/web/JsiSkTypefaceFontProvider.js
var JsiSkTypefaceFontProvider = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "FontMgr");
  }
  matchFamilyStyle(name, style) {
    var _style$weight, _style$width, _style$slant;
    if (!name || !style) {
      throw new Error("matchFamilyStyle requires a name and a style");
    }
    const fontStyle2 = {
      weight: (_style$weight = style.weight) !== null && _style$weight !== void 0 ? _style$weight : FontWeight.Normal,
      width: (_style$width = style.width) !== null && _style$width !== void 0 ? _style$width : FontWidth.Normal,
      slant: (_style$slant = style.slant) !== null && _style$slant !== void 0 ? _style$slant : FontSlant.Upright
    };
    const typeface = this.ref.matchFamilyStyle(name, fontStyle2);
    if (!typeface) {
      throw new Error(`Could not find font family ${name}`);
    }
    return new JsiSkTypeface(this.CanvasKit, typeface);
  }
  countFamilies() {
    return this.ref.countFamilies();
  }
  getFamilyName(index) {
    return this.ref.getFamilyName(index);
  }
  registerFont(typeface, familyName) {
    const strLen = lengthBytesUTF8(familyName) + 1;
    const strPtr = this.CanvasKit._malloc(strLen);
    stringToUTF8(this.CanvasKit, familyName, strPtr, strLen);
    this.ref._registerFont(typeface.ref, strPtr);
  }
};
var lengthBytesUTF8 = (str) => {
  const encoder = new TextEncoder();
  const utf8 = encoder.encode(str);
  return utf8.length;
};
var stringToUTF8 = (CanvasKit, str, outPtr, maxBytesToWrite) => {
  const encoder = new TextEncoder();
  const utf8 = encoder.encode(str);
  const heap = CanvasKit.HEAPU8;
  if (utf8.length > maxBytesToWrite) {
    throw new Error("Not enough space to write UTF8 encoded string");
  }
  for (let i = 0; i < utf8.length; i++) {
    heap[outPtr + i] = utf8[i];
  }
  if (utf8.length < maxBytesToWrite) {
    heap[outPtr + utf8.length] = 0;
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkTypefaceFontProviderFactory.js
var JsiSkTypefaceFontProviderFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  Make() {
    const tf = this.CanvasKit.TypefaceFontProvider.Make();
    return new JsiSkTypefaceFontProvider(this.CanvasKit, tf);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkFontMgr.js
var JsiSkFontMgr = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "FontMgr");
  }
  dispose() {
    this[Symbol.dispose]();
  }
  countFamilies() {
    return this.ref.countFamilies();
  }
  getFamilyName(index) {
    return this.ref.getFamilyName(index);
  }
  matchFamilyStyle(name, style) {
    var _style$weight, _style$width, _style$slant;
    if (!name || !style) {
      throw new Error("matchFamilyStyle requires a name and a style");
    }
    const fontStyle2 = {
      weight: (_style$weight = style.weight) !== null && _style$weight !== void 0 ? _style$weight : FontWeight.Normal,
      width: (_style$width = style.width) !== null && _style$width !== void 0 ? _style$width : FontWidth.Normal,
      slant: (_style$slant = style.slant) !== null && _style$slant !== void 0 ? _style$slant : FontSlant.Upright
    };
    const typeface = this.ref.matchFamilyStyle(name, fontStyle2);
    if (!typeface) {
      throw new Error(`Could not find font family ${name}`);
    }
    return new JsiSkTypeface(this.CanvasKit, typeface);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkFontMgrFactory.js
var JsiSkFontMgrFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  System() {
    const fontMgr = this.CanvasKit.TypefaceFontProvider.Make();
    if (!fontMgr) {
      throw new Error("Couldn't create system font manager");
    }
    return new JsiSkFontMgr(this.CanvasKit, fontMgr);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkAnimatedImage.js
var JsiSkAnimatedImage = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "AnimatedImage");
  }
  decodeNextFrame() {
    return this.ref.decodeNextFrame();
  }
  currentFrameDuration() {
    return this.ref.currentFrameDuration();
  }
  getFrameCount() {
    return this.ref.getFrameCount();
  }
  getCurrentFrame() {
    const image = this.ref.makeImageAtCurrentFrame();
    if (image === null) {
      return null;
    }
    return new JsiSkImage(this.CanvasKit, image);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkAnimatedImageFactory.js
var JsiSkAnimatedImageFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  MakeFromEncoded(encoded) {
    const image = this.CanvasKit.MakeAnimatedImageFromEncoded(JsiSkData.fromValue(encoded));
    if (image === null) {
      throw new SkiaDecodeError("AnimatedImage.MakeFromEncoded: the data is not an image format Skia can decode", "animated-image");
    }
    return new JsiSkAnimatedImage(this.CanvasKit, image);
  }
  // CanvasKit decodes on the calling thread: the promise is settled with
  // what it decodes, and rejects with the error the native backend uses.
  MakeFromEncodedAsync(encoded) {
    return new Promise((resolve, reject) => {
      const image = this.CanvasKit.MakeAnimatedImageFromEncoded(JsiSkData.fromValue(encoded));
      if (image === null) {
        reject(new SkiaDecodeError("Could not decode the animated image", "animated-image"));
      } else {
        resolve(new JsiSkAnimatedImage(this.CanvasKit, image));
      }
    });
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkParagraph.js
var JsiSkParagraph = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "Paragraph");
  }
  getMinIntrinsicWidth() {
    return this.ref.getMinIntrinsicWidth();
  }
  getMaxIntrinsicWidth() {
    return this.ref.getMaxIntrinsicWidth();
  }
  getLongestLine() {
    return this.ref.getLongestLine();
  }
  layout(width) {
    this.ref.layout(width);
  }
  paint(canvas, x, y) {
    canvas.ref.drawParagraph(this.ref, x, y);
  }
  getHeight() {
    return this.ref.getHeight();
  }
  getMaxWidth() {
    return this.ref.getMaxWidth();
  }
  getGlyphPositionAtCoordinate(x, y) {
    return this.ref.getGlyphPositionAtCoordinate(x, y).pos;
  }
  getRectsForPlaceholders() {
    return this.ref.getRectsForPlaceholders().map(({
      rect,
      dir
    }) => ({
      rect: new JsiSkRect(this.CanvasKit, rect),
      direction: dir.value
    }));
  }
  getRectsForRange(start, end) {
    return this.ref.getRectsForRange(
      start,
      end,
      {
        value: 0
      },
      {
        value: 0
      }
      /** kTight */
    ).map(({
      rect
    }) => new JsiSkRect(this.CanvasKit, rect));
  }
  getLineMetrics() {
    return this.ref.getLineMetrics();
  }
  getPath(_lineNumber) {
    return throwNotImplementedOnRNWeb();
  }
  extendedVisit(_visitor) {
    return throwNotImplementedOnRNWeb();
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkTextStyle.js
var JsiSkTextStyle = class {
  static toTextStyle(value) {
    return {
      backgroundColor: value.backgroundColor,
      color: value.color,
      decoration: value.decoration,
      decorationColor: value.decorationColor,
      decorationStyle: value.decorationStyle !== void 0 ? {
        value: value.decorationStyle
      } : void 0,
      decorationThickness: value.decorationThickness,
      fontFamilies: value.fontFamilies,
      fontSize: value.fontSize,
      fontStyle: value.fontStyle ? {
        slant: value.fontStyle.slant !== void 0 ? {
          value: value.fontStyle.slant
        } : void 0,
        weight: value.fontStyle.weight !== void 0 ? {
          value: value.fontStyle.weight
        } : void 0,
        width: value.fontStyle.width !== void 0 ? {
          value: value.fontStyle.width
        } : void 0
      } : void 0,
      fontFeatures: value.fontFeatures,
      foregroundColor: value.foregroundColor,
      fontVariations: value.fontVariations,
      halfLeading: value.halfLeading,
      heightMultiplier: value.heightMultiplier,
      letterSpacing: value.letterSpacing,
      locale: value.locale,
      shadows: value.shadows ? value.shadows.map((shadow) => ({
        blurRadius: shadow.blurRadius,
        color: shadow.color,
        offset: shadow.offset ? [shadow.offset.x, shadow.offset.y] : void 0
      })) : void 0,
      textBaseline: value.textBaseline !== void 0 ? {
        value: value.textBaseline
      } : void 0,
      wordSpacing: value.wordSpacing
    };
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkParagraphBuilder.js
var JsiSkParagraphBuilder = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "ParagraphBuilder");
  }
  addPlaceholder(width = 0, height = 0, alignment = PlaceholderAlignment.Baseline, baseline = TextBaseline.Alphabetic, offset = 0) {
    this.ref.addPlaceholder(width, height, {
      value: alignment
    }, {
      value: baseline
    }, offset);
    return this;
  }
  addText(text) {
    this.ref.addText(text);
    return this;
  }
  build() {
    return new JsiSkParagraph(this.CanvasKit, this.ref.build());
  }
  reset() {
    this.ref.reset();
  }
  pushStyle(style, foregroundPaint, backgroundPaint) {
    const textStyle = JsiSkTextStyle.toTextStyle(style);
    if (foregroundPaint || backgroundPaint) {
      var _textStyle$color, _textStyle$background;
      const fg = foregroundPaint ? JsiSkPaint.fromValue(foregroundPaint) : this.makePaint((_textStyle$color = textStyle.color) !== null && _textStyle$color !== void 0 ? _textStyle$color : Float32Array.of(0, 0, 0, 1));
      const bg = backgroundPaint ? JsiSkPaint.fromValue(backgroundPaint) : this.makePaint((_textStyle$background = textStyle.backgroundColor) !== null && _textStyle$background !== void 0 ? _textStyle$background : Float32Array.of(0, 0, 0, 0));
      this.ref.pushPaintStyle(new this.CanvasKit.TextStyle(textStyle), fg, bg);
    } else {
      this.ref.pushStyle(new this.CanvasKit.TextStyle(textStyle));
    }
    return this;
  }
  pop() {
    this.ref.pop();
    return this;
  }
  makePaint(color) {
    const paint = new this.CanvasKit.Paint();
    paint.setColor(color);
    return paint;
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkParagraphStyle.js
var JsiSkParagraphStyle = class {
  static toParagraphStyle(ck, value) {
    var _value$disableHinting, _value$ellipsis, _value$heightMultipli, _value$maxLines, _value$replaceTabChar, _ps$strutStyle, _value$strutStyle$fon, _value$strutStyle, _value$strutStyle$fon2, _value$strutStyle2, _value$strutStyle$hei, _value$strutStyle3, _value$strutStyle$lea, _value$strutStyle4, _value$strutStyle$for, _value$strutStyle5, _ps$strutStyle$fontSt, _value$strutStyle6, _value$strutStyle7, _value$strutStyle8, _value$strutStyle$hal, _value$strutStyle9, _value$strutStyle$str, _value$strutStyle0;
    const textStyle = {
      color: ck.BLACK
    };
    if (value.textStyle) {
      Object.entries(JsiSkTextStyle.toTextStyle(value.textStyle)).forEach(([key, v]) => {
        if (v !== void 0) {
          textStyle[key] = v;
        }
      });
    }
    const ps = new ck.ParagraphStyle({
      textStyle
    });
    ps.disableHinting = (_value$disableHinting = value.disableHinting) !== null && _value$disableHinting !== void 0 ? _value$disableHinting : ps.disableHinting;
    ps.ellipsis = (_value$ellipsis = value.ellipsis) !== null && _value$ellipsis !== void 0 ? _value$ellipsis : ps.ellipsis;
    ps.heightMultiplier = (_value$heightMultipli = value.heightMultiplier) !== null && _value$heightMultipli !== void 0 ? _value$heightMultipli : ps.heightMultiplier;
    ps.maxLines = (_value$maxLines = value.maxLines) !== null && _value$maxLines !== void 0 ? _value$maxLines : ps.maxLines;
    ps.replaceTabCharacters = (_value$replaceTabChar = value.replaceTabCharacters) !== null && _value$replaceTabChar !== void 0 ? _value$replaceTabChar : ps.replaceTabCharacters;
    ps.textAlign = value.textAlign !== void 0 ? {
      value: value.textAlign
    } : ps.textAlign;
    ps.textDirection = value.textDirection !== void 0 ? {
      value: value.textDirection === TextDirection.LTR ? 1 : 0
    } : ps.textDirection;
    ps.textHeightBehavior = value.textHeightBehavior !== void 0 ? {
      value: value.textHeightBehavior
    } : ps.textHeightBehavior;
    ps.strutStyle = (_ps$strutStyle = ps.strutStyle) !== null && _ps$strutStyle !== void 0 ? _ps$strutStyle : {};
    ps.strutStyle.fontFamilies = (_value$strutStyle$fon = (_value$strutStyle = value.strutStyle) === null || _value$strutStyle === void 0 ? void 0 : _value$strutStyle.fontFamilies) !== null && _value$strutStyle$fon !== void 0 ? _value$strutStyle$fon : ps.strutStyle.fontFamilies;
    ps.strutStyle.fontSize = (_value$strutStyle$fon2 = (_value$strutStyle2 = value.strutStyle) === null || _value$strutStyle2 === void 0 ? void 0 : _value$strutStyle2.fontSize) !== null && _value$strutStyle$fon2 !== void 0 ? _value$strutStyle$fon2 : ps.strutStyle.fontSize;
    ps.strutStyle.heightMultiplier = (_value$strutStyle$hei = (_value$strutStyle3 = value.strutStyle) === null || _value$strutStyle3 === void 0 ? void 0 : _value$strutStyle3.heightMultiplier) !== null && _value$strutStyle$hei !== void 0 ? _value$strutStyle$hei : ps.strutStyle.heightMultiplier;
    ps.strutStyle.leading = (_value$strutStyle$lea = (_value$strutStyle4 = value.strutStyle) === null || _value$strutStyle4 === void 0 ? void 0 : _value$strutStyle4.leading) !== null && _value$strutStyle$lea !== void 0 ? _value$strutStyle$lea : ps.strutStyle.leading;
    ps.strutStyle.forceStrutHeight = (_value$strutStyle$for = (_value$strutStyle5 = value.strutStyle) === null || _value$strutStyle5 === void 0 ? void 0 : _value$strutStyle5.forceStrutHeight) !== null && _value$strutStyle$for !== void 0 ? _value$strutStyle$for : ps.strutStyle.forceStrutHeight;
    ps.strutStyle.fontStyle = (_ps$strutStyle$fontSt = ps.strutStyle.fontStyle) !== null && _ps$strutStyle$fontSt !== void 0 ? _ps$strutStyle$fontSt : {};
    ps.strutStyle.fontStyle.slant = ((_value$strutStyle6 = value.strutStyle) === null || _value$strutStyle6 === void 0 || (_value$strutStyle6 = _value$strutStyle6.fontStyle) === null || _value$strutStyle6 === void 0 ? void 0 : _value$strutStyle6.slant) !== void 0 ? {
      value: value.strutStyle.fontStyle.slant
    } : ps.strutStyle.fontStyle.slant;
    ps.strutStyle.fontStyle.width = ((_value$strutStyle7 = value.strutStyle) === null || _value$strutStyle7 === void 0 || (_value$strutStyle7 = _value$strutStyle7.fontStyle) === null || _value$strutStyle7 === void 0 ? void 0 : _value$strutStyle7.width) !== void 0 ? {
      value: value.strutStyle.fontStyle.width
    } : ps.strutStyle.fontStyle.width;
    ps.strutStyle.fontStyle.weight = ((_value$strutStyle8 = value.strutStyle) === null || _value$strutStyle8 === void 0 || (_value$strutStyle8 = _value$strutStyle8.fontStyle) === null || _value$strutStyle8 === void 0 ? void 0 : _value$strutStyle8.weight) !== void 0 ? {
      value: value.strutStyle.fontStyle.weight
    } : ps.strutStyle.fontStyle.weight;
    ps.strutStyle.halfLeading = (_value$strutStyle$hal = (_value$strutStyle9 = value.strutStyle) === null || _value$strutStyle9 === void 0 ? void 0 : _value$strutStyle9.halfLeading) !== null && _value$strutStyle$hal !== void 0 ? _value$strutStyle$hal : ps.strutStyle.halfLeading;
    ps.strutStyle.strutEnabled = (_value$strutStyle$str = (_value$strutStyle0 = value.strutStyle) === null || _value$strutStyle0 === void 0 ? void 0 : _value$strutStyle0.strutEnabled) !== null && _value$strutStyle$str !== void 0 ? _value$strutStyle$str : ps.strutStyle.strutEnabled;
    return ps;
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkParagraphBuilderFactory.js
var JsiSkParagraphBuilderFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  Make(paragraphStyle, typefaceProvider) {
    const style = new this.CanvasKit.ParagraphStyle(JsiSkParagraphStyle.toParagraphStyle(this.CanvasKit, paragraphStyle !== null && paragraphStyle !== void 0 ? paragraphStyle : {}));
    if (typefaceProvider === void 0) {
      throw new Error("SkTypefaceFontProvider is required on React Native Web.");
    }
    const fontCollection = this.CanvasKit.FontCollection.Make();
    fontCollection.setDefaultFontManager(JsiSkTypefaceFontProvider.fromValue(typefaceProvider));
    fontCollection.enableFontFallback();
    return new JsiSkParagraphBuilder(this.CanvasKit, this.CanvasKit.ParagraphBuilder.MakeFromFontCollection(style, fontCollection));
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkottieAnimation.js
var JsiSkottieAnimation = class extends HostObject {
  constructor(CanvasKit, ref) {
    super(CanvasKit, ref, "SkottieAnimation");
  }
  getOpacityProps() {
    return this.ref.getOpacityProps();
  }
  getTextProps() {
    return this.ref.getTextProps();
  }
  getColorProps() {
    return this.ref.getColorProps().map(({
      key,
      value
    }) => ({
      key,
      value: Color(value)
    }));
  }
  getTransformProps() {
    return this.ref.getTransformProps().map(({
      key,
      value
    }) => ({
      key,
      value: {
        anchor: {
          x: value.anchor[0],
          y: value.anchor[1]
        },
        position: {
          x: value.position[0],
          y: value.position[1]
        },
        scale: {
          x: value.scale[0],
          y: value.scale[1]
        },
        rotation: value.rotation,
        skew: value.skew,
        skewAxis: value.skew_axis
      }
    }));
  }
  setColor(key, color) {
    return this.ref.setColor(key, color);
  }
  setText(key, text, size) {
    return this.ref.setText(key, text, size);
  }
  setOpacity(key, opacity) {
    return this.ref.setOpacity(key, opacity);
  }
  setTransform(key, anchor, position, scale, rotation, skew, skewAxis) {
    const a = Float32Array.of(anchor.x, anchor.y);
    const p = Float32Array.of(position.x, position.y);
    const s = Float32Array.of(scale.x, scale.y);
    return this.ref.setTransform(key, a, p, s, rotation, skew, skewAxis);
  }
  getSlotInfo() {
    return this.ref.getSlotInfo();
  }
  setColorSlot(key, color) {
    return this.ref.setColorSlot(key, color);
  }
  setScalarSlot(key, scalar) {
    return this.ref.setScalarSlot(key, scalar);
  }
  setVec2Slot(key, vec2) {
    return this.ref.setVec2Slot(key, Float32Array.of(vec2.x, vec2.y));
  }
  setTextSlot(key, text) {
    var _text$text, _text$textSize, _text$minTextSize, _text$maxTextSize, _text$strokeWidth, _text$lineHeight, _text$lineShift;
    const txt = {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-expect-error
      typeface: text.typeface && text.typeface instanceof JsiSkTypeface ? text.typeface.ref : null,
      text: (_text$text = text.text) !== null && _text$text !== void 0 ? _text$text : "",
      textSize: (_text$textSize = text.textSize) !== null && _text$textSize !== void 0 ? _text$textSize : 0,
      minTextSize: (_text$minTextSize = text.minTextSize) !== null && _text$minTextSize !== void 0 ? _text$minTextSize : 0,
      maxTextSize: (_text$maxTextSize = text.maxTextSize) !== null && _text$maxTextSize !== void 0 ? _text$maxTextSize : Number.MAX_VALUE,
      strokeWidth: (_text$strokeWidth = text.strokeWidth) !== null && _text$strokeWidth !== void 0 ? _text$strokeWidth : 0,
      lineHeight: (_text$lineHeight = text.lineHeight) !== null && _text$lineHeight !== void 0 ? _text$lineHeight : 0,
      lineShift: (_text$lineShift = text.lineShift) !== null && _text$lineShift !== void 0 ? _text$lineShift : 0,
      ascent: text.ascent,
      maxLines: text.maxLines,
      // TODO: implement
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      //@ts-expect-error
      horizAlign: this.CanvasKit.TextAlign.Left,
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      //@ts-expect-error
      vertAlign: this.CanvasKit.VerticalTextAlign.Top,
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      //@ts-expect-error
      strokeJoin: this.CanvasKit.StrokeJoin.Miter,
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      //@ts-expect-error
      direction: this.CanvasKit.TextDirection.LTR,
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-expect-error
      linebreak: this.CanvasKit.LineBreakType.HardLineBreak,
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-expect-error
      resize: this.CanvasKit.ResizePolicy.None,
      boundingBox: text.boundingBox ? this.CanvasKit.XYWHRect(text.boundingBox.x, text.boundingBox.y, text.boundingBox.width, text.boundingBox.height) : [0, 0, 0, 0],
      fillColor: text.fillColor ? Color(text.fillColor) : this.CanvasKit.TRANSPARENT,
      strokeColor: text.strokeColor ? Color(text.strokeColor) : this.CanvasKit.TRANSPARENT
    };
    return this.ref.setTextSlot(key, txt);
  }
  setImageSlot(key, assetName) {
    return this.ref.setImageSlot(key, assetName);
  }
  getColorSlot(key) {
    const color = this.ref.getColorSlot(key);
    return color;
  }
  getScalarSlot(key) {
    return this.ref.getScalarSlot(key);
  }
  getVec2Slot(key) {
    const vec2 = this.ref.getVec2Slot(key);
    if (!vec2) {
      return null;
    }
    return {
      x: vec2[0],
      y: vec2[1]
    };
  }
  getTextSlot(key) {
    const result = this.ref.getTextSlot(key);
    const textSlot = {};
    if (result) {
      if (result.typeface) {
        textSlot.typeface = new JsiSkTypeface(this.CanvasKit, result.typeface);
      }
      if (result.text) {
        textSlot.text = result.text;
      }
      if (result.textSize !== void 0) {
        textSlot.textSize = result.textSize;
      }
      if (result.minTextSize !== void 0) {
        textSlot.minTextSize = result.minTextSize;
      }
      if (result.maxTextSize !== void 0) {
        textSlot.maxTextSize = result.maxTextSize;
      }
      if (result.strokeWidth !== void 0) {
        textSlot.strokeWidth = result.strokeWidth;
      }
      if (result.lineHeight !== void 0) {
        textSlot.lineHeight = result.lineHeight;
      }
      if (result.lineShift !== void 0) {
        textSlot.lineShift = result.lineShift;
      }
      if (result.ascent !== void 0) {
        textSlot.ascent = result.ascent;
      }
      if (result.maxLines !== void 0) {
        textSlot.maxLines = result.maxLines;
      }
    }
    return textSlot;
  }
  duration() {
    return this.ref.duration();
  }
  fps() {
    return this.ref.fps();
  }
  render(canvas, dstRect) {
    const [width, height] = this.ref.size();
    this.ref.render(canvas.ref, dstRect && dstRect instanceof JsiSkRect ? dstRect.ref : Float32Array.of(0, 0, width, height));
  }
  seekFrame(frame, damageRect) {
    const result = this.ref.seekFrame(frame);
    if (damageRect && damageRect instanceof JsiSkRect) {
      damageRect.ref[0] = result[0];
      damageRect.ref[1] = result[1];
      damageRect.ref[2] = result[2];
      damageRect.ref[3] = result[3];
    }
  }
  size() {
    const [width, height] = this.ref.size();
    return {
      width,
      height
    };
  }
  version() {
    return this.ref.version();
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkottieFactory.js
var JsiSkottieFactory = class extends Host {
  constructor(CanvasKit) {
    super(CanvasKit);
  }
  Make(json, assets) {
    const rawAssets = {};
    for (const [key, value] of Object.entries(assets !== null && assets !== void 0 ? assets : {})) {
      rawAssets[key] = value.ref;
    }
    const animation = this.CanvasKit.MakeManagedAnimation(json, rawAssets);
    if (!animation) {
      throw new SkiaDecodeError("Skottie.Make: the JSON is not a Lottie animation Skottie can read", "skottie");
    }
    return new JsiSkottieAnimation(this.CanvasKit, animation);
  }
};

// node_modules/react-native-skia/lib/module/skia/web/JsiSkia.js
var JsiSkApi = (CanvasKit) => ({
  Point: (x, y) => new JsiSkPoint(CanvasKit, Float32Array.of(x, y)),
  RuntimeShaderBuilder: (_) => {
    return throwNotImplementedOnRNWeb();
  },
  RRectXY: (rect, rx, ry) => new JsiSkRRect(CanvasKit, rect, rx, ry),
  RSXform: (scos, ssin, tx, ty) => new JsiSkRSXform(CanvasKit, Float32Array.of(scos, ssin, tx, ty)),
  RSXformFromRadians: (scale, r, tx, ty, px, py) => {
    const s = Math.sin(r) * scale;
    const c = Math.cos(r) * scale;
    return new JsiSkRSXform(CanvasKit, Float32Array.of(c, s, tx - c * px + s * py, ty - s * px - c * py));
  },
  Color,
  ContourMeasureIter: (path, forceClosed, resScale) => (() => {
    const p = JsiSkPath.pathFromValue(path);
    const iter = new JsiSkContourMeasureIter(CanvasKit, new CanvasKit.ContourMeasureIter(p, forceClosed, resScale));
    p.delete();
    return iter;
  })(),
  Paint: () => {
    const paint = new JsiSkPaint(CanvasKit, new CanvasKit.Paint());
    paint.setAntiAlias(true);
    return paint;
  },
  PictureRecorder: () => new JsiSkPictureRecorder(CanvasKit, new CanvasKit.PictureRecorder()),
  Picture: new JsiSkPictureFactory(CanvasKit),
  Path: new JsiSkPathFactory(CanvasKit),
  PathBuilder: new JsiSkPathBuilderFactory(CanvasKit),
  Matrix: (matrix) => new JsiSkMatrix(CanvasKit, matrix ? Float32Array.of(...matrix) : Float32Array.of(...CanvasKit.Matrix.identity())),
  ColorFilter: new JsiSkColorFilterFactory(CanvasKit),
  Font: (typeface, size) => new JsiSkFont(CanvasKit, new CanvasKit.Font(typeface === void 0 ? null : JsiSkTypeface.fromValue(typeface), size)),
  Typeface: new JsiSkTypefaceFactory(CanvasKit),
  MaskFilter: new JsiSkMaskFilterFactory(CanvasKit),
  RuntimeEffect: new JsiSkRuntimeEffectFactory(CanvasKit),
  ImageFilter: new JsiSkImageFilterFactory(CanvasKit),
  Shader: new JsiSkShaderFactory(CanvasKit),
  PathEffect: new JsiSkPathEffectFactory(CanvasKit),
  MakeVertices: MakeVertices.bind(null, CanvasKit),
  Data: new JsiSkDataFactory(CanvasKit),
  Image: new JsiSkImageFactory(CanvasKit),
  AnimatedImage: new JsiSkAnimatedImageFactory(CanvasKit),
  SVG: new JsiSkSVGFactory(CanvasKit),
  TextBlob: new JsiSkTextBlobFactory(CanvasKit),
  ShapeBlob: (options) => new JsiSkShapeBlob(CanvasKit, options),
  XYWHRect: (x, y, width, height) => {
    return new JsiSkRect(CanvasKit, CanvasKit.XYWHRect(x, y, width, height));
  },
  Surface: new JsiSkSurfaceFactory(CanvasKit),
  TypefaceFontProvider: new JsiSkTypefaceFontProviderFactory(CanvasKit),
  FontMgr: new JsiSkFontMgrFactory(CanvasKit),
  ParagraphBuilder: new JsiSkParagraphBuilderFactory(CanvasKit),
  Skottie: new JsiSkottieFactory(CanvasKit),
  CanvasStore: () => {
    return throwNotImplementedOnRNWeb();
  },
  Recorder: () => {
    return throwNotImplementedOnRNWeb();
  },
  // CanvasKit manages the memory of its WebGL contexts itself.
  purgeGPUResources: () => {
  },
  setGPUBudgets: () => {
  },
  getGPUMemory: () => ({
    context: {
      bytes: 0,
      budget: 0
    },
    recorders: {
      bytes: 0,
      budget: 0
    },
    imageCache: {
      bytes: 0,
      budget: 0
    }
  }),
  // CanvasKit reports no GPU error.
  getGPUErrors: () => [],
  getGPUCapabilities: () => null,
  getNativeDevice: () => {
    return throwNotImplementedOnRNWeb();
  },
  // CanvasKit renders on WebGL and falls back to software on its own, so
  // the device is never reported lost.
  gpu: {
    isAvailable: true,
    backend: "WebGL",
    vendor: "",
    architecture: "",
    device: "",
    description: "",
    isFallbackAdapter: false,
    featureLevel: "",
    error: null,
    lost: new Promise(() => {
    }),
    get foreground() {
      return typeof document === "undefined" || document.visibilityState !== "hidden";
    }
  }
});
export {
  AlphaType,
  BlendMode,
  ColorType,
  FilterMode,
  JsiSkApi,
  MipmapMode,
  TileMode,
  VertexMode,
  getSharedWebGLContext
};
/*! Bundled license information:

react-native-skia/lib/module/skia/types/Paint/BlendMode.js:
  (*!< r = 0 *)
  (*!< r = s *)
  (*!< r = d *)
  (*!< r = s + (1-sa)*d *)
  (*!< r = d + (1-da)*s *)
  (*!< r = s * da *)
  (*!< r = d * sa *)
  (*!< r = s * (1-da) *)
  (*!< r = d * (1-sa) *)
  (*!< r = s*da + d*(1-sa) *)
  (*!< r = d*sa + s*(1-da) *)
  (*!< r = s*(1-da) + d*(1-sa) *)
  (*!< r = min(s + d, 1) *)
  (*!< r = s*d *)
  (*!< r = s + d - s*d *)
  (*!< multiply or screen, depending on destination *)
  (*!< rc = s + d - max(s*da, d*sa), ra = kSrcOver *)
  (*!< rc = s + d - min(s*da, d*sa), ra = kSrcOver *)
  (*!< brighten destination to reflect source *)
  (*!< darken destination to reflect source *)
  (*!< multiply or screen, depending on source *)
  (*!< lighten or darken, depending on source *)
  (*!< rc = s + d - 2*(min(s*da, d*sa)), ra = kSrcOver *)
  (*!< rc = s + d - two(s*d), ra = kSrcOver *)
  (*!< r = s*(1-da) + d*(1-sa) + s*d *)
  (*!< hue of source with saturation and luminosity of destination *)
  (*!< saturation of source with hue and luminosity of *)
  (*!< destination *)
  (*!< hue and saturation of source with luminosity of destination *)
  (*!< luminosity of source with hue and saturation of *)
  (*!< rc = max(0, ra - ((da - dst) + (sa - src))) on premultiplied colors, ra = min(1, sa + da), similar to iOS kCGBlendModePlusDarker *)
  (*!< rc = min(1, dst + src) on every premultiplied channel, alpha included, as CSS plus-lighter and iOS kCGBlendModePlusLighter *)
*/
