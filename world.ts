import { grove, botanicalGeometry } from "./grove";
import { cityFor } from "./network.mjs";
import { releaseGround, town } from "./town";
import { localRelief, regionalElevation } from "./relief";
import {
  load,
  tileOrigin,
  surfaceMaterial,
  frontage,
  roadside,
} from "./district";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as T from "three/webgpu";
import {
  reflector,
  vec2,
  positionLocal,
  normalMap,
  positionWorld,
  cameraViewMatrix,
  cameraPosition,
  vec3,
  float,
  texture,
  time,
  sin,
  cos,
  mix,
} from "three/tsl";
import { surface } from "./surface.mjs";
export const mod = (a, b) => a - b * Math.round(a / b);
function pattern(kind) {
  let canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  let c = canvas.getContext("2d");
  c.fillStyle = ["#818385", "#837e76", "#fff4e6", "#44535e"][kind];
  c.fillRect(0, 0, 512, 512);
  if (kind < 2) {
    if (kind)
      for (let y = 0; y < 32; y++)
        for (let x = -1; x < 16; x++) {
          c.fillStyle = "hsl(35 6% " + (55 + Math.random() * 22) + "%)";
          c.fillRect(32 * x + (y % 2) * 16, y * 16, 31, 15);
        }
    for (let i = 0; i < 130000; i++) {
      c.fillStyle = Math.random() > 0.5 ? "#00000039" : "#ffffff32";
      c.fillRect(Math.random() * 512, Math.random() * 512, 1.3, 1.3);
    }
  } else
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 5; j++) {
        let x = i * 85 + 19,
          y = j * 102 + 16;
        function rect(a, b, w, h, col) {
          c.fillStyle = col;
          c.fillRect(x + a, y + b, w, h);
        }
        rect(-19, -16, 86, 4, "#0003");
        rect(-6, -6, 57, 81, "#0004");
        rect(-5, -4, 54, 76, kind == 3 ? "#596573" : "#ffffee");
        rect(
          0,
          0,
          44,
          68,
          Math.random() < (kind == 3 ? 0.39 : 0.085) ? "#ffcd84" : "#28323c",
        );
        rect(2, 2, 40, 25, "#ffffff25");
        rect(20, 0, 3, 68, "#bbbcbc");
        rect(0, 24, 44, 3, "#ccc");
        rect(-9, 69, 62, 7, "#eee4db");
        rect(-8, 76, 62, 5, "#0004");
      }
  let t = new T.CanvasTexture(canvas);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function spruce() {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 768;
  let c = canvas.getContext("2d"),
    seed = 811;
  let r = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
  c.fillStyle = "#392d27";
  c.fillRect(188, 24, 8, 744);
  for (let i = 0; i < 270; i++) {
    let a = 1 - i / 270,
      y = 12 + a * 650,
      w = (0.67 + r() * 0.33) * Math.pow(a, 0.76) * 177,
      dir = i % 2 ? 1 : -1;
    let hue = 96 + r() * 42,
      light = 17 + 18 * r() + 10 * (1 - a);
    c.strokeStyle = "hsl(" + hue + " 36% " + light + "%)";
    c.lineWidth = 1.6;
    for (let j = 0; j < 68; j++) {
      let u = j / 67,
        x = 192 + dir * u * w,
        b = y + Math.sin(2 * u) * w * 0.24;
      c.beginPath();
      c.moveTo(x, b);
      c.lineTo(x + dir * (5 + r() * 14), b + (r() - 0.45) * (18 + w * 0.24));
      c.stroke();
    }
  }
  let t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
const fir = spruce();
function crown() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const b = c.getContext("2d");
  let seed = 17;
  function rand() {
    return (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
  }
  function branch(x, y, a, l, d) {
    let u = x + Math.sin(a) * l,
      v = y - Math.cos(a) * l;
    b.strokeStyle = "#594232";
    b.lineWidth = 0.24 + d * d * 0.28;
    b.beginPath();
    b.moveTo(x, y);
    b.lineTo(u, v);
    b.stroke();
    if (d > 0) {
      for (let i = -1; i <= 1; i++)
        branch(
          u,
          v,
          a + i * 0.62 + (rand() - 0.5) * 0.8,
          l * (0.58 + rand() * 0.21),
          d - 1,
        );
    } else
      for (let i = 0; i < 32; i++) {
        let shade = 15 + rand() * 24 + (420 - v) * 0.045;
        b.fillStyle = "hsl(" + (76 + rand() * 29) + " 43% " + shade + "%)";
        b.beginPath();
        b.ellipse(
          u + rand() * 34 - 17,
          v + rand() * 36 - 18,
          2 + rand() * 4,
          1 + rand() * 2,
          rand() * 3,
          0,
          Math.PI * 2,
        );
        b.fill();
      }
  }
  for (let i = -2; i <= 2; i++) branch(256, 478, i * 0.34, 96, 5);
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
// A branch carries a loose spiral of small angled sprays. Their tips bend
// away from the stem so the silhouette breaks up even from above.
function sprayGeometry() {
  const points = [],
    tex = [],
    indices = [];
  for (let i = 0; i < 13; i++) {
    const a = 2.399963 * i;
    const h = (i + 0.5) / 13;
    const radius = 0.268 * Math.sin(Math.PI * h) ** 0.65;
    const width = 0.42 + 0.118 * Math.sin(13 * i);
    const start = points.length / 3;
    for (let row = 0; row < 3; row++) {
      const v = row / 2;
      for (let j = 0; j < 3; j++) {
        const u = j / 2;
        const lateral = (u - 0.5) * width;
        const outward =
          radius + (v - 0.5) * 0.156 - 0.063 * Math.abs(2 * u - 1);
        points.push(
          outward * Math.cos(a) - lateral * Math.sin(a),
          0.63 * (h - 0.5) + 0.41 * (v - 0.5) - 0.07 * (2 * v - 1) ** 2,
          outward * Math.sin(a) + lateral * Math.cos(a),
        );
        tex.push(u, v);
        if (row && j) {
          const q = start + row * 3 + j;
          indices.push(q - 4, q - 3, q, q - 4, q, q - 1);
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(tex, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
function barkMap() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#cabfb0";
  g.fillRect(0, 0, 256, 512);
  let seed = 148;
  const rand = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
  for (let i = 0; i < 3100; i++) {
    const x = rand() * 256,
      y = rand() * 512;
    g.strokeStyle = i % 3 ? "#432d1b51" : "#fdfbe69c";
    g.lineWidth = rand() * 2.2;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(
      x + rand() * 6 - 3,
      y + rand() * 30,
      x + rand() * 6 - 3,
      y + rand() * 61,
    );
    g.stroke();
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapT = T.RepeatWrapping;
  map.repeat.y = 2;
  return map;
}
const barkTexture = barkMap();

const foliage = crown();
const maps = [0, 1, 2, 3].map(pattern);
let mirror: any;
const bank = new Map<string, any>();
let bankKey = "";
export function world(
  scene,
  loc,
  cx,
  cz,
  night,
  wet,
  reflections = true,
  high = false,
) {
  const net = cityFor(loc);
  let mapped;
  let group = new T.Group();
  scene.add(group);
  let pr = loc.kind == 0,
    lake = loc.kind == 1,
    jp = loc.kind == 2,
    dry = loc.kind == 3 || loc.dry,
    city = pr || jp || loc.city,
    river = pr || loc.river,
    water = river || lake;
  let seed = (loc.lat * 1e4 + loc.lon * 1e5 + cx * 173 + cz) | 0;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const { spacing, span, street, cross, valid, clear, height, grade, bridge } =
    surface(loc);
  const origin = new T.Vector3(cx, 0, cz);
  tileOrigin.value.copy(origin);
  const next = JSON.stringify([
    loc.kind,
    loc.lat,
    loc.lon,
    night,
    wet,
    reflections,
    grade,
  ]);
  if (next !== bankKey) {
    for (const { g, m, pool } of bank.values()) {
      for (const o of pool) o.dispose();
      g.dispose();
      m.dispose();
    }
    bank.clear();
    bankKey = next;
  }
  let plan = [];
  let batches = new Map(),
    tmp = new T.Object3D();
  let cube = new T.BoxGeometry(),
    leaf = new T.IcosahedronGeometry(1, 0),
    cone = new T.ConeGeometry(1, 1, 8),
    stone = new T.CylinderGeometry(0.955, 1, 1, 39, 5);
  let rock = stone.attributes.position;
  for (let i = 0; i < rock.count; i++) {
    let x = rock.getX(i),
      z = rock.getZ(i),
      a = Math.atan2(x, z);
    let r =
      1 +
      0.1 * Math.sin(a * 7) +
      0.035 * Math.cos(a * 17) +
      0.17 * Math.sin(a * 3);
    rock.setXYZ(i, x * r, rock.getY(i) + 0.08 * Math.sin(a * 4), z * r);
  }
  stone.computeVertexNormals();
  function add(x, y, z, w, h, d, color, style = "box", rot = 0, tilt = 0) {
    if (
      style === "road" ||
      (style === "wall" && y < 11) ||
      (style === "plaster" && w > 10 && d > 8) ||
      style === "branchVolume" ||
      style === "farCrown" ||
      style.startsWith("alpine") ||
      (style === "crown" && rot < 1) ||
      (style === "spray" && tilt === 0)
    )
      plan.push([x, z, w, d, style]);
    if (grade && style == "road") style = w > d ? "east" : "north";
    if (style === "box" && w === 4000) style = "soil";
    let a = batches.get(style) || [];
    batches.set(style, a);
    tmp.position.set(x - cx, y, z - cz);
    tmp.rotation.set(0, rot, tilt);
    tmp.scale.set(w, h, d);
    tmp.updateMatrix();
    a.push([tmp.matrix.clone(), new T.Color(color)]);
  }
  function groundDetail(x, z) {
    const distance = Math.min(
      Math.abs(street(x)),
      Math.abs(mod(z + 58, spacing)),
    );
    const edge = Math.min(1, Math.max(0, (distance - 7) / 56));
    const bump =
      Math.abs(
        Math.sin(x * 0.042 + Math.sin(z * 0.054)) * Math.cos(z * 0.043),
      ) *
        5 +
      Math.sin(x * 0.46 + z * 0.2) * 0.21;
    return edge * bump;
  }
  const regionHeight = regionalElevation(loc.lat, loc.lon);
  const wooded =
    regionHeight > 480 && regionHeight < 1850 && Math.abs(loc.lat) < 65;
  function grassMaterial(m) {
    const uv = positionWorld.add(tileOrigin).xz;
    const albedo = load("meadow", "diff");
    const detail = texture(albedo, uv.mul(0.33)).rgb;
    const macro = texture(albedo, uv.yx.mul(0.028)).rgb;
    const tint = macro.g.mul(3.9).add(0.52).clamp(0.65, 1.45);
    const vitality = texture(albedo, uv.mul(0.009))
      .g.mul(3.2)
      .add(wooded || lake ? 0.53 : 0.19)
      .clamp();
    const growth = mix(
      vec3(1.07, 0.96, 0.65),
      vec3(0.74, 1.06, 0.48),
      vitality,
    );
    m.colorNode = detail
      .mul(growth)
      .mul(tint)
      .mul(wet ? 0.76 : 1.28);
    m.aoNode = texture(load("meadow", "arm"), uv.mul(0.33)).r;
    m.normalNode = normalMap(
      texture(load("meadow", "normal"), uv.mul(0.33)),
      vec2(0.72, 0.72),
    );
    m.roughness = wet ? 0.69 : 0.96;
    return m;
  }
  function tree(x, z, y = 0, size = 1) {
    if (net) seed = (Math.round(x * 37) * 17171 + Math.round(z * 71)) | 0;
    let h = (4 + rand() * 5) * size;
    if (dry) {
      add(x, 0.43, z, 0.74, 0.54, 0.67, 0x89783c, "leaf");
      return;
    }
    if (grove) {
      if (grade) y += groundDetail(x, z) - 0.2;
      const theta = x * 2.71 + z;
      const near = Math.hypot(x - cx, z - cz) < (high ? 170 : 105);
      const H = h * (net ? 1.32 : 1.55);
      if (!net && Math.sin(theta) > (lake ? -0.42 : 0.58)) {
        const height = H * 1.52;
        add(
          x,
          y,
          z,
          height,
          height,
          height,
          0xffffff,
          Math.cos(theta) > 0 ? "alpineA" : "alpineB",
          theta,
        );
      } else {
        const sy = H / 4.53,
          sx = sy * (0.86 + 0.25 * Math.sin(theta));
        const tint = [0xfff0cc, 0xd7e9c5, 0xf2e5ad, 0xdde8d0][
          Math.floor(Math.abs(theta)) % 4
        ];
        if (near) add(x, y, z, sx, sy, sx, 0xffffff, "bole", theta);
        else
          add(
            x,
            y + 0.31 * H,
            z,
            0.037 * H,
            0.62 * H,
            0.037 * H,
            0x715946,
            "trunk",
          );
        add(
          x,
          y,
          z,
          sx,
          sy,
          sx,
          tint,
          near ? "branchVolume" : "farCrown",
          theta,
        );
      }
      return;
    }
    if (Math.abs(cx - x) < 310 && Math.abs(cz - z) < 365) {
      // Location-derived variation keeps species and crown width stable on rebase.
      const narrow = Math.sin(x * 13 + z * 7) > 0.62;
      const width = lake ? 0.56 : narrow ? 0.59 : 0.92;
      const bark = 0x836953;
      const trunk = Math.max(0.19, h * 0.042);
      add(x, y + h * 0.32, z, trunk, h * 0.64, trunk, bark, "trunk");
      const near = !lake && Math.hypot(x - cx, z - cz) < (high ? 188 : 134);
      if (near) {
        const theta = x * 2.71 + z;
        for (let i = 0; i < 9; i++) {
          const a = theta + i * 2.4;
          const radius =
            h *
            width *
            (0.14 + 0.138 * Math.sin(i + theta) ** 2) *
            (1 - i * 0.044);
          const dx = Math.cos(a) * radius,
            dz = -Math.sin(a) * radius;
          const start = h * (0.336 + i * 0.032),
            rise = h * (0.21 + 0.04 * Math.sin(i));
          add(
            x + dx / 2,
            y + start + rise / 2,
            z + dz / 2,
            trunk * 0.43,
            Math.hypot(radius, rise),
            trunk * 0.43,
            bark,
            "trunk",
            a,
            -Math.atan2(radius, rise),
          );
          const size = h * (0.47 + 0.12 * Math.cos(theta + i) ** 2);
          add(
            x + dx,
            y + start + rise + size * 0.19,
            z + dz,
            size * width,
            size,
            size * width,
            [0xffedb5, 0xcac995, 0xf1dfaf, 0xc6d4ad][i % 4],
            "spray",
            a,
            0.28 * Math.cos(a),
          );
        }
      }
      if (near) {
        add(
          x,
          y + 0.94 * h,
          z,
          h * width * 0.74,
          h * 0.61,
          h * width * 0.74,
          narrow ? 0xcbd6af : 0xfff0cc,
          "spray",
          x + z,
        );
        return;
      }
      for (let i = 0; i < 3; i++)
        add(
          x,
          y + h * 0.817,
          z,
          h * width,
          h,
          0.001,
          narrow ? 0xcbd6af : 0xfff0cc,
          "crown",
          (i * Math.PI) / 3 + rand() * 0.21,
        );
      return;
    }
    add(x, y + h * 0.32, z, 0.29, h * 0.64, 0.29, 0x514333);
    for (let i = 0; i < 4; i++)
      add(
        x + rand() * 2 - 1,
        y + h * (0.68 + rand() * 0.32),
        z + rand() * 2 - 1,
        h * 0.26,
        h * 0.34,
        h * 0.25,
        [0x485d26, 0x738339, 0x314d25, 0x65772c][i],
        lake ? "pine" : "leaf",
        rand() * 5,
      );
  }
  let ground = dry ? 0xb46a42 : city ? 0x9a9281 : 0x718446;
  if (net) {
    mapped = town(net, group, cx, cz, add, tree, night, wet, high);
  } else {
    releaseGround();
    for (let side of water ? [1, -1] : [1]) {
      let start = water ? (side == 1 ? -8 : -span + 8) : cx - 2000;
      add(start + side * 2000, -0.52, cz, 4000, 1, 4000, ground);
      if (water) add(start, -2, cz, 0.6, 4, 2600, 0x938776, "pave");
    }
    if (water) {
      let m = new T.MeshStandardNodeMaterial({
        roughness: 0.22,
        metalness: 0.45,
      });
      let x = positionWorld.x,
        z = positionWorld.z;
      let rip = sin(
        z
          .mul(19)
          .add(sin(x.mul(8).add(time)))
          .add(time),
      )
        .mul(0.095)
        .add(cos(z.mul(6).add(x).sub(time)).mul(0.083));
      m.normalNode = vec3(rip, float(1), rip.mul(0.7))
        .normalize()
        .transformDirection(cameraViewMatrix);
      let fres = cameraPosition
        .sub(positionWorld)
        .normalize()
        .y.abs()
        .oneMinus()
        .pow(5);
      m.colorNode = mix(
        vec3(0.015, 0.095, 0.102),
        vec3(0.39, 0.55, 0.64),
        fres,
      );
      let o = new T.Mesh(new T.PlaneGeometry(span - 16, 3100), m);
      if (reflections) {
        mirror ??= reflector({ resolutionScale: 0.45, bounces: false });
        if (!mirror.distorted)
          mirror.uvNode = mirror.uvNode.add(vec2(rip.mul(0.02), rip.mul(0.08)));
        mirror.distorted = true;
        m.emissiveNode = mirror.rgb.mul(fres.mul(0.58).add(0.11));
        o.add(mirror.target);
      }
      o.rotation.x = -Math.PI / 2;
      o.position.set(-span / 2 - cx, -2.14, 0);
      group.add(o);
    }
    let center = Math.round((cz + 58) / spacing);
    for (let k = center - 5; k <= center + 5; k++) {
      let z = k * spacing - 58;
      for (let s of water ? [1, -1] : [1]) {
        let end = s == 1 ? 0 : -span;
        add(
          water ? end + s * (Math.max(0, (cx - end) * s - 480) + 480) : cx,
          0.008,
          z,
          960,
          0.048,
          11,
          0xdddde1,
          "road",
        );
      }
      if (river && k % 4 == 0) {
        add(-span / 2, -0.37, z, span, 0.8, 11, 0xdddde1, "road");
        for (let i = -16; i > -span; i -= 24)
          add(i, -2, z, 4, 4, 13, 0x80766b, "pave");
        for (let a of [-1, 1])
          add(-span / 2, 0.45, z + a * 5.45, span - 15, 0.91, 0.36, 0xb7ac97);
      }
    }
    for (let s of water ? [1, -1] : [1])
      for (
        let n = water
          ? Math.max(
              0,
              Math.round(((cx + (s < 0 ? span : 0)) * s) / spacing) - 4,
            )
          : -4;
        n <=
        (water
          ? Math.max(
              4,
              Math.round(((cx + (s < 0 ? span : 0)) * s) / spacing) + 4,
            )
          : 4);
        n++
      ) {
        let x = water
          ? (s == 1 ? 0 : -span) + n * s * spacing
          : (Math.round(cx / spacing) + n) * spacing;
        add(x, 0, cz, 11, 0.05, 1600, 0xe2e1e2, "road");
        for (
          let j = Math.round(cz / 9) - 54;
          j <= Math.round(cz / 9) + 54;
          j++
        ) {
          let z = j * 9;
          seed = (x * 11731 + j * 9514 + 451) | 0;
          if (cross(x, z) && !(lake && n === 0)) continue;
          if (
            water &&
            n === 0 &&
            river &&
            Math.abs(mod(z + 58, spacing * 4)) < 10
          )
            continue;
          add(x, 0.037, z, 0.115, 0.013, 4, 0xfff7dc);
          for (let a of [-1, 1]) {
            add(x + a * 5, 0.038, z, 0.115, 0.012, 9, 0xeee7d5);
            if (pr)
              for (let i of [1.71, 3.15])
                add(x + a * i, 0.043, z, 0.068, 0.018, 9, 0x555559);
            if (!city && !(water && n == 0)) continue;
            add(x + a * 6.66, 0.067, z, 2.52, 0.17, 9, 0xdbd6c9, "pave");
            for (let l = -4; l <= 4; l++)
              add(
                x + a * 5.44,
                0.125,
                z + l,
                0.18,
                0.13,
                0.988,
                l % 2 ? 0xa9a397 : 0xbbb5a9,
              );
            if (
              Math.abs(x - cx) < 100 &&
              Math.abs(z - cz) < 110 &&
              j % 3 == 0
            ) {
              add(x + a * 5.18, 0.046, z, 0.32, 0.022, 0.7, 0x232527);
              for (let b = -3; b <= 3; b++)
                add(
                  x + a * 5.18,
                  0.061,
                  z + b * 0.09,
                  0.3,
                  0.012,
                  0.021,
                  0x777777,
                );
            }
            if (
              city &&
              a === 1 &&
              Math.abs(j) % 4 !== 2 &&
              Math.abs(j) % 6 === 1 &&
              Math.abs(z - cz) > 12 &&
              Math.abs(z - cz) < 175 &&
              Math.abs(x - cx) < 135
            ) {
              let X = x + 7.13,
                C = [0x304855, 0x762a25, 0xe5e4d8, 0x323234][Math.abs(j) % 4];
              add(X, 0.622, z, 1.67, 0.51, 4.14, C, "shell");
              add(X, 0.399, z, 1.68, 0.125, 4.18, 0x202126, "shell");
              add(X, 0.633, z + 2.08, 0.47, 0.116, 0.033, 0xddd8bb);
              for (let b of [-1, 1]) {
                add(X + b * 0.734, 1.04, z + 0.04, 0.05, 0.535, 0.129, C);
                add(
                  X + b * 0.83,
                  0.933,
                  z - 0.85,
                  0.26,
                  0.125,
                  0.23,
                  C,
                  "shell",
                );
                add(X, 0.82, z + b * 2.051, 1.45, 0.038, 0.06, 0x2d3034);
                for (let d of [-1, 1]) {
                  add(
                    X + 0.805 * b,
                    0.444,
                    z + 1.398 * d,
                    0.215,
                    0.334,
                    0.334,
                    0xb6b8bf,
                    "tyre",
                  );
                  add(
                    X + 0.785 * b,
                    0.444,
                    z + 1.398 * d,
                    0.228,
                    0.599,
                    0.599,
                    0x171719,
                    "tyre",
                  );
                }
              }
              add(X, 1.024, z + 0.1, 1.45, 0.54, 2.38, 0x202c36);
              add(X, 1.31, z + 0.1, 1.49, 0.084, 2.36, C);
              for (let side of [-1, 1]) {
                add(
                  X + side * 0.61,
                  0.71,
                  z + 2.076,
                  0.37,
                  0.14,
                  0.032,
                  0xad1d13,
                );
              }
            }
            if (pr && n == 0 && Math.abs(z - cz) < 175 && a == -1)
              roadside(add, x, z, a, j);
            if (pr && Math.abs(x - cx) < 150) {
              add(x + 2.43 * a, 5.63, z, 0.023, 0.023, 9, 0x211c1a);
              if (j % 4 === 0) {
                add(x + 3 * a, 5.88, z, 6.1, 0.029, 0.045, 0x282425);
                add(x + 2.43 * a, 5.75, z, 0.031, 0.265, 0.031, 0x332b29);
              }
            }
            if (j % 4 == 0) {
              let u = x + a * 6.05;
              add(u, 3.65, z, 0.126, 7.3, 0.126, 0x33363a);
              add(u - a * 0.84, 7.21, z, 1.8, 0.084, 0.085, 0x393e42);
              add(
                u - a * 1.61,
                7.13,
                z,
                0.59,
                0.15,
                0.31,
                night ? 0xffdda1 : 0x555555,
                "lit",
              );
              if (pr || jp) add(u, 6.53, z, 0.026, 0.027, 36, 0x171719);
            }
            if (water && n == 0 && a == -s) {
              add(x + a * 7.7, 0.95, z, 0.085, 0.098, 9, 0x292a29);
              for (let l = -4; l <= 4; l++)
                add(x + a * 7.7, 0.55, z + l, 0.056, 0.84, 0.056, 0x393937);
            }
            if (Math.abs(j) % 4 == 2 && Math.abs(x - cx) < 202)
              tree(x + a * 7, z);
          }
        }
        if (!city) continue;
        for (let k = center - 4; k <= center + 4; k++) {
          let count = jp ? 4 : 5,
            w = (spacing - 18) / count;
          for (let j = 0; j < count; j++) {
            seed =
              (loc.kind + 25) * 371 + Math.round(x) * 787 + k * 373 + j * 179;
            let u = x + s * (17 + rand() * 2),
              z = k * spacing - 49 + w * (j + 0.5),
              h = jp ? 15 + rand() ** 2 * 71 : 12 + rand() * 10;
            let color = jp
              ? 0xd4e1f4
              : [0xe8c195, 0xffebc3, 0xe39c7b, 0xb4c9ba, 0xf7dfc8][
                  Math.floor(rand() * 5)
                ];
            if (pr && Math.abs(u - cx) < 66 && Math.abs(z - cz) < 108)
              frontage(add, u, z, w, h, s, color, Math.abs(j + k * 13), night);
            else
              for (let f = 0; f < h; f += 17) {
                let height = Math.min(17, h - f);
                add(u, f + height / 2, z, 16, height, w - 0.18, color, "wall");
              }
            add(u, h, z, 16.6, 0.48, w + 0.2, 0xf2e5d1);
            if (!jp) {
              for (let a of [-1, 1])
                add(
                  u + 4 * a,
                  h + 1.58,
                  z,
                  8.98,
                  0.37,
                  w,
                  0xffffff,
                  "roof",
                  0,
                  -a * 0.37,
                );
              add(u + 2, h + 3.1, z + 2, 1.12, 2.1, 1, 0x955444);
            } else {
              add(u, h + 1, z, 6, 2, 5, 0x5c6367);
              add(
                u - s * 8.27,
                7,
                z + w * 0.33,
                0.56,
                8,
                1.16,
                [0xe63958, 0x6dcaff, 0xffcc76][j % 3],
                "lit",
              );
            }
            add(
              u - s * 8.1,
              3.6,
              z,
              0.74,
              0.3,
              w - 0.5,
              jp ? 0x61d2ff : 0xede3c7,
              jp ? "lit" : "box",
            );
            add(u - s * 8.05, 1.65, z, 0.2, 3.24, 2.12, 0x393232);
            if (Math.abs(u - cx) < 155 && Math.abs(z - cz) < 205) {
              let face = u - s * 8.15;
              for (let d of [-1, 1]) {
                add(
                  face,
                  1.58,
                  z + d * w * 0.27,
                  0.21,
                  2.95,
                  w * 0.32,
                  night ? 0xeab16b : 0x293d4a,
                  night ? "lit" : "box",
                );
                for (let r = -1; r <= 1; r++)
                  add(
                    face - s * 0.15,
                    1.64,
                    z + d * w * 0.27 + r * w * 0.14,
                    0.12,
                    3,
                    0.083,
                    0x554c43,
                  );
                add(
                  face - s * 0.19,
                  2.49,
                  z + d * w * 0.27,
                  0.19,
                  0.09,
                  w * 0.34,
                  0xb7aa96,
                );
                add(
                  face - s * 0.18,
                  3.01,
                  z + d * w * 0.27,
                  1.17,
                  0.153,
                  w * 0.34,
                  jp ? 0x233d46 : [0x814537, 0x32473a, 0x574641][j % 3],
                  "box",
                  0,
                  s * 0.21,
                );
                add(
                  face - s * 0.09,
                  1.62,
                  z + d * 1.12,
                  0.24,
                  3.24,
                  0.17,
                  0xe3d3b9,
                );
              }
              add(face - s * 0.1, 1.58, z, 0.17, 2.87, 1.7, 0x473326);
              add(face - s * 0.22, 1.99, z, 0.09, 1.7, 1.3, 0x243139);
              add(face - s * 0.25, 1.26, z + 0.66, 0.14, 0.56, 0.05, 0xb89c62);
              add(face, h / 2, z - w * 0.46, 0.18, h, 0.14, 0x716963);
              for (let floor = 1; floor < 5; floor++) {
                let yy = (floor * h) / 5;
                add(face, yy, z, 0.46, 0.14, w - 0.1, 0xe2d6c6);
                if (j % 2 && floor == 2) {
                  add(face - s * 0.46, yy, z, 1.26, 0.19, 5, 0xd1c2a9);
                  add(face - s * 1.01, yy + 0.87, z, 0.07, 0.07, 5, 0x292b2e);
                  for (let l = -9; l <= 9; l++)
                    add(
                      face - s * 1.01,
                      yy + 0.45,
                      z + l * 0.27,
                      0.036,
                      0.87,
                      0.036,
                      0x292b2e,
                    );
                }
              }
            }
            if (!water) {
              let v = x - 18 - rand() * 2;
              add(v, h * 0.5, z, 16, h, w - 0.19, color, "wall");
              add(v, h, z, 16.3, 0.52, w, 0xaaa79c);
              add(
                v + 8.16,
                3.8,
                z,
                0.41,
                0.42,
                w - 0.3,
                jp ? 0xff4558 : 0xe8c195,
                "lit",
              );
              if (jp) add(v + 8.25, 8, z + 2, 0.65, 6, 1.22, 0xff4630, "lit");
            }
          }
        }
      }
    if (pr || jp)
      for (let k = center - 4; k <= center + 4; k++) {
        let z = k * spacing - 58;
        for (let n = 0; n < 10; n++)
          add(-4.5 + n, 0.051, z + 8, 0.49, 0.012, 3, 0xeee9d9);
        for (let s of [-1, 1]) {
          add(s * 5.96, 1.59, z + 9, 0.095, 3.2, 0.095, 0x383c3d);
          add(s * 5.96, 3.12, z + 9, 0.33, 0.92, 0.28, 0x1b2024);
          add(s * 5.96, 2.86, z + 9.15, 0.168, 0.168, 0.055, 0x53ff90, "lit");
        }
      }
    if (!city && (!grove || dry || lake))
      for (let i = 0; i < 1300; i++) {
        let x = cx + rand() * 950 - 475,
          z = cz + rand() * 980 - 490;
        if (
          (!water || x > 9 || x < -span - 9) &&
          Math.abs(street(x)) > 9 &&
          !cross(x, z)
        )
          tree(x, z);
      }
    // Stable stands outside the road reservations. Keep open patches.
    if (grove && !city && !dry) {
      // Absolute cell seeds prevent stands jumping when the local origin
      // changes. Open valley floors alternate with denser hill woodland.
      for (let i = Math.floor(cx / 43) - 9; i <= Math.floor(cx / 43) + 9; i++)
        for (
          let j = Math.floor(cz / 43) - 9;
          j <= Math.floor(cz / 43) + 9;
          j++
        ) {
          seed =
            Math.imul(i + 1, 23131) ^
            Math.imul(j + 77, 87117) ^
            Math.round(loc.lon * 1000);
          const density =
            Math.sin(i * 0.68 + loc.lat) + Math.cos(j * 0.81 - loc.lon);
          const cluster = lake
            ? density > 0.19
            : wooded
              ? density > -1.65
              : density > 0.93;
          const count = lake
            ? cluster
              ? 12
              : 2
            : cluster
              ? wooded
                ? 29
                : 16
              : wooded
                ? 7
                : 2;
          for (let k = 0; k < count; k++) {
            const x = i * 43 + rand() * 43,
              z = j * 43 + rand() * 43;
            if (
              (!water || x > 9 || x < -span - 9) &&
              Math.abs(street(x)) > 7.8 &&
              !cross(x, z)
            ) {
              const scale = 0.62 + rand() * 0.78;
              tree(x, z, 0, scale);
              if (cluster && k % 4 === 0) {
                const h = 1.6 + rand() * 1.7;
                add(
                  x,
                  groundDetail(x, z) - 0.63,
                  z,
                  h * 0.78,
                  h * 0.52,
                  h * 0.72,
                  0xd3cd90,
                  "farCrown",
                  x + z,
                );
              }
            }
          }
        }
    }
    // Drift-grown thickets under the tree line, leaving junctions unobstructed.
    if (grove && !city && !dry)
      for (let j = Math.floor(cz / 11) - 17; j <= Math.floor(cz / 11) + 17; j++)
        for (const side of [-1, 1]) {
          seed = Math.imul(j + 717, 198931) ^ Math.round(loc.lat * 1000) ^ side;
          const center = 11 * j + rand() * 7;
          const verge =
            side * (8.4 + rand() * 6) + Math.round(cx / spacing) * spacing;
          if (
            cross(verge, center) ||
            (water && verge < 9) ||
            Math.abs(street(verge)) < 7.5
          )
            continue;
          if (rand() > 0.36) tree(verge, center, 0, 0.49 + rand() * 0.63);
          for (let k = 0; k < 8; k++) {
            const x = verge + rand() * 2 - 1,
              z = center + rand() * 8 - 4;
            const h = 0.48 + rand() * 1.5;
            add(
              x,
              groundDetail(x, z) - 0.48 * h,
              z,
              h * 0.39,
              h * 0.33,
              h * 0.36,
              k % 2 ? 0xc1ba72 : 0x9faf66,
              "farCrown",
              x + z,
            );
          }
        }
    for (let i = 0; i < 82; i++) {
      seed = ((i + 378) * 7873 + loc.lat * 839) | 0;
      let a = i * 2.4,
        r = 735 + rand() * 560,
        x = cx + Math.cos(a) * r,
        z = cz + Math.sin(a) * r,
        h = (lake ? 350 : dry ? 170 : 105) * (0.32 + rand());
      if (dry && Math.abs(x - cx) < 135) continue;
      if (dry && i % 3) continue;
      if (dry) {
        for (let j = 0; j < 20; j++) {
          let v = j / 20;
          add(
            x,
            h * (0.04 + v * 0.93),
            z,
            (1 - v) ** 6 * 103 + 51 + rand() * 7,
            h * 0.075,
            (1 - v) ** 6 * 88 + 53 + rand() * 7,
            j % 3 ? 0x9b4424 : 0x81381e,
            "stone",
          );
        }
        add(x, h * 0.32, z, 63, h * 0.68, 61, 0x984529, "stone");
        add(x, h * 0.77, z, 53, h * 0.49, 53, 0xab5532, "stone");
        add(x, h, z, 41, 7, 40, 0x753722, "stone");
      }
    }
    if (!dry) {
      let rows = 38,
        cols = 384,
        vertices = [],
        rgb = [],
        faces = [];
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
          let a = (2 * Math.PI * i) / cols,
            t = j / rows;
          let r = 490 + 1530 * t,
            x = Math.cos(a) * r,
            z = Math.sin(a) * r;
          let u = x + cx,
            v = z + cz;
          let h = 0,
            amp = 1;
          for (let f = 0.004; f < 0.23; f *= 2.09) {
            h +=
              amp *
              (1 -
                Math.abs(
                  Math.sin(u * f + Math.cos(v * f * 0.7)) *
                    Math.cos(v * f * 1.6 + Math.sin(u * f)),
                ));
            amp *= 0.52;
          }
          let y =
            (lake ? 271 : pr ? 57 : 114) *
              Math.pow(h * 0.62, 2.1) *
              Math.min(1, t * 3.1) -
            16;
          let dem = localRelief(loc, u, v);
          if (dem != null)
            y =
              y * 0.42 +
              Math.max(0, dem - localRelief(loc, 0, 0)) * Math.min(1, t * 3.1) -
              (r * r) / 12756274;
          let shade = 1 + 0.1 * Math.sin(u * 19 + v * 7);
          let color = new T.Color(
            lake && y > 253 + 22 * Math.sin(v * 0.03)
              ? 0xf1f6ff
              : y > 203
                ? 0x727578
                : lake
                  ? 0x234639
                  : 0x435833,
          ).multiplyScalar(shade);
          rgb.push(color.r, color.g, color.b);
          vertices.push(x, y, z);
          let k = vertices.length / 3 - 1;
          if (i && j)
            faces.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1);
        }
      let g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
      g.setIndex(faces);
      g.computeVertexNormals();
      group.add(
        new T.Mesh(
          g,
          new T.MeshStandardMaterial({
            vertexColors: true,
            side: T.DoubleSide,
          }),
        ),
      );
    }
    if (lake || pr) {
      let x = lake ? -97 : -253,
        z = lake ? -219 : -157;
      if (lake) {
        for (let i = 0; i < 680; i++) {
          let a = rand() * Math.PI * 2,
            r = 25 + rand() * 55;
          if (i < 110 && grove) {
            let h = 6 + rand() * 8;
            add(
              x + Math.cos(a) * r * 0.45,
              3,
              z + Math.sin(a) * r * 0.24,
              h,
              h,
              h,
              0xffffff,
              i % 2 ? "alpineA" : "alpineB",
              a,
            );
          } else if (i < 110)
            add(
              x + Math.cos(a) * r * 0.45,
              4 + rand() * 2,
              z + Math.sin(a) * r * 0.24,
              1.8,
              4 + rand() * 4,
              1.7,
              0xffffff,
              "pine",
            );
          else {
            let X = 11 + rand() * 180,
              Z = cz + rand() * 590 - 295;
            if (Math.abs(mod(Z + 58, spacing)) > 9) {
              let height = 7 + rand() * 12;
              if (grove)
                add(
                  X,
                  0,
                  Z,
                  height,
                  height,
                  height,
                  0xffffff,
                  X % 2 < 1 ? "alpineA" : "alpineB",
                  X,
                );
              else
                for (let j = 0; j < 3; j++)
                  add(
                    X,
                    height / 2,
                    Z,
                    height * 0.49,
                    height,
                    0.01,
                    0xffffff,
                    "pine",
                    1.047 * j + X,
                  );
            }
          }
        }
        for (let i = -150; i < 150; i++) {
          let R = 0.3 + rand();
          add(
            -8 - rand() * 3,
            -1.7,
            cz + i * 2,
            R,
            R * 0.75,
            R * 0.95,
            0x6a6862,
            "leaf",
            rand() * 3,
          );
        }
        for (let i = -2; i <= 2; i++) {
          add(x + 9.57, 17, z + i * 4, 0.12, 6, 1.24, 0x433021);
          add(x + 3.06, 38, z + 10 + i * 0.91, 0.15, 4, 0.53, 0x323135);
        }
        add(x, 43, z + 10, 7, 0.6, 7, 0xe5d6b7);
        add(x, 64, z + 10, 0.19, 5, 0.19, 0x503322);
        add(x, 65, z + 10, 2.1, 0.16, 0.18, 0x503322);
        add(x, -2, z, 53, 12, 35, 0x46602b, "leaf");
        for (let i = 0; i < 30; i++)
          tree(x + rand() * 58 - 29, z + rand() * 29 - 14, 4);
      }
      add(x, 16, z, 19, 23, 27, 0xeed6aa);
      add(x, 29, z, 19, 7, 22, 0x713421, "cone");
      for (let i of lake ? [0] : [-9, 9]) {
        add(x + i, 22, z + 10, 6, 43, 6, 0xe8d6bf);
        add(x + i, 53, z + 10, 5, 21, 5, 0x334640, "cone");
      }
    }
  }
  for (let [style, all] of batches) {
    let sections = new Map();
    for (let obj of all) {
      let v = obj[0].elements,
        key = Math.round(v[12] / 185) + "," + Math.round(v[14] / 185);
      let a = sections.get(key) || [];
      a.push(obj);
      sections.set(key, a);
    }
    let isRoad = ["east", "north", "road"].includes(style);
    if (style === "soil" && grade) continue;
    const botanical = [
      "branchVolume",
      "farCrown",
      "alpineA",
      "alpineB",
      "bole",
    ].includes(style);
    let entry = bank.get(style);
    if (!entry) {
      let g = botanical
        ? botanicalGeometry(style)
        : style === "spray"
          ? sprayGeometry()
          : style === "trunk"
            ? new T.CylinderGeometry(0.235, 0.57, 1, 9)
            : style === "tyre"
              ? new T.CylinderGeometry(0.5, 0.5, 1, 18).rotateZ(Math.PI / 2)
              : style === "shell"
                ? new RoundedBoxGeometry(1, 1, 1, 2, 0.17)
                : style == "pine" || style == "crown"
                  ? new T.PlaneGeometry()
                  : style == "east"
                    ? new T.BoxGeometry(1, 1, 1, 240, 1, 2)
                    : style == "north"
                      ? new T.BoxGeometry(1, 1, 1, 2, 1, 400)
                      : ({ leaf, cone, stone }[style] || cube).clone();

      let m = new T.MeshStandardNodeMaterial({
        roughness: isRoad ? (wet ? 0.19 : 0.86) : 0.78,
        metalness: isRoad && wet ? 0.43 : 0,
      });
      if (style == "wall") {
        m.map = maps[jp ? 3 : 2];
        if (night) {
          m.emissiveMap = m.map;
          m.emissive.setHex(0x756253);
        }
      }
      if (style === "soil" && !city && !dry) grassMaterial(m);
      if (isRoad || style == "pave") {
        surfaceMaterial(m, isRoad ? "road" : "pave", cx, cz, wet);
      }
      if (style === "roof" || style === "plaster")
        surfaceMaterial(m, style, cx, cz, wet);
      if (style === "glazing") {
        m.metalness = 0.64;
        m.roughness = 0.17;
        m.envMapIntensity = 1.6;
      }
      if (style == "lit" && night) m.emissive.setHex(0xffdb94);
      if (grade && style != "soil") {
        let X = positionLocal.x.add(tileOrigin.x),
          Z = positionLocal.z.add(tileOrigin.z);
        m.positionNode = positionLocal.add(
          vec3(
            0,
            sin(Z.div(89))
              .add(sin(Z.div(45)).mul(0.42))
              .add(sin(X.div(92)).mul(0.78))
              .mul(Number(grade)),
            0,
          ),
        );
      }
      if (style === "bole") {
        m.map = grove.wood;
        m.normalMap = grove.bark;
        m.roughness = 0.92;
      } else if (botanical) {
        m.map = grove.atlas;
        m.roughness = 0.96;
        m.alphaTest = 0.19;
        m.alphaToCoverage = true;
        m.side = T.DoubleSide;
        m.emissiveMap = grove.atlas;
        m.emissive.setHex(night ? 0x1e2026 : 0xbec589);
        const bend = positionLocal.y
          .mul(style.startsWith("alpine") ? 0.075 : 0.013)
          .mul(sin(time.mul(1.19).add(positionLocal.z.mul(0.37))));
        m.positionNode = ((m.positionNode || positionLocal) as any).add(
          vec3(bend, 0, bend.mul(0.34)),
        );
      }
      if (style === "trunk") {
        m.map = barkTexture;
        m.roughness = 0.96;
      }
      if (style === "pine" || style === "crown" || style === "spray") {
        m.map = style === "pine" ? fir : foliage;
        m.emissiveMap = m.map;
        m.emissive.setHex(night ? 0x111111 : 0x555742);
        m.side = T.DoubleSide;
        m.alphaTest = 0.37;
        m.roughness = 1;
      }
      if (
        style === "pine" ||
        style === "leaf" ||
        style === "cone" ||
        style === "spray" ||
        style === "crown"
      ) {
        let flutter = sin(positionLocal.x.mul(1.3).add(time.mul(1.7))).mul(
          0.045,
        );
        m.positionNode = ((m.positionNode || positionLocal) as any).add(
          vec3(flutter, 0, 0),
        );
      }
      entry = { g, m, pool: [] };
      bank.set(style, entry);
    }
    const { g, m, pool } = entry;
    let slot = 0;
    for (let a of sections.values()) {
      let o = pool[slot];
      if (!o || o.instanceMatrix.count < a.length) {
        o?.dispose();
        o = pool[slot] = new T.InstancedMesh(
          g,
          m,
          2 ** Math.ceil(Math.log2(a.length * 1.25)),
        );
        o.userData.reusable = true;
      }
      o.userData.canopy = botanical && style !== "bole";
      slot++;
      o.count = a.length;
      a.forEach(([matrix, col], i) => {
        o.setMatrixAt(i, matrix);
        o.setColorAt(i, col);
      });
      o.instanceColor.needsUpdate = o.instanceMatrix.needsUpdate = true;
      o.receiveShadow = true;
      o.castShadow = !isRoad && !["pave", "soil"].includes(style);
      o.computeBoundingSphere();
      o.boundingSphere.radius += 8;
      group.add(o);
    }
  }
  if (grade)
    for (let iz = -3; iz <= 3; iz++)
      for (let ix = -3; ix <= 3; ix++) {
        let X = cx + ix * 300,
          Z = cz + iz * 300;
        let n = Math.max(Math.abs(ix), Math.abs(iz)) < 2 ? 100 : 25;
        let g = new T.PlaneGeometry(300, 300, n, n);
        g.rotateX(-Math.PI / 2);
        let p = g.attributes.position,
          colors = [];
        for (let i = 0; i < p.count; i++) {
          let x = X + p.getX(i),
            z = Z + p.getZ(i),
            distance = Math.min(
              Math.abs(street(x)),
              Math.abs(mod(z + 58, spacing)),
            );
          let edge = Math.min(1, Math.max(0, (distance - 7) / 56));
          p.setY(i, height(x, z) - 0.13 + groundDetail(x, z));
          let c = new T.Color(ground).multiplyScalar(
            0.62 + Math.sin(x * 4.12 + z * 2.7) * 0.084 + 0.25 * edge,
          );
          colors.push(c.r, c.g, c.b);
        }
        g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
        g.computeVertexNormals();
        let mesh = new T.Mesh(
          g,
          !city && !dry
            ? grassMaterial(new T.MeshStandardNodeMaterial())
            : new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
        );
        mesh.position.set(ix * 300, 0, iz * 300);
        mesh.receiveShadow = true;
        group.add(mesh);
      }
  return {
    group,
    plan,
    clear,
    height,
    grade,
    valid,
    spacing,
    water,
    span,
    city,
    ...(net
      ? {
          tick: mapped.tick,
          mini: mapped.mini,
          clearance: net.clearance,
          height: net.height,
          clear: net.clear,
          elevation: net.elevation,
          valid: net.valid,
          water: false,
        }
      : {}),
    dispose() {
      scene.remove(group);
      let resources = new Set<any>();
      group.children.forEach((o: any) => {
        if (o.userData.reusable) return;
        o.dispose?.();
        if (o.userData.sharedTraffic) return;
        resources.add(o.geometry);
        resources.add(o.material);
      });
      resources.forEach((o) => o.dispose());
      group.clear();
    },
  };
}
