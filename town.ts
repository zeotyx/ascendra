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
import { load, tileOrigin } from "./district";

function footprint(ctx, rings) {
  ctx.beginPath();
  for (let ring of rings) {
    ctx.moveTo(...ring[0]);
    for (let p of ring) ctx.lineTo(...p);
    ctx.closePath();
  }
  ctx.fill("evenodd");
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
    for (let [, ...rings] of items) footprint(ctx, rings);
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
      ctx.lineWidth = w + (edge ? (mini ? 1.5 : 3) : 0);
      ctx.beginPath();
      ctx.moveTo(line[0][0], line[0][1]);
      for (let [x, z] of line) ctx.lineTo(x, z);
      ctx.stroke();
    }
  }
  return c;
}
function terrain(net, group, cx, cz, wet, high) {
  const size = 1200;
  const mask = new T.CanvasTexture(
    raster(net.data, cx, cz, size, high ? 8192 : 4096),
  );
  mask.anisotropy = 8;
  const m = new T.MeshStandardNodeMaterial();
  const coord = positionWorld.add(tileOrigin).xz,
    weights = texture(mask, uv()),
    a = weights.r,
    b = weights.g,
    w = weights.b;
  function sample(key) {
    return mix(
      texture(load("pave", key), coord.mul(0.34)),
      texture(load("road", key), coord.mul(0.13)),
      a,
    );
  }
  const wave = sin(coord.x.mul(3).add(coord.y.mul(7)).add(time)).mul(0.035);
  const diffuse = sample("diff").rgb.mul(mix(1.38, wet ? 0.45 : 0.76, a));
  m.colorNode = mix(
    mix(diffuse, diffuse.mul(vec3(0.24, 0.43, 0.105)), b),
    vec3(0.029, 0.095, 0.113).add(wave),
    w,
  );
  const arm = sample("arm");
  m.roughnessNode = mix(arm.g.mul(wet ? 0.42 : 1), 0.16, w);
  m.metalnessNode = w.mul(0.46);
  m.normalNode = normalMap(sample("normal"), vec2(0.73, 0.73));
  m.aoNode = arm.r.pow(1.6);
  const g = new T.PlaneGeometry(size, size, 300, 300).rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, net.height(cx + pos.getX(i), cz + pos.getZ(i)));
  g.computeVertexNormals();
  let mesh = new T.Mesh(g, m);
  mesh.receiveShadow = true;
  group.add(mesh);
  return () => mask.dispose();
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
function geometry(group, mat) {
  const pos = [],
    uvs = [],
    cols = [];
  function point(x, y, z, u, v, c) {
    pos.push(x, y, z);
    uvs.push(u, v);
    cols.push(c.r, c.g, c.b);
  }
  function finish() {
    if (!pos.length) {
      mat.dispose();
      return;
    }
    let g = new T.BufferGeometry();
    for (let [attr, array, n] of [
      ["position", pos, 3],
      ["uv", uvs, 2],
      ["color", cols, 3],
    ] as any)
      g.setAttribute(attr, new T.Float32BufferAttribute(array, n));
    g.computeVertexNormals();
    let mesh = new T.Mesh(g, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return { point, finish };
}
export function town(net, group, cx, cz, add, tree, night, wet, high) {
  const { data, height, valid } = net;
  net.mini ??= raster(data, 0, 0, 3400, 4096, true);
  let release = terrain(net, group, cx, cz, wet, high);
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
  const frontage = bays(group, geometry, night);
  const wall = geometry(
    group,
    new T.MeshStandardMaterial({
      map: facade(night),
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
    let h = raw || 10 + (id % 4) * 3,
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
    if (stage) tile.setHex(0x617772);
    if (gallery) tile.setHex(0xbab7ae);
    let tris = data.roofs[id];
    for (let j = 0; j < tris.length; j += 3) {
      let u = tris[j],
        v = tris[j + 1];
      roof.point(
        u - cx,
        top + tris[j + 2] * (gallery ? 0.02 : h < 5 ? 0.19 : 0.84),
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
        let range = distance((x + u) / 2, (z + v) / 2);
        if (
          len >= 2.8 &&
          h > 3 &&
          level > 2.65 &&
          range < (high ? 176 : 131) &&
          ring === r
        ) {
          frontage.build({
            x: x - cx,
            z: z - cz,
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
            piece,
            range,
          });
          continue;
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
  wall.finish();
  roof.finish();
  for (let [, r] of data.g) {
    for (let j = 0; j < r.length; j += 3) {
      let [x, z] = r[j];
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
              0xd1cdbd,
            );
        }
      }
    if (len < 9) continue;
    const rot = Math.atan2(-b, a);
    for (let t = 5; t < len - 3; t += 6) {
      let u = x + a * t,
        v = z + b * t;
      if (!e.one && w > 6)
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
    for (let t = 9; t < len - 5; t += 29) {
      let u = x + a * t - b * (w / 2 + 0.63),
        v = z + b * t + a * (w / 2 + 0.63),
        y = height(u, v);
      if (valid(u, v)) continue;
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
  return { release, mini: net.mini, tick: traffic(net, group, cx, cz) };
}
