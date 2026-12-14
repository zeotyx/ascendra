import { quay } from "./quay";
import { civicSquare } from "./civic";
import { saturation, precipitation } from "./climate";
import { tram } from "./tram";
import { bays } from "./bays";
import { tower, theatre } from "./landmarks";
import { traffic } from "./traffic";
import * as T from "three/webgpu";
import {
  texture,
  uv,
  positionWorld,
  normalMap,
  mix,
  vec2,
  vec3,
  sin,
  time,
} from "three/tsl";
import { distress, load, tileOrigin } from "./district";

function footprint(ctx, rings) {
  ctx.beginPath();
  for (let ring of rings) {
    ctx.moveTo(...ring[0]);
    for (let p of ring) ctx.lineTo(...p);
    ctx.closePath();
  }
  ctx.fill("evenodd");
}
const envelopes = new WeakMap<any, number[]>();
function intersects(item, rings, x, z, half) {
  let bounds = envelopes.get(item);
  if (!bounds) {
    let x0 = Infinity,
      z0 = Infinity,
      x1 = -Infinity,
      z1 = -Infinity;
    for (const line of rings)
      for (const [u, v] of line) {
        x0 = Math.min(x0, u);
        z0 = Math.min(z0, v);
        x1 = Math.max(x1, u);
        z1 = Math.max(z1, v);
      }
    bounds = [x0, z0, x1, z1];
    envelopes.set(item, bounds);
  }
  return (
    bounds[0] <= x + half &&
    bounds[1] <= z + half &&
    bounds[2] >= x - half &&
    bounds[3] >= z - half
  );
}
function raster(data, x, z, span, n, mini = false) {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const ctx = c.getContext("2d");
  ctx.fillStyle = mini ? "#25313a" : "#000";
  ctx.fillRect(0, 0, n, n);
  ctx.translate(n / 2, n / 2);
  ctx.scale(n / span, n / span);
  ctx.translate(-x, -z);
  for (let [items, color] of [
    [data.g, mini ? "#395847" : "#0f0"],
    [data.w, mini ? "#235276" : "#00f"],
    ...(mini ? [[data.b, "#46525e"]] : []),
  ] as any) {
    ctx.fillStyle = color;
    for (const item of items) {
      if (!intersects(item[1], [item[1]], x, z, span / 2)) continue;
      footprint(ctx, item.slice(1));
    }
  }
  ctx.lineJoin = ctx.lineCap = "round";
  for (let edge of [true, false]) {
    ctx.strokeStyle = mini
      ? edge
        ? "#909fa9"
        : "#697c89"
      : edge
        ? "#000"
        : "#f00";
    for (let [w, , line] of data.r) {
      if (!intersects(line, [line], x, z, span / 2 + w / 2 + 2)) continue;
      ctx.lineWidth = w + (edge ? (mini ? 1.5 : 3) : 0);
      ctx.beginPath();
      ctx.moveTo(line[0][0], line[0][1]);
      for (let [x, z] of line) ctx.lineTo(x, z);
      ctx.stroke();
    }
  }
  return c;
}
// North-up lane confirmation in map coordinates. Fit both the pin and
// the actual spawn, even if a large river or block separates them.
export function arrivalMap(canvas: HTMLCanvasElement, data, pin, pose) {
  const px = pin.dx ?? 0,
    pz = pin.dz ?? 0;
  const x = (px + pose.x) * 0.5,
    z = (pz + pose.z) * 0.5;
  const w = canvas.width,
    h = canvas.height;
  const span = Math.max(
    280,
    Math.abs(px - pose.x) * 1.3,
    ((Math.abs(pz - pose.z) * w) / h) * 1.35,
  );
  const c = canvas.getContext("2d");
  const map = raster(data, x, z, span, w, true);
  c.drawImage(map, 0, (h - w) / 2);
  const u = w / 2 + ((px - x) * w) / span,
    v = h / 2 + ((pz - z) * w) / span;
  c.save();
  c.strokeStyle = "#ffe278";
  c.lineWidth = 3;
  c.beginPath();
  c.arc(u, v, 10, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([5, 6]);
  c.beginPath();
  c.moveTo(u, v);
  c.lineTo(w - u, h - v);
  c.stroke();
  c.restore();
  c.save();
  c.translate(w - u, h - v);
  c.rotate(pose.h);
  c.strokeStyle = "#0a1521";
  c.lineWidth = 5;
  c.fillStyle = "#ffcc32";
  const arrow = new Path2D("M0 -19L13 14L0 9L-13 14Z");
  c.stroke(arrow);
  c.fill(arrow);
  c.restore();
  c.fillStyle = "#101b28dd";
  c.fillRect(10, 10, 42, 38);
  c.font = "bold 23px system-ui";
  c.fillStyle = "white";
  c.fillText("N", 22, 38);
  canvas.hidden = false;
}

// A single active city owns the visible 4x4 grid. The 300 m boundaries
// coincide with both the 20 m height samples and the 4 m terrain lattice.
const groundTiles = new Map<string, ReturnType<typeof groundTile>>();
export function releaseGround() {
  for (const cell of frontCells.values()) retire(cell);
  frontCells.clear();
  for (const tile of groundTiles.values()) tile.dispose();
  groundTiles.clear();
}
// The same placements drive the fixtures and ground irradiance. Cache even
// empty edge lists so a new terrain tile never repeats the junction tests.
const fixtures = new WeakMap<object, number[][]>();
function lamps(e, valid) {
  let list = fixtures.get(e);
  if (!list) {
    list = [];
    const { x, z, a, b, w, len } = e;
    for (let t = 9; t < len - 5; t += 29) {
      const u = x + a * t - b * (w / 2 + 0.63),
        v = z + b * t + a * (w / 2 + 0.63);
      if (!valid(u, v)) list.push([u, v, t]);
    }
    fixtures.set(e, list);
  }
  return list;
}

// One metre texels with a two texel border. Ground shading follows grades
// without coplanar decals or a separate shadow pass for each luminaire.
function illumination(net, cx, cz) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 304;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "black";
  c.fillRect(0, 0, 304, 304);
  c.translate(152 - cx, 152 - cz);
  c.globalCompositeOperation = "lighter";
  for (const e of net.edges) {
    if (Math.abs(e.x - cx) > 166 + e.len || Math.abs(e.z - cz) > 166 + e.len)
      continue;
    for (const [u, v] of lamps(e, net.valid)) {
      const x = u + e.b * 2.25,
        z = v - e.a * 2.25;
      if (Math.abs(x - cx) > 164 || Math.abs(z - cz) > 164) continue;
      const pool = c.createRadialGradient(x, z, 0, x, z, 11);
      pool.addColorStop(0, "#ffffff");
      pool.addColorStop(0.26, "#c8c8c8");
      pool.addColorStop(0.6, "#444444");
      pool.addColorStop(1, "#000000");
      c.fillStyle = pool;
      c.fillRect(x - 11, z - 11, 22, 22);
    }
  }
  return new T.CanvasTexture(canvas);
}

function terrain(net, group, cx, cz, wet, high, night) {
  const keys = new Set<string>();
  const x = Math.round(cx / 300),
    z = Math.round(cz / 300);
  for (let i = x - 2; i < x + 2; i++)
    for (let j = z - 2; j < z + 2; j++) {
      const u = i * 300 + 150,
        v = j * 300 + 150;
      const key = [net.data.lon, wet, high, night, i, j].join("/");
      keys.add(key);
      let tile = groundTiles.get(key);
      if (!tile) {
        tile = groundTile(net, u, v, wet, high, night);
        groundTiles.set(key, tile);
      }
      tile.mesh.position.set(u - cx, 0, v - cz);
      group.add(tile.mesh);
    }
  for (const [key, tile] of groundTiles)
    if (!keys.has(key)) {
      tile.dispose();
      groundTiles.delete(key);
    }
}
// One linear mask at two samples per metre. Shared border samples keep the
// street profile continuous across patches. Red holds foundation occlusion,
// green follows tyre paths, blue stores curb grit and gutter dampness.
function streetProfile(net, cx, cz) {
  const c = document.createElement("canvas");
  c.width = c.height = 608;
  const g = c.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, 608, 608);
  g.scale(2, 2);
  g.translate(152 - cx, 152 - cz);
  g.lineJoin = g.lineCap = "round";
  g.globalCompositeOperation = "lighter";
  for (const [, r, ...holes] of net.data.b) {
    if (!intersects(r, [r], cx, cz, 163)) continue;
    g.beginPath();
    for (const ring of [r, ...holes]) {
      g.moveTo(ring[0][0], ring[0][1]);
      for (const [x, z] of ring) g.lineTo(x, z);
      g.closePath();
    }
    for (const [width, weight] of [
      [16, 23],
      [9, 32],
      [4, 47],
      [1.8, 62],
      [0.72, 89],
    ]) {
      g.strokeStyle = "rgb(" + weight + ",0,0)";
      g.lineWidth = width;
      g.stroke();
    }
  }
  for (const { a, b, x, z, w, len, one } of net.edges) {
    if (
      Math.abs(x - cx) > 166 + len ||
      Math.abs(z - cz) > 166 + len ||
      len < 0.5
    )
      continue;
    const line = (d, width, col) => {
      g.strokeStyle = col;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(x - b * d, z + a * d);
      g.lineTo(x - b * d + a * len, z + a * d + b * len);
      g.stroke();
    };
    for (const s of [-1, 1]) {
      const flank = s * w * 0.5;
      line(flank, 1.96, "#00002c");
      line(flank, 0.86, "#00006a");
      line(flank, 0.41, "#00005e");
      if (one && s < 0) continue;
      const lane = one ? 0 : s * w * 0.225;
      for (const r of [-0.8, 0.8]) {
        line(lane + r, 1.14, "#003400");
        line(lane + r, 0.52, "#009400");
      }
    }
  }
  return new T.CanvasTexture(c);
}

function groundTile(net, cx, cz, wet, high, night) {
  const size = 300;
  // Include adjacent texels for filtered reads at shared borders.
  const pixels = high ? 2048 : 1024,
    gutter = 8,
    total = pixels + 2 * gutter;
  const mask = new T.CanvasTexture(
    raster(net.data, cx, cz, (size * total) / pixels, total),
  );
  mask.anisotropy = 8;
  const m = new T.MeshStandardNodeMaterial();
  const coord = positionWorld.add(tileOrigin).xz,
    weights = texture(
      mask,
      uv()
        .mul(pixels / total)
        .add(gutter / total),
    ),
    a = weights.r,
    b = weights.g,
    w = weights.b;
  // Fan-pattern granite paving around the square, aligned to the long street.
  const precinct =
    net.data.lon === 15.779 && Math.abs(cx) <= 150 && Math.abs(cz) <= 150;
  const pavingUV = vec2(
    coord.x.mul(0.929).sub(coord.y.mul(0.37)),
    coord.x.mul(0.37).add(coord.y.mul(0.929)),
  );
  function sample(key) {
    return mix(
      precinct
        ? texture(load("setts", key), pavingUV.mul(0.4))
        : texture(load("pave", key), coord.mul(0.34)),
      texture(load("road", key), coord.mul(0.201)),
      a,
    );
  }
  const wave = sin(coord.x.mul(3).add(coord.y.mul(7)).add(time)).mul(0.035);
  // Shared world coordinates keep patches stable when the local origin moves.
  const surface = streetProfile(net, cx, cz);
  const relief = texture(
    surface,
    uv()
      .mul(300 / 304)
      .add(2 / 304),
  );
  const occlusion = relief.r.mul(-0.46).add(1);
  const roadMap = load("road", "diff");
  const wear = texture(distress(), coord.div(26)).r;
  const broad = texture(roadMap, coord.yx.mul(0.011)).g;
  const variation = texture(roadMap, coord.yx.mul(0.034)).r;
  const grit = relief.b.mul(variation.mul(2.5).add(0.45)).clamp();
  const tracks = relief.g.mul(variation.mul(1.3).add(0.68)).clamp();
  const deposit = variation
    .mul(1.8)
    .add(broad.mul(2.1))
    .add(0.54)
    .clamp(0.65, 1.29);
  const roadTint = wear
    .mul(deposit)
    .mul(tracks.mul(-0.24).add(1))
    .mul(grit.mul(-0.44).add(1))
    .mul(mix(0.685, 0.328, saturation));
  const diffuse = sample("diff")
    .rgb.mul(
      mix(
        mix(precinct ? 1.32 : 1.24, precinct ? 0.95 : 0.81, saturation),
        roadTint,
        a,
      ),
    )
    .mul(mix(vec3(1), vec3(1.03, 0.96, 0.81), grit))
    .mul(occlusion);
  const ripples = texture(
    load("road", "normal"),
    coord.mul(0.011).add(vec2(time.mul(0.006), time.mul(0.003))),
  ).rgb;
  m.colorNode = mix(
    mix(
      diffuse,
      texture(load("meadow", "diff"), coord.mul(0.42))
        .rgb.mul(vec3(0.89, 1.11, 0.63))
        .mul(occlusion),
      b,
    ),
    vec3(0.023, 0.075, 0.09).add(wave.mul(0.26)),
    w,
  );
  const lightMap = night ? illumination(net, cx, cz) : null;
  if (lightMap) {
    const pool = texture(
      lightMap,
      uv()
        .mul(300 / 304)
        .add(2 / 304),
    ).r;
    m.emissiveNode = diffuse
      .mul(vec3(1.7, 1.08, 0.54))
      .mul(pool)
      .mul(w.oneMinus())
      .mul(b.mul(-0.75).add(1));
  }
  const arm = sample("arm");
  const pools = variation
    .mul(3.2)
    .add(broad.mul(1.8))
    .add(grit.mul(0.61))
    .add(tracks.mul(0.28))
    .add(saturation.mul(0.18))
    .smoothstep(0.78, 1.31)
    .mul(a)
    .mul(saturation);
  const rough = arm.g
    .mul(tracks.mul(a).mul(-0.14).add(1))
    .mul(mix(1, 0.63, saturation));
  m.roughnessNode = mix(mix(rough, 0.102, pools), 0.115, w);
  m.metalness = 0;
  // Offset circular wave fronts per 45 cm cell, damped toward each rim.
  const cell = coord.mul(2.2),
    noise = texture(roadMap, cell.floor().mul(0.071)).rg;
  const delta = cell.fract().sub(0.5).add(noise.sub(0.35).mul(0.29));
  const radius = delta.length(),
    age = time.mul(1.62).add(noise.x.mul(41)).fract();
  const phase = radius.sub(age.mul(0.4));
  const slope = sin(phase.mul(65))
    .mul(phase.abs().mul(-10).add(1).max(0))
    .mul(age.oneMinus())
    .mul(precipitation)
    .mul(pools);
  const surfaceNormal = mix(
    sample("normal").rgb,
    vec3(0.5, 0.5, 1),
    pools.mul(0.92),
  ).add(vec3(delta.mul(slope), 0));
  m.normalNode = normalMap(mix(surfaceNormal, ripples, w), vec2(0.65, 0.65));
  m.aoNode = arm.r.pow(1.36).mul(occlusion);
  const g = new T.PlaneGeometry(size, size, 75, 75).rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, net.height(cx + pos.getX(i), cz + pos.getZ(i)));
  // Sample outside the tile as well so normals agree at shared vertices.
  const normal = g.attributes.normal;
  const n = new T.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const x = cx + pos.getX(i),
      z = cz + pos.getZ(i);
    n.set(
      net.height(x - 4, z) - net.height(x + 4, z),
      8,
      net.height(x, z - 4) - net.height(x, z + 4),
    ).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  m.userData.pavement = true;
  let mesh = new T.Mesh(g, m);
  mesh.receiveShadow = true;
  mesh.userData.reusable = true;
  return {
    mesh,
    dispose() {
      lightMap?.dispose();
      surface.dispose();
      mask.dispose();
      g.dispose();
      m.dispose();
    },
  };
}
const atlases = new Map();
function facade(night) {
  if (atlases.has(night)) return atlases.get(night);
  let c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  let p = c.getContext("2d");
  let seed = 3953,
    rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      p.save();
      p.translate(i * 256, j * 256);
      const rect = (x, y, w, h, col) => {
        p.fillStyle = col;
        p.fillRect(x, y, w, h);
      };
      rect(0, 0, 256, 256, "#eee8df");
      for (let k = 0; k < 6300; k++)
        rect(
          rand() * 256,
          rand() * 256,
          rand() * 3,
          rand() * 3,
          "rgba(63,47,38," + rand() * 0.16 + ")",
        );
      for (let y = 0; y < 256; y += 32) rect(0, y, 256, 1, "#c7bdad");
      rect(0, 0, 256, 9, "#a69b8a");
      rect(0, 2, 256, 3, "#fff9ee");
      rect(59, 38, 144, 191, "#9b9285");
      rect(57, 32, 140, 190, "#fffdf4");
      rect(68, 45, 120, 165, "#544e48");
      rect(
        76,
        53,
        107,
        153,
        night && rand() > 0.5
          ? "#ffcd83"
          : ["#33404c", "#475462", "#263440", "#344154"][i],
      );
      for (let x of [77, 161])
        for (let f = 0; f < 4; f++)
          rect(
            x + 4 * f,
            55,
            4,
            150,
            "rgba(255,239,214," + rand() * 0.45 + ")",
          );
      rect(77, 54, 105, rand() * 38, "#686358");
      for (let x of [75, 125, 179]) rect(x, 52, 5, 157, "#dbd6ca");
      for (let y of [51, 98, 204]) rect(75, y, 109, 5, "#ece8df");
      rect(50, 224, 159, 9, "#a19686");
      rect(48, 215, 158, 9, "#fffdf3");
      rect(52, 25, 156, 9, "#a29684");
      rect(47, 20, 164, 9, "#fffef9");
      p.restore();
    }
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  atlases.set(night, t);
  return t;
}
// Accumulate position, UV and color in one typed buffer. Growing JS number
// arrays and copying three times per material was costly at origin shifts.
function geometry(group, mat, quads = false) {
  let data = new Float32Array(8192),
    offset = 0;
  function point(x, y, z, u, v, c) {
    if (offset === data.length) {
      const larger = new Float32Array(data.length * 2);
      larger.set(data);
      data = larger;
    }
    data[offset++] = x;
    data[offset++] = y;
    data[offset++] = z;
    data[offset++] = u;
    data[offset++] = v;
    data[offset++] = c.r;
    data[offset++] = c.g;
    data[offset++] = c.b;
  }
  function finish() {
    if (!offset) {
      mat.dispose();
      return;
    }
    const g = new T.BufferGeometry();
    const buffer = new T.InterleavedBuffer(data.slice(0, offset), 8);
    g.setAttribute("position", new T.InterleavedBufferAttribute(buffer, 3, 0));
    g.setAttribute("uv", new T.InterleavedBufferAttribute(buffer, 2, 3));
    g.setAttribute("color", new T.InterleavedBufferAttribute(buffer, 3, 5));
    if (quads) {
      const vertices = offset / 8;
      const idx =
        vertices < 65536
          ? new Uint16Array(vertices * 1.5)
          : new Uint32Array(vertices * 1.5);
      for (let i = 0, k = 0; i < vertices; i += 4) {
        idx[k++] = i;
        idx[k++] = i + 1;
        idx[k++] = i + 2;
        idx[k++] = i;
        idx[k++] = i + 2;
        idx[k++] = i + 3;
      }
      g.setIndex(new T.BufferAttribute(idx, 1));
    }
    // Facade panels are planar with unshared vertices. Their two triangles
    // have the same normal. One cross per face avoids four attribute reads
    // and a second pass through the complete street's index buffer.
    const count = offset / 8,
      stride = quads ? 4 : 3;
    const normals = new Float32Array(count * 3);
    for (let i = 0; i < count; i += stride) {
      const j = i * 8;
      const ax = data[j + 8] - data[j],
        ay = data[j + 9] - data[j + 1],
        az = data[j + 10] - data[j + 2];
      const bx = data[j + 16] - data[j],
        by = data[j + 17] - data[j + 1],
        bz = data[j + 18] - data[j + 2];
      const nx = ay * bz - az * by,
        ny = az * bx - ax * bz,
        nz = ax * by - ay * bx;
      const inverse = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
      for (let k = i * 3; k < (i + stride) * 3; k += 3) {
        normals[k] = nx * inverse;
        normals[k + 1] = ny * inverse;
        normals[k + 2] = nz * inverse;
      }
    }
    g.setAttribute("normal", new T.BufferAttribute(normals, 3));
    const mesh = new T.Mesh(g, mat);
    mesh.castShadow = !mat.transparent;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return { point, finish };
}
// Cache only a bounded working set of facade cells. All geometry is in
// cell coordinates, including window recesses. Instanced fittings are
// replayed at their absolute city positions when the world origin moves.
let cellFrame = 0;
const frontCells = new Map<string, any>();
function retire(cell) {
  for (const mesh of cell.meshes) {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
}
function districtBays(group, cx, cz, night, high, add, city) {
  cellFrame++;
  const touched = new Set<string>();
  const size = 60;
  const fresh = [];
  function select(X, Z) {
    const x = Math.round(X / size) * size,
      z = Math.round(Z / size) * size;
    const dist = Math.hypot(x - cx, z - cz);
    if (dist > (high ? 192 : 141)) return;
    const tier = dist < 100 ? 0 : 1;
    const key = [city, night, x, z, tier].join("/");
    touched.add(key);
    let cell = frontCells.get(key);
    if (!cell) {
      const section = new T.Group();
      cell = {
        x,
        z,
        pieces: [],
        section,
        detail: bays(
          section,
          (owner, mat) => geometry(owner, mat, true),
          night,
        ),
      };
      fresh.push(cell);
      frontCells.set(key, cell);
      cell.city = city;
      cell.night = night;
    }
    cell.seen = cellFrame;
    return cell;
  }
  function finish() {
    for (const cell of fresh) {
      cell.detail.finish();
      cell.shops = cell.section.userData.shops;
      cell.meshes = cell.section.children.slice();
      cell.bytes = 0;
      for (const mesh of cell.meshes) {
        mesh.userData.reusable = true;
        const g = mesh.geometry;
        cell.bytes +=
          g.attributes.position.array.byteLength +
          g.attributes.normal.array.byteLength +
          g.index.array.byteLength;
      }
      delete cell.detail;
      delete cell.section;
    }
    // A quick U-turn reuses finished buffers. Drop inactive cells first,
    // keeping the extra typed-array storage below 28 MiB.
    let available = 28 * 1024 * 1024;
    for (const [key, cell] of [...frontCells].sort(
      (a, b) => b[1].seen - a[1].seen,
    )) {
      if (!touched.has(key)) {
        if (
          cell.city === city &&
          cell.night === night &&
          cell.bytes <= available &&
          cellFrame - cell.seen <= 11
        ) {
          available -= cell.bytes;
          continue;
        }
        frontCells.delete(key);
        retire(cell);
        continue;
      }
      for (const mesh of cell.meshes) {
        mesh.position.set(cell.x - cx, 0, cell.z - cz);
        group.add(mesh);
      }
      for (const [x, y, z, color] of cell.shops)
        group.userData.sources.push({
          point: new T.Vector3(x + cell.x - cx, y, z + cell.z - cz),
          color,
          shop: true,
        });
      for (const args of cell.pieces) add(...args);
    }
  }
  return { select, finish };
}

export function town(net, group, cx, cz, add, tree, night, wet, high) {
  const { data, height, valid } = net;
  group.userData.shells = [];
  group.userData.sources = [];
  net.mini ??= raster(data, 0, 0, 3400, 4096, true);
  terrain(net, group, cx, cz, wet, high, night);
  const stone = geometry(
    group,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.72,
    }),
  );
  const steel = geometry(
    group,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      metalness: 0.65,
      roughness: 0.31,
    }),
  );
  const river =
    data.lon === 14.4142 ? quay(group, geometry, cx, cz, night) : null;
  const civic = civicSquare(group, net, cx, cz, night, geometry, add, tree);
  const frontage = districtBays(group, cx, cz, night, high, add, data.lon);
  const wall = geometry(
    group,
    new T.MeshStandardMaterial({
      map: facade(night),
      userData: { atlas: true },
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.8,
    }),
  );
  const roof = geometry(
    group,
    new T.MeshStandardMaterial({
      map: load("roof", "diff"),
      normalMap: load("roof", "normal"),
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.71,
    }),
  );
  const distance = (x, z) => Math.hypot(x - cx, z - cz);
  for (let id = 0; id < data.b.length; id++) {
    let [raw, ...rings] = data.b[id],
      r = rings[0],
      x = r[0][0],
      z = r[0][1];
    if (distance(x, z) > 550 && !r.some(([u, v]) => distance(u, v) < 550))
      continue;
    if (
      data.lon === 14.4142 &&
      r.length === 4 &&
      Math.hypot(x + 34, z + 192) < 9 &&
      raw >= 30
    ) {
      if (raw === 32) tower(group, add, height, cx, cz);
      continue;
    }
    let gallery =
      data.lon === 14.4142 && Math.hypot(x + 32, z + 198) < 2 && raw === 8;
    let stage =
      data.lon === 15.779 && Math.hypot(x + 102, z - 29) < 2 && raw === 22;
    if (stage) theatre(add, height);
    let h = civic?.parcels.get(id) || raw || 10 + (id % 4) * 3,
      base = r.reduce((acc, [x, z]) => acc + height(x, z), 0) / r.length,
      top = base + h,
      floors = Math.max(1, Math.round(h / 3.55)),
      level = h / floors;
    let color = new T.Color(
      [
        0xead6b8, 0xe8c5a5, 0xffefcf, 0xd1d4c7, 0xf6daab, 0xcac1b2, 0xe6b29a,
        0xd9d3c9,
      ][id % 8],
    );
    let tile = new T.Color(
      [0xbb846b, 0xce8360, 0xe6ae80, 0x646e79, 0xc97954][id % 5],
    );
    if (river?.palette.has(id)) {
      color.setHex(river.palette.get(id));
      tile.setHex(id === 5960 ? 0x475953 : 0xbc5a31);
    }
    if (stage) tile.setHex(0x617772);
    if (gallery) tile.setHex(0xbab7ae);
    if (civic?.parcels.has(id)) {
      tile.setHex(0x687569);
      color.setHex(0xe4c591);
    }
    let tris = data.roofs[id];
    for (let j = 0; j < tris.length; j += 3) {
      let u = tris[j],
        v = tris[j + 1];
      roof.point(
        u - cx,
        top +
          tris[j + 2] *
            (civic?.parcels.has(id)
              ? id === 4922
                ? 0.49
                : 0.05
              : gallery
                ? 0.02
                : h < 5
                  ? 0.19
                  : 0.84),
        v - cz,
        u / 6,
        v / 6,
        tile,
      );
    }
    for (let ring of rings) {
      let area = ring.reduce(
        (s, [u, v], j) =>
          s +
          u * ring[(j + 1) % ring.length][1] -
          v * ring[(j + 1) % ring.length][0],
        0,
      );
      let side = (area > 0 ? -1 : 1) * (ring === r ? 1 : -1);
      for (let j = 0; j < ring.length; j++) {
        let [x, z] = ring[j],
          [u, v] = ring[(j + 1) % ring.length],
          len = Math.hypot(u - x, v - z);
        if (len < 0.1) continue;
        if (ring === r && distance(x, z) < 238)
          group.userData.shells.push([
            x - cx,
            z - cz,
            u - cx,
            v - cz,
            base,
            top,
            color,
          ]);
        let n = Math.max(1, Math.round(len / (2.85 + 0.22 * (id % 5)))),
          bottom = Math.min(height(x, z), height(u, v), base) - 2;
        if (gallery) {
          let rot = Math.atan2(z - v, u - x);
          add(
            (x + u) / 2,
            base + 3,
            (z + v) / 2,
            len,
            10,
            0.22,
            0xe5ddd0,
            "box",
            rot,
          );
          for (let y of [2.4, 5.97]) {
            add(
              (x + u) / 2,
              base + y,
              (z + v) / 2,
              len * 0.965,
              2.29,
              0.29,
              0x80939e,
              "glazing",
              rot,
            );
            // Horizontal transoms and pale pier caps on the Mánes ribbon windows.
            for (const h of [-1.17, 0.61, 1.17])
              add(
                (x + u) / 2,
                base + y + h,
                (z + v) / 2,
                len,
                h === 0.61 ? 0.064 : 0.14,
                0.46,
                h === 0.61 ? 0x393e3e : 0xd9d3c7,
                "box",
                rot,
              );
            for (let k = 1; k < n * 2; k++)
              add(
                x + ((u - x) * k) / (n * 2),
                base + y,
                z + ((v - z) * k) / (n * 2),
                0.091,
                2.4,
                0.406,
                0xc3bcb0,
                "box",
                rot,
              );
          }
          continue;
        }
        let a = (u - x) / len,
          b = (v - z) / len,
          rot = Math.atan2(-b, a);
        function piece(t, y, d, w, h, l, c, k = "box") {
          add(
            x + t * a - b * d * side,
            y,
            z + t * b + a * d * side,
            w,
            h,
            l,
            c,
            k,
            rot,
          );
        }
        if (
          ring === r &&
          river?.frontage({ id, j, x, z, a, b, side, len, base, top, piece })
        )
          continue;
        if (civic?.front({ id, j, x, z, a, b, side, len, base, top, piece }))
          continue;
        if (len >= 2.8 && h > 3 && level > 2.65 && ring === r) {
          const cell = frontage.select((x + u) / 2, (z + v) / 2);
          if (cell) {
            if (cell.detail) {
              // A fixed distance band per cell guarantees identical
              // geometry when a cached cell is revisited.
              const range =
                Math.hypot(cell.x - cx, cell.z - cz) < 100
                  ? Math.min(
                      87,
                      Math.hypot((x + u) / 2 - cell.x, (z + v) / 2 - cell.z) *
                        1.6,
                    )
                  : 110;
              cell.detail.build({
                allowRetail: data.lon !== 15.779 || ![4926, 5083].includes(id),
                x: x - cell.x,
                z: z - cell.z,
                a,
                b,
                side,
                len,
                base,
                top,
                bottom,
                n,
                level,
                floors,
                color,
                id,
                range,
                piece: (t, y, d, w, h, l, c, k = "box") =>
                  cell.pieces.push([
                    x + t * a - b * d * side,
                    y,
                    z + t * b + a * d * side,
                    w,
                    h,
                    l,
                    c,
                    k,
                    rot,
                  ]),
              });
            }
            continue;
          }
        }
        for (let [s, t] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [0, 1],
          [1, 0],
          [1, 1],
        ]) {
          wall.point(
            x - cx + (u - x) * s,
            t ? top : bottom,
            z - cz + (v - z) * s,
            (s * n + (id % 4)) / 4,
            (t ? floors : (bottom - base) / level) / 4,
            color,
          );
        }
        if (
          len < 2.8 ||
          distance((x + u) / 2, (z + v) / 2) > (high ? 190 : 116)
        )
          continue;
        piece(len / 2, base + 0.24, 0.08, len, 0.56, 0.18, 0x897965);
        if (id % 3 === 0)
          piece(len / 2, base + level + 0.02, 0.14, len, 0.28, 0.32, 0xcab9a4);
        piece(len / 2, top - 0.12, 0.13, len, 0.24, 0.31, 0xb7aa96);
        piece(len / 2, top - 0.38, 0.08, len, 0.09, 0.19, 0xf1dfbf);
        piece(0.15, top - h / 2, 0.12, 0.105, h, 0.12, 0x69625a);
        if (len > 6 && id % 2)
          piece(len * 0.43, top + 2.2, -1.7, 0.73, 3.8, 0.66, 0x9d6450);
        if (distance(x, z) > 85) continue;
        for (let k = 0; k < n; k++) {
          let t = ((k + 0.5) * len) / n,
            ww = (len / n) * 0.53;
          for (let f = 0; f < floors; f++) {
            let y = base + (f + 0.5) * level;
            if (f === 0 && k !== 1 && n >= 3 && id % 4 !== 0) {
              let q = len / n;
              piece(
                t,
                y - 0.05,
                0.055,
                q * 0.85,
                level * 0.74,
                0.15,
                night && k % 2 ? "#ffc980" : "#34424e",
                night && k % 2 ? "lit" : "glazing",
              );
              piece(t, y - 0.05, 0.14, 0.075, level * 0.76, 0.07, 0x303438);
              piece(
                t,
                y + 0.39 * level,
                0.34,
                q,
                0.22,
                0.78,
                [0x342e2b, 0x306155, 0x833e37, 0x2d464c][id % 4],
              );
              piece(t, y + 0.33 * level, 0.71, q, 0.23, 0.055, 0xe6d7bf);
              continue;
            }
            if (f === 0 && k === 1) {
              piece(t, base + 1.33, 0.06, 1.58, 2.7, 0.14, 0x49332b);
              piece(t, base + 1.72, 0.14, 1.16, 1.4, 0.05, 0x334451, "glazing");
              piece(t, base + 0.09, 0.26, 1.95, 0.18, 0.58, 0xb5ab9b);
              continue;
            }
            if (distance(x, z) < 52 && f < 5) {
              for (let side of [-1, 1])
                piece(
                  t + side * ww * 0.5,
                  y,
                  0.078,
                  0.093,
                  0.7 * level,
                  0.155,
                  0xf2e5d3,
                );
              piece(
                t,
                y,
                0.052,
                ww * 0.79,
                level * 0.56,
                0.07,
                night && (id + f + k) % 4 === 0 ? 0xfad099 : 0x394550,
                night && (id + f + k) % 4 === 0 ? "lit" : "glazing",
              );
              piece(t, y, 0.105, 0.055, 0.59 * level, 0.055, 0xafa493);
              piece(
                t,
                y + 0.105 * level,
                0.105,
                ww * 0.85,
                0.058,
                0.066,
                0xafa493,
              );
            }
            piece(t, y - level * 0.36, 0.12, ww + 0.32, 0.105, 0.36, 0xe1d7c6);
            piece(t, y + level * 0.38, 0.1, ww + 0.28, 0.116, 0.28, 0xfff0d7);
            if (f == 1 && k % 3 == 1 && id % 3 != 0) {
              piece(t, y - 1.28, 0.6, 2.54, 0.18, 1.27, 0xd1c4ae);
              for (let s = -6; s <= 6; s++)
                piece(t + s * 0.19, y - 0.78, 1.17, 0.029, 1, 0.04, 0x302a2a);
              piece(t, y - 0.3, 1.17, 2.5, 0.06, 0.07, 0x35312d);
              for (let s of [-1, 1])
                piece(t + s * 1.17, y - 0.3, 0.59, 0.055, 0.06, 1.2, 0x35312d);
            }
          }
        }
      }
    }
  }
  frontage.finish();
  civic?.finish();
  river?.finish();
  wall.finish();
  roof.finish();
  for (let [, r] of data.g) {
    for (let j = 0; j < r.length; j += 3) {
      let [x, z] = r[j];
      if (civic && x > -78 && x < 19 && z < 31 && z > -31) continue;
      if (distance(x, z) > 330 || valid(x, z)) continue;
      tree(x, z, height(x, z), 0.78 + Math.abs(Math.sin(x)) * 0.56);
    }
  }
  for (let [x, z] of data.poi)
    if (distance(x, z) < 240 && !valid(x, z)) {
      let y = height(x, z);
      add(x, y + 1.46, z, 0.075, 2.92, 0.075, 0x57595a);
      add(x, y + 2.65, z, 0.57, 0.62, 0.12, 0x2053a4);
      add(x, y + 2.65, z, 0.4, 0.42, 0.13, 0xe7edea);
    }
  function strip(target, x, z, a, b, len, offset, width, y, col) {
    let c = new T.Color(col);
    for (let [t, s] of [
      [0, -1],
      [1, -1],
      [0, 1],
      [0, 1],
      [1, -1],
      [1, 1],
    ]) {
      let u = x + a * t * len - b * (offset + (width * s) / 2),
        v = z + b * t * len + a * (offset + (width * s) / 2);
      target.point(u - cx, height(u, v) + y, v - cz, t, s, c);
    }
  }
  if (data.lon === 14.4142) {
    for (let [, ring, ...holes] of data.w)
      for (let r of [ring, ...holes])
        for (let i = 0; i < r.length; i++) {
          let [x, z] = r[i],
            [u, v] = r[(i + 1) % r.length];
          let len = Math.hypot(u - x, v - z);
          if (distance(x, z) > 240 || len < 0.2) continue;
          let rot = Math.atan2(z - v, u - x),
            n = Math.ceil(len / 2.5);
          for (let j = 0; j < n; j++) {
            let t = (j + 0.5) / n,
              X = x + (u - x) * t,
              Z = z + (v - z) * t;
            if (valid(X, Z)) continue;
            let y = height(X, Z);
            add(
              X,
              y + 0.13,
              Z,
              len / n + 0.02,
              0.32,
              0.49,
              0x999188,
              "box",
              rot,
            );
            add(X, y + 0.76, Z, 0.089, 1.02, 0.089, 0x303636, "box", rot);
            for (let h of [0.72, 1.23])
              add(
                X,
                y + h,
                Z,
                len / n + 0.02,
                0.054,
                0.054,
                0x263336,
                "box",
                rot,
              );
          }
        }
  }
  // The waterfront planting strip is inferred from photo 07. Follow the
  // west rail, skipping crossings and existing structures.
  if (data.lon === 14.4142) {
    for (const line of data.tram) {
      for (let i = 1; i < line.length; i++) {
        const [x, z] = line[i - 1],
          [u, v] = line[i];
        if (v <= z || Math.abs(x) > 35 || Math.abs(z) > 345 || Math.abs(u) > 36)
          continue;
        const len = Math.hypot(u - x, v - z);
        for (let t = 8; t < len - 4; t += 14.6) {
          const X = x + ((u - x) * t) / len - 7.9,
            Z = z + ((v - z) * t) / len;
          if (distance(X, Z) > 375 || valid(X, Z) || !net.clearance(X, Z, 2.1))
            continue;
          const y = height(X, Z);
          tree(X, Z, y, 1.21);
          add(
            X,
            y + 0.021,
            Z,
            1.65,
            0.04,
            1.65,
            0x493a2b,
            "box",
            Math.atan2(u - x, v - z),
          );
        }
      }
    }
  }
  for (let line of data.tram)
    for (let i = 1; i < line.length; i++) {
      let [x, z] = line[i - 1],
        [u, v] = line[i];
      if (distance(x, z) > 320) continue;
      let len = Math.hypot(u - x, v - z),
        a = (u - x) / len,
        b = (v - z) / len;
      if (!len) continue;
      let steps = Math.ceil(len / 3);
      for (let k = 0; k < steps; k++)
        for (let side of [-1, 1]) {
          let t = (k * len) / steps;
          strip(
            stone,
            x + a * t,
            z + b * t,
            a,
            b,
            len / steps,
            0.717 * side,
            0.152,
            0.025,
            0x353639,
          );
          strip(
            steel,
            x + a * t,
            z + b * t,
            a,
            b,
            len / steps,
            0.717 * side,
            0.074,
            0.037,
            0xbfbdb7,
          );
        }
      let rot = Math.atan2(-b, a);
      add(
        (x + u) / 2,
        (height(x, z) + height(u, v)) / 2 + 5.9,
        (z + v) / 2,
        len,
        0.022,
        0.022,
        0x302a22,
        "box",
        rot,
        Math.atan2(height(u, v) - height(x, z), len),
      );
    }
  for (let e of net.edges) {
    let { x, z, a, b, w, len } = e;
    if (distance(x, z) > 380) continue;
    if (distance(x, z) < 175)
      for (let side of [-1, 1]) {
        let count = Math.ceil(len / 2);
        for (let i = 0; i < count; i++) {
          let step = len / count,
            t = (i + 0.5) * step,
            off = side * (w * 0.5 + 0.32),
            u = x + t * a - off * b,
            v = z + t * b + off * a;
          if (valid(u, v)) continue;
          let tilt = Math.atan2(
            height(u + a * step * 0.5, v + b * step * 0.5) -
              height(u - a * step * 0.5, v - b * step * 0.5),
            step,
          );
          add(
            u,
            height(u, v) + 0.052,
            v,
            step - 0.012,
            0.116,
            0.238,
            i % 5 ? 0x9c978d : 0x89857e,
            "box",
            Math.atan2(-b, a),
            tilt,
          );
          strip(
            stone,
            x + i * step * a,
            z + i * step * b,
            a,
            b,
            step,
            off - side * 0.27,
            0.26,
            0.014,
            0x585756,
          );
          if (i % 12 === 5 && distance(u, v) < 96) {
            const drain = (t, d, width, len, y, col) =>
              strip(
                steel,
                x + t * a,
                z + t * b,
                a,
                b,
                len,
                off - side * d,
                width,
                y,
                col,
              );
            drain(t - 0.31, 0.51, 0.388, 0.62, 0.027, 0x35312e);
            for (let j = 0; j < 10; j++)
              drain(t - 0.28 + j * 0.057, 0.51, 0.35, 0.022, 0.035, 0x797267);
          }
          if (w > 5)
            strip(
              stone,
              x + i * step * a,
              z + i * step * b,
              a,
              b,
              step,
              off - side * 0.56,
              0.093,
              0.022,
              i % 4 === 0 ? 0xaaa79c : 0xbebbaa,
            );
        }
      }
    if (len < 9) continue;
    const rot = Math.atan2(-b, a);
    for (let t = 5; t < len - 3; t += 6) {
      let u = x + a * t,
        v = z + b * t;
      if (
        !e.one &&
        w > 6 &&
        !(civic && Math.abs(u + 4) < 3.8 && Math.abs(v - 14) < 6)
      )
        add(
          u,
          height(u, v) + 0.021,
          v,
          2.8,
          0.013,
          0.105,
          0xe6e1d6,
          "box",
          rot,
        );
    }
    for (const [u, v, t] of lamps(e, valid)) {
      const y = height(u, v);
      if (night)
        group.userData.sources.push({
          point: new T.Vector3(u + b * 1.18 - cx, y + 6.04, v - a * 1.18 - cz),
          color: t > 12 ? 0xffcf94 : 0xffe0b0,
          shop: false,
        });
      add(u, y + 3.16, v, 0.102, 6.32, 0.102, 0x43484d);
      add(
        u + b * 0.59,
        y + 6.32,
        v - a * 0.59,
        0.09,
        0.095,
        1.35,
        0x45484b,
        "box",
        rot,
      );
      add(
        u + b * 1.18,
        y + 6.23,
        v - a * 1.18,
        0.34,
        0.14,
        0.76,
        0xffe6c6,
        "lit",
        rot,
      );
      if (t > 12 && Math.sin(x + t) > 0.21)
        tree(u + 0.7 * a, v + 0.7 * b, y, 1.07);
    }
  }
  stone.finish();
  steel.finish();
  return {
    mini: net.mini,
    tick: traffic(net, group, cx, cz, tram(net, group, cx, cz)),
  };
}
