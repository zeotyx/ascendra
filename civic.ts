import * as T from "three/webgpu";
import { load } from "./district";

// OpenFreeMap extract 4, local ring and edge indices, checked against
// ČÚZK BU.2600060 and BU.2595280. Never use these indices on another city.
const parcels = new Map([
  [4922, 16.9],
  [3818, 12.6],
  [4310, 13.55],
  [4923, 15.4],
  [529, 13.55],
  [5060, 19.5],
]);
export function civicSquare(group, net, cx, cz, night, geometry, add, tree) {
  if (net.data.lon !== 15.779 || Math.hypot(cx, cz) > 480) return;
  const near = Math.hypot(cx, cz) < 183;
  if (near) garden(net, group, cx, cz, add, tree, night, geometry);
  const stone = geometry(
    group,
    new T.MeshStandardMaterial({
      map: load("plaster", "diff"),
      normalMap: load("plaster", "normal"),
      normalScale: new T.Vector2(0.29, 0.29),
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.79,
    }),
    true,
  );
  const brick = geometry(
    group,
    new T.MeshStandardMaterial({
      map: load("civic", "diff"),
      normalMap: load("civic", "normal"),
      normalScale: new T.Vector2(0.58, 0.58),
      aoMap: load("civic", "arm"),
      roughnessMap: load("civic", "arm"),
      roughness: 0.88,
      side: T.DoubleSide,
      vertexColors: true,
    }),
    true,
  );
  const glass = geometry(
    group,
    new T.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.115,
      metalness: 0.22,
      clearcoat: 0.6,
      side: T.DoubleSide,
      userData: { pane: true },
    }),
    true,
  );
  const light = geometry(
    group,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    true,
  );
  const trim = geometry(
    group,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.49,
      metalness: 0.18,
    }),
    true,
  );
  const patina = 0x75937d,
    chalk = 0xf5ebd6,
    ash = 0xc0ad95,
    bronze = 0x443832;
  const joints = 0x827665;
  function front({ id, j, x, z, a, b, side, len, base, top, piece }) {
    if (!parcels.has(id)) return false;
    const school = id === 4310 || id === 529 || id === 4923;
    const wing = id === 3818 || id === 5060,
      tower = id === 4922 && j === 31;
    const main = id === 4922 && j === 33,
      long = id === 4310 && j === 24;
    const high = id === 4923;
    const H = top - base,
      bays = main
        ? 21
        : tower
          ? 4
          : wing && j === 2
            ? 9
            : long
              ? 10
              : Math.max(1, Math.round(len / 3.37));
    const span = len / bays;
    const gold = new T.Color().setRGB(1.59, 1.2, 0.69);
    const plaster = new T.Color().setRGB(2.29, 2.21, 2.05);
    const cladding = new T.Color().setRGB(1.84, 1.69, 1.53);
    const shade = new T.Color();
    function panel(buf, col, corners) {
      for (const [u, y, d] of corners) {
        let lightness =
          buf === light
            ? 1
            : (0.83 + 0.17 * Math.min(1, Math.max(0, y / 2))) *
              (1 + Math.min(0, d) * 0.38);
        shade.set(col).multiplyScalar(lightness);
        buf.point(
          x + a * u - side * b * d - cx,
          base + y,
          z + b * u + side * a * d - cz,
          (u + 0.27 * d) * 0.5,
          (y + 0.19 * d) * 0.5,
          shade,
        );
      }
    }
    function flat(buf, col, l, r, y, t, d = 0) {
      if (r - l < 0.001 || t - y < 0.001) return;
      panel(buf, col, [
        [l, y, d],
        [r, y, d],
        [r, t, d],
        [l, t, d],
      ]);
    }
    function ribbon(y, h, d, col, l = 0, r = len) {
      flat(trim, col, l, r, y, y + h, d);
      panel(trim, col, [
        [l, y + h, d],
        [r, y + h, d],
        [r, y + h, -0.015],
        [l, y + h, -0.015],
      ]);
      panel(trim, joints, [
        [l, y, 0],
        [r, y, 0],
        [r, y, d],
        [l, y, d],
      ]);
      for (let u of [l, r])
        panel(trim, col, [
          [u, y, 0],
          [u, y, d],
          [u, y + h, d],
          [u, y + h, 0],
        ]);
    }
    const levels =
      id === 5060
        ? [0, 5.25, 10.43, 15.14, H]
        : school
          ? [0, 4.35, 8.48, H]
          : wing
            ? [0, 4.35, 8.48, H]
            : [0, 4.35, 8.48, 12.66, H];
    flat(stone, cladding, 0, len, -2, 0);
    if (len < 2.35) {
      flat(stone, plaster, 0, len, 0, H);
      return true;
    }
    for (let floor = 0; floor < levels.length - 1; floor++) {
      let y = levels[floor],
        t = levels[floor + 1];
      if (id === 5060 && len > 6) {
        ribbon(y, 0.19, 0.26, ash);
        ribbon(y + 0.19, 0.096, 0.34, chalk);
        for (let m = 0; m <= bays; m++)
          piece(
            m * span,
            base + y + (t - y) / 2,
            0.095,
            0.34,
            t - y,
            0.22,
            0xe2cca4,
          );
      }
      const yellow = !wing && !tower && floor > 0 && (school || floor < 3);
      const buf = yellow ? brick : stone,
        col = yellow ? gold : floor === 0 ? cladding : plaster;
      for (let k = 0; k < bays; k++) {
        const u = (k + 0.5) * span,
          door =
            floor === 0 &&
            ((long && k === 0) || (tower && k === 1) || (main && k === 16));
        const ww = door
          ? Math.min(span - 0.17, 2.81)
          : Math.min(span * 0.72, school ? 2.08 : 1.75);
        const l = u - ww / 2,
          r = u + ww / 2,
          bottom = door ? 0.18 : y + (floor === 0 ? 1.52 : 1.02),
          sill = door
            ? 3.34
            : Math.min(t - 0.61, bottom + (floor === 0 ? 1.93 : 2.41));
        const deep = door ? 0.89 : 0.24,
          seed = (id + 7 * k + 13 * floor + 3 * j) % 31;
        flat(buf, col, u - span / 2, l, y, t);
        flat(buf, col, r, u + span / 2, y, t);
        flat(buf, col, l, r, y, bottom);
        flat(buf, col, l, r, sill, t);
        for (const edge of [l, r])
          panel(buf, col, [
            [edge, bottom, 0],
            [edge, bottom, -deep],
            [edge, sill, -deep],
            [edge, sill, 0],
          ]);
        panel(trim, ash, [
          [l, sill, 0],
          [l, sill, -deep],
          [r, sill, -deep],
          [r, sill, 0],
        ]);
        panel(trim, ash, [
          [l, bottom, 0],
          [l, bottom, -deep],
          [r, bottom, -deep],
          [r, bottom, 0],
        ]);
        if (door) {
          flat(trim, 0x43281c, l, r, bottom, sill, -deep);
          for (let m = 0; m < 4; m++)
            for (let row = 0; row < 3; row++) {
              let c = l + ((m + 0.5) * ww) / 4;
              flat(
                glass,
                0x344047,
                c - ww * 0.087,
                c + ww * 0.087,
                0.66 + row * 0.74,
                1.21 + row * 0.74,
                -deep + 0.035,
              );
              if (near)
                piece(
                  c,
                  base + 1.24,
                  -deep + 0.08,
                  0.042,
                  0.56,
                  0.05,
                  0xb6975b,
                );
            }
          for (let step = 0; step < 3; step++)
            ribbon(0.06 * step, 0.06, 0.64 - step * 0.205, ash, l, r);
          ribbon(3.55, 0.29, 1.18, ash, l - 0.33, r + 0.33);
          ribbon(3.84, 0.054, 1.21, bronze, l - 0.36, r + 0.36);
          continue;
        }
        const lit = night && seed < 3;
        flat(
          lit ? light : glass,
          lit
            ? [0xdca971, 0x928467, 0xac9365][seed]
            : [0x48515a, 0x48555c, 0x625e51, 0x3a464e, 0x536069][seed % 5],
          l,
          r,
          bottom,
          sill,
          -deep,
        );
        if (near) {
          if (seed % 4 === 0 || lit)
            flat(
              trim,
              lit ? 0xae8f61 : 0x77756a,
              l,
              r,
              sill - 0.28 - (seed % 6) * 0.124,
              sill,
              -deep + 0.016,
            );
          const div = school ? 3 : 2;
          for (let m = 0; m <= div; m++)
            piece(
              l + (ww * m) / div,
              base + (bottom + sill) / 2,
              -deep + 0.054,
              m === 0 || m === div ? 0.1 : 0.074,
              sill - bottom,
              0.102,
              chalk,
            );
          for (const v of [bottom, bottom + (sill - bottom) * 0.58, sill])
            piece(u, base + v, -deep + 0.054, ww, 0.086, 0.102, chalk);
          if (school && floor > 0)
            piece(
              u,
              base + bottom + 0.52,
              -deep + 0.054,
              ww,
              0.038,
              0.09,
              chalk,
            );
          if (!school && floor > 0)
            piece(
              u,
              base + bottom + 0.54,
              -deep + 0.054,
              ww,
              0.036,
              0.088,
              chalk,
            );
          if (floor === 0) {
            flat(glass, 0x202828, l + 0.08, r - 0.08, 0.19, 0.92, 0.012);
            for (let m = 0; m <= 6; m++)
              piece(
                l + 0.08 + ((ww - 0.16) * m) / 6,
                base + 0.56,
                0.049,
                0.028,
                0.76,
                0.048,
                bronze,
              );
          }
          if (yellow) flat(brick, gold, l, r, sill, sill + 0.25, 0.04);
        }
        ribbon(
          bottom - 0.107,
          0.11,
          0.17,
          floor === 0 ? ash : chalk,
          l - 0.11,
          r + 0.11,
        );
        if (tower || (yellow && school))
          piece(
            u - span * 0.48,
            base + (y + t) / 2,
            0.048,
            tower ? 0.21 : 0.12,
            t - y,
            0.109,
            tower ? chalk : 0xc9a267,
          );
      }
    }
    ribbon(0.03, 0.16, 0.12, ash);
    ribbon(1.04, 0.082, 0.084, chalk);
    ribbon(4.09, 0.28, 0.32, ash);
    ribbon(4.37, 0.083, 0.36, chalk);
    if (!school && !wing) {
      ribbon(12.48, 0.21, 0.23, ash);
      ribbon(12.69, 0.13, 0.34, chalk);
    }
    ribbon(H - 0.58, 0.19, 0.19, ash);
    ribbon(H - 0.25, 0.25, 0.48, chalk);
    ribbon(H, 0.079, 0.52, patina);
    if (near)
      for (let k = 0; k < bays * 4; k++)
        piece(
          ((k + 0.5) * span) / 4,
          top - 0.36,
          0.293,
          0.23,
          0.275,
          0.34,
          0xe2d6be,
        );
    if (near && len > 8)
      for (const edge of [0.19, len - 0.19])
        piece(edge, base + H * 0.5, 0.16, 0.104, H, 0.111, patina);
    if (long) {
      // Monumental entrance lintel and a raised bronze crest on the school pier.
      const u = span * 0.5;
      for (let i = 0; i < 4; i++)
        piece(
          u,
          base + 4.41 + i * 0.09,
          0.36 - i * 0.031,
          span + 0.56 - 0.07 * i,
          0.091,
          0.88 - 0.08 * i,
          0xc3ac8a,
        );
      for (const sign of [-1, 1]) {
        const relief = [
          [0, 0],
          [0.17, 0.37],
          [0.54, 0.81],
          [0.22, 0.65],
          [0.28, 1.08],
          [0, 1.46],
        ];
        for (let i = 1; i < relief.length; i++) {
          const [x0, y0] = relief[i - 1],
            [x1, y1] = relief[i];
          panel(trim, 0x806444, [
            [u + sign * x0, 4.7 + y0, 0.25],
            [u + sign * x1, 4.7 + y1, 0.23],
            [u + sign * (x1 + 0.069), 4.77 + y1, 0.19],
            [u + sign * (x0 + 0.067), 4.77 + y0, 0.22],
          ]);
        }
      }
    }
    if (high || long || id === 529) {
      const end = long ? span * 2.75 : len;
      flat(brick, gold, 0, end, H, H + 1.62);
      ribbon(H + 1.59, 0.114, 0.19, patina, 0, end);
      for (const u of [0.14, end - 0.14])
        piece(u, top + 1, 0.04, 0.48, 2.09, 0.48, 0xceab68);
      for (let k = 1; k < 9; k++) {
        const u = (k * end) / 9;
        panel(trim, bronze, [
          [u - 0.21, H + 0.34, 0.04],
          [u + 0.21, H + 0.34, 0.04],
          [u + 0.035, H + 0.54, 0.04],
          [u - 0.035, H + 0.54, 0.04],
        ]);
      }
    }
    if (main || tower || (wing && j === 2)) {
      const rise = tower ? 1.28 : 3.05;
      panel(trim, patina, [
        [0, H, 0.04],
        [len, H, 0.04],
        [len, H + rise, -5.5],
        [0, H + rise, -5.5],
      ]);
      for (let u = 0.16; u < len; u += 0.68)
        panel(trim, 0x455b52, [
          [u, H + 0.025, 0.05],
          [u + 0.033, H + 0.025, 0.05],
          [u + 0.033, H + rise + 0.03, -5.5],
          [u, H + rise + 0.03, -5.5],
        ]);
      if (main)
        for (let u = 4; u < len - 2; u += 9.9) {
          piece(u, top + 1.23, -1.81, 1.57, 0.79, 0.78, patina);
          flat(glass, 0x253339, u - 0.58, u + 0.58, H + 0.992, H + 1.47, -1.39);
        }
    }
    return true;
  }
  function finish() {
    for (let m of [brick, stone, trim, glass, light]) m.finish();
  }
  return { parcels, front, finish };
}

// Vertex colors and split normals come from the same lathed Blender sections.
// Share each mesh across origin changes. Only instance matrices are per district.
const models = new Map<string, T.BufferGeometry>();
export async function prepareSquare() {
  const response = await fetch("/square.json");
  if (!response.ok) throw Error("Missing street fittings");
  const data = await response.json();
  for (const key of Object.keys(data)) {
    const raw = data[key],
      p = [],
      n = [],
      c = [],
      color = new T.Color();
    for (let i = 0; i < raw.length; i += 7) {
      p.push(raw[i], raw[i + 1], raw[i + 2]);
      n.push(raw[i + 3], raw[i + 4], raw[i + 5]);
      color.setHex(raw[i + 6]);
      c.push(color.r, color.g, color.b);
    }
    const g = new T.BufferGeometry();
    for (const [name, vals] of [
      ["position", p],
      ["normal", n],
      ["color", c],
    ] as const)
      g.setAttribute(name, new T.Float32BufferAttribute(vals, 3));
    models.set(key, g);
  }
}
const fittings = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.55,
  metalness: 0.18,
  side: T.DoubleSide,
});
function garden(net, group, cx, cz, add, tree, night, geometry) {
  const { height } = net;
  function instances(key, poses) {
    const geo = models.get(key);
    if (!geo) return;
    const obj = new T.InstancedMesh(geo, fittings, poses.length),
      matrix = new T.Matrix4();
    poses.forEach(([x, z, rot = 0], i) =>
      obj.setMatrixAt(
        i,
        matrix.makeRotationY(rot).setPosition(x - cx, height(x, z), z - cz),
      ),
    );
    obj.receiveShadow = obj.castShadow = true;
    obj.userData.sharedTraffic = true;
    group.add(obj);
  }
  const axis = 0.38,
    cos = Math.cos(axis),
    sin = Math.sin(axis);
  function from(u, v) {
    return [-33.25 + cos * u + sin * v, 5.2 - sin * u + cos * v];
  }
  instances("cascade", [from(0, 0)]);
  const [mx, mz] = from(18, 1.1),
    my = height(mx, mz);
  instances("memorial", [[mx, mz, axis + Math.PI / 2]]);
  for (let s of [-1, 1]) {
    const [x, z] = from(18.41, 1.1 + s * 0.49);
    add(x, my + 1.23, z, 0.22, 2.52, 0.88, 0x697f71, "box", axis);
    for (let k = 0; k < 8; k++)
      add(
        x - 0.11 * cos,
        my + 0.44 + 0.234 * k,
        z + 0.11 * sin,
        0.024,
        0.015,
        0.865,
        0x324839,
        "box",
        axis,
      );
  }
  const lamps = [],
    posts = [];
  for (const side of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      let [x, z] = from(j * 8.15 - 27.9, side * (8.9 + 0.3 * Math.sin(j)));
      if (!net.valid(x, z))
        tree(x, z, height(x, z), 0.73 + 0.16 * Math.cos(j + side));
    }
    for (let u of [-25, -6, 16]) {
      const [x, z] = from(u, side * 6.92);
      if (net.valid(x, z)) continue;
      lamps.push([x, z, axis + Math.PI / 2]);
      if (night)
        group.userData.sources.push({
          point: new T.Vector3(x - cx, height(x, z) + 3.6, z - cz),
          color: 0xffe6c6,
          shop: false,
        });
    }
    for (let u of [-21, -13, 9, 24]) {
      const [x, z] = from(u, side * 5.61),
        y = height(x, z);
      if (net.valid(x, z)) continue;
      for (let j = 0; j < 7; j++) {
        const off = side * (j < 4 ? j * 0.122 - 0.19 : 0.213 + (j - 4) * 0.036);
        add(
          x + sin * off,
          y + 0.46 + Math.max(0, j - 3) * 0.131,
          z + cos * off,
          1.93,
          0.064,
          0.109,
          0x916538,
          "box",
          axis,
        );
      }
      for (const k of [-0.68, 0.68]) {
        add(
          x + cos * k,
          y + 0.22,
          z - sin * k,
          0.056,
          0.46,
          0.39,
          0x303636,
          "box",
          axis,
        );
        add(
          x + cos * k + 0.22 * side * sin,
          y + 0.627,
          z - sin * k + 0.22 * side * cos,
          0.048,
          0.51,
          0.047,
          0x383937,
          "box",
          axis,
        );
      }
    }
  }
  // The southern crossing and lowered curb are normal to the surveyed road.
  for (const side of [-1, 1]) {
    for (let k = -2; k <= 2; k++) {
      const [x, z] = from(24 + k * 1.55, 18.28 + side * 4.05);
      if (!net.valid(x, z) && Math.abs(k) > 0) posts.push([x, z]);
    }
    const [x, z] = from(side < 0 ? 35.6 : 28, 18.28 + side * 4.41),
      y = height(x, z);
    add(x, y + 1.88, z, 0.09, 3.8, 0.09, 0x434945);
    add(x, y + 2.9, z, 0.32, 0.94, 0.33, 0x192323, "box", axis);
    for (let i = 0; i < 3; i++)
      add(
        x + 0.178 * cos,
        y + 3.19 - 0.279 * i,
        z - 0.178 * sin,
        0.04,
        0.162,
        0.151,
        i === 2 ? 0x4acc87 : 0x412d26,
        i === 2 ? "lit" : "box",
        axis,
      );
  }
  for (let k = -3; k <= 3; k++) {
    const [x, z] = from(24, 18.28 + 0.88 * k);
    add(x, height(x, z) + 0.024, z, 2.72, 0.016, 0.43, 0xcac6b9, "box", axis);
  }
  // Profiled, mitred edging follows the grass polygons instead of a rectangle.
  const border = geometry(
    group,
    new T.MeshStandardMaterial({
      map: load("plaster", "diff"),
      side: T.DoubleSide,
      roughness: 0.89,
      vertexColors: true,
    }),
    true,
  );
  for (const [, ring] of net.data.g) {
    if (!ring.every(([x, z]) => x > -78 && x < 15 && z > -25 && z < 32))
      continue;
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [endX, endZ] = ring[(i + 1) % ring.length],
        L = Math.hypot(endX - x, endZ - z);
      if (L < 0.2) continue;
      const a = (endX - x) / L,
        b = (endZ - z) / L,
        steps = Math.ceil(L / 0.96);
      for (let j = 0; j < steps; j++) {
        const t0 = (L * j) / steps,
          t1 = (L * (j + 1)) / steps - 0.008;
        for (const [w0, h0, w1, h1] of [
          [-0.058, -0.04, -0.058, 0.09],
          [-0.058, 0.09, 0.058, 0.09],
          [0.058, 0.09, 0.058, -0.04],
        ]) {
          const color = new T.Color(j % 4 === 0 ? 0xbcb4a8 : 0xdbd6c9);
          for (const [t, w, h] of [
            [t0, w0, h0],
            [t1, w0, h0],
            [t1, w1, h1],
            [t0, w1, h1],
          ]) {
            let X = x + t * a - w * b,
              Z = z + t * b + w * a;
            border.point(X - cx, height(X, Z) + h, Z - cz, t, w + h, color);
          }
        }
      }
    }
  }
  border.finish();
  instances("lamp", lamps);
  instances("bollard", posts);
}
