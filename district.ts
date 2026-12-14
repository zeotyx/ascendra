import * as T from "three/webgpu";
import {
  texture,
  uniform,
  normalMap,
  positionWorld,
  vec2,
  vec3,
  normalWorldGeometry,
  uv,
} from "three/tsl";
export const tileOrigin = uniform(new T.Vector3());
const loader = new T.TextureLoader();
const textures = new Map();
export function load(kind, slot) {
  let url = "/pbr/" + kind + "-" + slot + ".jpg";
  if (!textures.has(url)) {
    let t = loader.load(url);
    t.wrapT = t.wrapS = T.RepeatWrapping;
    t.anisotropy = 8;
    if (slot === "diff") t.colorSpace = T.SRGBColorSpace;
    textures.set(url, t);
  }
  return textures.get(url);
}
let wear: T.CanvasTexture;
export function distress() {
  if (wear) return wear;
  let canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  let c = canvas.getContext("2d");
  c.fillStyle = "#fff";
  c.fillRect(0, 0, 1024, 1024);
  let n = 830,
    r = () => (n = Math.imul(n, 48271) >>> 0) / 4294967296;
  function crack(x, z, a, length, level) {
    c.strokeStyle = level ? "#414141" : "#959595";
    c.lineWidth = level ? 1.4 : 0.75;
    for (let i = 0; i < length; i++) {
      c.beginPath();
      c.moveTo(x, z);
      a += (r() - 0.5) * 1.45;
      x += Math.cos(a) * 7;
      z += Math.sin(a) * 7;
      c.lineTo(x, z);
      c.stroke();
      if (level && r() < 0.13) crack(x, z, a + 1.12, r() * 10, 0);
    }
  }
  for (let i = 0; i < 19; i++)
    crack(90 + r() * 850, 80 + r() * 860, r() * 6, 9 + r() * 31, 1);
  for (let i = 0; i < 5; i++) {
    let x = r() * 874,
      y = r() * 860;
    c.fillStyle = "#ababab";
    c.fillRect(x, y, 74, 128);
    c.strokeStyle = "#595959";
    c.lineWidth = 3;
    c.strokeRect(x, y, 74, 128);
  }
  let t = new T.CanvasTexture(canvas);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  wear = t;
  return t;
}
export function surfaceMaterial(m, kind, cx, cz, wet) {
  const world = positionWorld.add(tileOrigin);
  const along = normalWorldGeometry.x
    .abs()
    .greaterThan(0.65)
    .select(world.z, world.x);
  let coords =
    kind == "plaster"
      ? vec2(along, world.y).mul(0.245)
      : kind == "roof"
        ? uv().mul(vec2(4, 7))
        : world.xz.mul(kind == "pave" ? 0.32 : 0.126);
  let color = texture(load(kind, "diff"), coords),
    arm = texture(load(kind, "arm"), coords);
  m.colorNode = color.rgb.mul(
    kind == "road"
      ? wet
        ? 0.49
        : 0.88
      : kind == "plaster"
        ? 1.89
        : kind == "roof"
          ? 0.64
          : 1.55,
  );
  if (kind === "road") {
    wear ??= distress();
    m.colorNode = m.colorNode.mul(texture(wear, world.xz.div(22)).r);
  }
  m.normalNode = normalMap(
    texture(load(kind, "normal"), coords),
    vec2(kind == "road" ? 0.64 : 0.93),
  );
  m.roughnessNode = arm.g
    .mul(wet ? (kind == "road" ? 0.32 : 0.69) : 1)
    .clamp(0.12, 0.98);
  m.aoNode = arm.r.pow(1.7);
}
export function frontage(add, u, z, w, h, s, color, seed, night) {
  let x = u - s * 8,
    storeys = Math.max(3, Math.round((h - 3.6) / 3.3)),
    dy = (h - 3.6) / storeys;
  let count = 5 + (seed % 2),
    pitch = w / count,
    r = pitch * 0.245;
  function piece(d, y, b, width, height, length, c, style = "box") {
    add(x - d * s, y, z + b, width, height, length, c, style);
  }
  piece(-8.48, h / 2, 0, 15.95, h, w - 0.06, color, "plaster");
  piece(0.01, 1.71, 0, 0.39, 3.42, w - 0.06, 0xb7a58d, "plaster");
  for (let f = 0; f < storeys; f++) {
    let base = 3.6 + f * dy,
      mid = base + dy * 0.515;
    piece(0, base + dy * 0.125, 0, 0.45, dy * 0.25, w - 0.05, color, "plaster");
    piece(0, base + dy * 0.89, 0, 0.45, dy * 0.22, w - 0.05, color, "plaster");
    for (let i = 0; i < count; i++) {
      let a = (i - (count - 1) / 2) * pitch;
      let light = night && Math.sin(i * 31 + seed * 79 + f * 4) > 0.25;
      piece(
        -0.212,
        mid,
        a,
        0.14,
        dy * 0.54,
        2 * r,
        light ? 0xffbe6a : 0x273945,
        light ? "lit" : "glazing",
      );
      for (let sign of [-1, 1]) {
        piece(
          0.004,
          mid,
          a + (sign * (r + pitch / 2)) / 2,
          0.446,
          dy * 0.54,
          pitch / 2 - r,
          color,
          "plaster",
        );
        piece(0.229, mid, a + sign * r, 0.12, dy * 0.58, 0.114, 0xe9dbbf);
        piece(
          0.27,
          mid + sign * dy * 0.28,
          a,
          0.235,
          0.117,
          2 * r + 0.35,
          0xf2e5ce,
        );
      }
      piece(0.018, mid, a, 0.064, dy * 0.54, 0.054, 0xb6b8ad);
      piece(0.021, mid + dy * 0.096, a, 0.063, 0.071, r * 2, 0xe3ddce);
      piece(0.23, mid - dy * 0.31, a, 0.38, 0.065, r * 2 + 0.27, 0x806f60);
      if (f === 0 || seed % 3 === 0) {
        piece(0.26, mid + 0.32 * dy, a, 0.24, 0.135, 2 * r + 0.48, 0xcbbb9e);
        piece(0.33, mid + 0.35 * dy, a, 0.16, 0.17, 0.22, 0xe7d5b8);
      }
      if (f === 1 && i % 3 === 1) {
        piece(0.63, base + 0.5, a, 1.18, 0.16, r * 2 + 0.65, 0xded1b7);
        piece(1.18, base + 1.39, a, 0.065, 0.067, 2 * r + 0.65, 0x242827);
        for (let l = -6; l <= 6; l++)
          piece(
            1.18,
            base + 0.92,
            a + (l * (2 * r + 0.65)) / 12,
            0.038,
            0.9,
            0.038,
            0x343032,
          );
      }
    }
  }
  for (let sign of [-1, 1]) {
    for (let i = 0; i < h / 0.54 - 1; i++)
      piece(
        0.232,
        0.28 + 0.54 * i,
        sign * (w * 0.5 - 0.31),
        0.21,
        0.507,
        i % 2 ? 0.37 : 0.585,
        0xd9cbb6,
      );
    piece(0.39, h / 2, sign * (w * 0.5 - 0.68), 0.113, h, 0.113, 0x5c5145);
  }
  for (let i = 0; i < 4; i++)
    piece(
      0.19 + i * 0.09,
      h - 0.63 + i * 0.18,
      0,
      0.52 + i * 0.065,
      0.135,
      w,
      0xe4d6be,
    );
  piece(0.57, h + 0.08, 0, 0.19, 0.16, w, 0x594e48);
  for (let a of [-w * 0.29, 0, w * 0.29]) {
    piece(-1.99, h + 1.64, a, 1.82, 1.07, 1.57, 0xc1ac8e);
    piece(-1.046, h + 1.74, a, 0.095, 0.75, 0.93, 0x31434a, "glazing");
    piece(-1.88, h + 2.25, a, 2.1, 0.19, 1.85, 0x763825);
  }
}
export function roadside(add, x, z, a, j) {
  let X = x + 6.78 * a;
  if (j % 4 === 0) {
    for (let i = 0; i < 5; i++) {
      add(X + i * 0.087, 0.625, z + 2, 0.077, 0.055, 2, 0x875531);
      add(X + 0.39, 0.72 + i * 0.09, z + 2, 0.05, 0.077, 2, 0x875531);
    }
    for (let i of [-0.78, 0.78]) {
      add(X + 0.17, 0.39, z + 2, 0.37, 0.45, 0.065, 0x292d2d);
      add(X + 0.411, 0.84, z + 2, 0.058, 0.61, 0.056, 0x272827);
    }
    add(X, 0.55, z - 2, 0.49, 0.79, 0.51, 0x32403d);
    add(X, 0.966, z - 2, 0.55, 0.09, 0.55, 0x232925);
  }
  if (j % 7 === -1) {
    add(X, 1.55, z, 0.064, 2.9, 0.064, 0x595c5f);
    add(X, 2.58, z, 0.72, 0.74, 0.07, 0xf6f6ed);
    add(X, 2.58, z + 0.045, 0.658, 0.678, 0.041, 0x125da5);
    for (let k of [-1, 1]) {
      add(
        X + k * 0.221,
        2.61,
        z + 0.08,
        0.067,
        0.5,
        0.04,
        0xffffff,
        "box",
        0,
        k * 0.67,
      );
    }
    for (let k = -2; k < 3; k++)
      add(X + k * 0.09, 2.4, z + 0.08, 0.062, 0.04, 0.034, 0xffffff);
  }
}
