import * as T from "three/webgpu";
import { load } from "./district";

let letters: T.CanvasTexture;
function typography() {
  if (letters) return letters;
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const p = c.getContext("2d");
  p.fillStyle = "#151c20";
  p.fillRect(0, 0, 1024, 1024);
  const names = [
    "K A V Á R N A",
    "PEKAŘSTVÍ",
    "K N I H Y",
    "A T E L I É R",
    "FLORISTA",
    "C U K R Á R N A",
    "BISTRO",
    "GALERIE",
  ];
  p.textAlign = "center";
  p.textBaseline = "middle";
  for (let i = 0; i < 8; i++) {
    p.fillStyle = ["#223933", "#512824", "#1f2632", "#3e3732"][i % 4];
    p.fillRect(0, 128 * i, 1024, 128);
    p.font = i % 2 ? "600 83px Georgia" : "65px Georgia";
    p.fillStyle = "#fff1d2";
    p.fillText(names[i], 512, i * 128 + 68);
    p.fillRect(15, i * 128 + 9, 994, 2);
    p.fillRect(15, i * 128 + 117, 994, 2);
  }
  letters = new T.CanvasTexture(c);
  letters.colorSpace = T.SRGBColorSpace;
  letters.anisotropy = 8;
  return letters;
}
// Real apertures in the outer shell. All coordinates below are in metres in
// the local bay. Reveal depths are negative and trim depths positive.
export function bays(group, geometry, night) {
  group.userData.shops = [];
  const plaster = geometry(
    group,
    new T.MeshStandardMaterial({
      map: load("plaster", "diff"),
      normalMap: load("plaster", "normal"),
      normalScale: new T.Vector2(0.69, 0.69),
      aoMap: load("plaster", "arm"),
      roughnessMap: load("plaster", "arm"),
      side: T.DoubleSide,
      vertexColors: true,
      roughness: 0.84,
    }),
  );
  const stucco = geometry(
    group,
    new T.MeshStandardMaterial({
      map: load("stucco", "diff"),
      normalMap: load("stucco", "normal"),
      aoMap: load("stucco", "arm"),
      roughnessMap: load("stucco", "arm"),
      normalScale: new T.Vector2(0.47, 0.47),
      side: T.DoubleSide,
      vertexColors: true,
      roughness: 0.94,
    }),
  );
  const trim = geometry(
    group,
    new T.MeshStandardMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      roughness: 0.63,
    }),
  );
  const panes = geometry(
    group,
    new T.MeshPhysicalMaterial({
      color: 0x728a92,
      side: T.DoubleSide,
      roughness: 0.108,
      metalness: 0.16,
      transparent: true,
      opacity: night ? 0.19 : 0.32,
      userData: { pane: true },
      depthWrite: false,
      envMapIntensity: 1.2,
    }),
  );
  const lighting = geometry(
    group,
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      toneMapped: false,
    }),
  );
  const signs = geometry(
    group,
    new T.MeshStandardMaterial({
      side: T.DoubleSide,
      map: typography(),
      emissiveMap: typography(),
      emissive: night ? 0xc2a47a : 0x161611,
    }),
  );
  const colors = new Map();
  const tint = (hex) => {
    if (typeof hex !== "number") return hex;
    if (!colors.has(hex)) colors.set(hex, new T.Color(hex));
    return colors.get(hex);
  };
  function build({
    allowRetail = true,
    x,
    z,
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
  }) {
    const wall = id % 3 === 0 ? plaster : stucco;
    const historic = id % 4 !== 2;
    const cornice = tint([0xe5d6be, 0xf4ead8, 0xcac1ab, 0xe2d6c6][id % 4]);
    const frame = tint(
      [0x4c3b2b, 0x443832, 0x273333, 0xe6dbbf, 0x364043][id % 5],
    );
    const pigment = color.clone().multiplyScalar(wall === stucco ? 1.38 : 1.22);
    const shopFrame = tint(
      [0x293f3c, 0x56372b, 0x434748, 0x342f2a, 0x20404b][id % 5],
    );
    const stoneBase = tint([0xc3b7a5, 0xdac6ac, 0x93928d, 0xcac5b9][id % 4]);
    const q = len / n;
    const palace = historic && len > 8,
      entry = Math.floor(n / 2);
    const shaded = new T.Color();
    function quad(target, col, A, B, C, D, sign = -1) {
      let rgb = tint(col);
      const corners = [A, B, C, D];
      for (let i = 0; i < 4; i++) {
        let [t, y, d] = corners[i];
        // Architectural vertex occlusion in linear light. Deep reveals,
        // undercuts, plinths and soffits get less skylight than the facade.
        const sky = 0.78 + 0.22 * Math.min(1, Math.max(0, (y - base) / 10));
        const depth = 1 - Math.min(0.62, Math.max(0, -d * 1.35));
        const footing = 1 - 0.62 * Math.max(0, 1 - Math.abs(y - base) / 0.61);
        const eaves = 1 - 0.28 * Math.max(0, 1 - Math.abs(top - y) / 0.55);
        shaded
          .copy(rgb)
          .multiplyScalar(
            target === lighting
              ? 1
              : sky *
                  depth *
                  footing *
                  eaves *
                  (target === wall
                    ? 0.93 +
                      0.07 *
                        Math.sin(t * 7 + id) *
                        Math.exp(-Math.abs(y - base) * 0.28)
                    : 1),
          );
        target.point(
          x + t * a - b * d * side,
          y,
          z + t * b + a * d * side,
          sign < 0
            ? t * 0.243
            : (i == 0 || i == 3) === side > 0
              ? 0.001
              : 0.999,
          sign < 0 ? y * 0.243 : 1 - (sign + (i >= 2 ? 0.012 : 0.988)) / 8,
          shaded,
        );
      }
    }
    function flat(target, col, left, right, low, hi, d = 0, sign = -1) {
      quad(
        target,
        col,
        [left, low, d],
        [right, low, d],
        [right, hi, d],
        [left, hi, d],
        sign,
      );
    }
    function mould(t1, t2, lo, hi, d, c) {
      flat(trim, c, t1, t2, lo, hi, d);
      quad(trim, c, [t1, lo, d], [t2, lo, d], [t2, lo, 0], [t1, lo, 0]);
      quad(trim, c, [t1, hi, d], [t2, hi, d], [t2, hi, 0], [t1, hi, 0]);
    }
    flat(wall, pigment, 0, len, bottom, base);
    if (historic) {
      // A low dressed-stone course and a darker splash line.
      for (let j = 0; j < n * 3; j++) {
        const w = q / 3;
        flat(
          trim,
          [0x948677, 0x9c9081, 0xa59a8a][(j + id) % 3],
          j * w + 0.007,
          (j + 1) * w - 0.007,
          base - 0.39,
          base + 0.12,
          0.022,
        );
      }
      flat(trim, 0x605850, 0, len, base - 0.06, base + 0.014, 0.025);
    }
    for (let f = 0; f < floors; f++) {
      const y = base + f * level,
        storefront = allowRetail && f === 0 && n >= 3 && id % 5 !== 0;
      const accent = historic && f === 1;
      if (f > 0) mould(0, len, y - 0.09, y + 0.034, 0.075, cornice);
      for (let k = 0; k < n; k++) {
        let t = q * (k + 0.5),
          entrance = k === entry && f === 0;
        let wide = storefront || entrance;
        let width = wide
          ? Math.min(q * 0.816, 2.95)
          : Math.min(1.65, q * (palace ? 0.493 : 0.55));
        let l = t - width / 2,
          r = t + width / 2;
        let low = y + (entrance ? 0.04 : storefront ? 0.25 : level * 0.19);
        let spring = y + level * (wide ? 0.73 : 0.79);
        let rise =
          historic && (f === 0 || accent)
            ? Math.min(0.51, width * 0.32, level * 0.109)
            : 0;
        let depth = wide ? 0.37 : 0.178,
          steps = rise ? 10 : 1;
        const seed = Math.abs(Math.sin(id * 41.7 + f * 13.2 + k * 71.9));
        const shade =
          night &&
          (storefront ||
            Math.sin(id * 9.8 + f * 135 + Math.floor(k / 2) * 63) > 0.35);
        let back = wide ? 1.27 + seed * 0.44 : 0.66 + seed * 0.48;
        if (night && storefront && !entrance)
          group.userData.shops.push([
            x + t * a - b * 0.61 * side,
            low + 1.63,
            z + t * b + a * 0.61 * side,
            seed > 0.66 ? 0xffdfa8 : 0xffae60,
          ]);
        // Dressed ground-floor blocks, fluted pilasters and layered belt courses.
        // Set the face forward and return both sides into each door opening.
        if (range < 82 && (storefront || palace) && f === 0) {
          const courses = Math.max(6, Math.round(level / 0.435));
          for (const [a, b] of [
            [t - q / 2, l],
            [r, t + q / 2],
          ]) {
            for (let j = 0; j < courses; j++) {
              const Y = y + (j * level) / courses;
              const tint = stoneBase
                .clone()
                .multiplyScalar(0.92 + 0.075 * Math.sin(j + id + seed));
              mould(a, b, Y + 0.009, Y + level / courses - 0.009, 0.073, tint);
            }
            mould(a, b, y + 0.06, y + 0.28, 0.125, stoneBase);
            mould(a, b, y + level - 0.245, y + level - 0.081, 0.16, cornice);
          }
          if (storefront) {
            for (const p of [l, r])
              mould(
                p - 0.082,
                p + 0.082,
                low - 0.088,
                spring,
                0.116,
                shopFrame,
              );
            mould(
              l - 0.08,
              r + 0.08,
              low - 0.118,
              low + 0.02,
              0.136,
              shopFrame,
            );
            if (!entrance)
              mould(l, r, low + 0.015, low + 0.124, 0.09, shopFrame);
          }
        }
        if (
          range < 89 &&
          palace &&
          f >= 1 &&
          (k === 0 || k === n - 1 || k % 3 === 1)
        ) {
          const axis = k === n - 1 ? t + q * 0.5 - 0.25 : t - q * 0.5 + 0.25;
          mould(
            axis - 0.154,
            axis + 0.154,
            y + 0.078,
            y + level - 0.14,
            0.13,
            cornice,
          );
          for (const shift of [-0.082, 0, 0.082])
            flat(
              trim,
              0xb7aa96,
              axis + shift - 0.017,
              axis + shift + 0.017,
              y + 0.35,
              y + level - 0.38,
              0.134,
            );
          for (const at of [y + 0.12, y + level - 0.22])
            mould(axis - 0.229, axis + 0.229, at, at + 0.132, 0.21, cornice);
        }
        flat(wall, pigment, t - q / 2, l, y, y + level);
        flat(wall, pigment, r, t + q / 2, y, y + level);
        flat(wall, pigment, l, r, y, low);
        // Segmented arch, soffit, glazing and raised perimeter coping.
        for (let j = 0; j < steps; j++) {
          let t0 = l + (width * j) / steps,
            t1 = t0 + width / steps;
          let y0 = spring + rise * Math.sin((j * Math.PI) / steps),
            y1 = spring + rise * Math.sin(((j + 1) * Math.PI) / steps);
          quad(
            wall,
            pigment,
            [t0, y0, 0],
            [t1, y1, 0],
            [t1, y + level, 0],
            [t0, y + level, 0],
          );
          quad(
            trim,
            0x998e7c,
            [t0, y0, 0.03],
            [t1, y1, 0.03],
            [t1, y1, -back],
            [t0, y0, -back],
          );
          quad(
            trim,
            cornice,
            [t0, y0, 0.063],
            [t1, y1, 0.063],
            [t1, y1 + 0.113, 0.063],
            [t0, y0 + 0.113, 0.063],
          );
          quad(
            panes,
            0xffffff,
            [t0, low, -depth],
            [t1, low, -depth],
            [t1, y1, -depth],
            [t0, y0, -depth],
          );
        }
        for (let edge of [l, r]) {
          quad(
            trim,
            0xae9e87,
            [edge, low, 0],
            [edge, low, -back],
            [edge, spring, -back],
            [edge, spring, 0],
          );
          flat(
            trim,
            cornice,
            edge - 0.065,
            edge + 0.065,
            low,
            spring + 0.11,
            0.051,
          );
        }
        quad(
          trim,
          0x847563,
          [l, low, 0.1],
          [r, low, 0.1],
          [r, low, -back],
          [l, low, -back],
        );
        flat(
          shade ? lighting : trim,
          shade
            ? [0xe9a866, 0xffdca1, 0xd18d59, 0xffe6c6, 0xb6b9b1][
                (id + k + f * 3) % 5
              ]
            : [0x192129, 0x383633, 0x242521, 0x15191e][(k + id + f) % 4],
          l,
          r,
          low,
          spring + rise,
          -back,
        );
        if (!wide) {
          // Curtain folds behind the frame and a partly lowered blind.
          for (let s of [-1, 1]) {
            let edge = s < 0 ? l : r;
            for (let j = 0; j < 3; j++) {
              let u = edge - s * j * width * 0.037;
              flat(
                trim,
                j % 2 ? 0x887d70 : 0xb8ab95,
                u - width * 0.021,
                u + width * 0.021,
                low,
                spring,
                -depth - 0.073 - j * 0.009,
              );
            }
          }
          let blind = ((id + k * 11 + f * 5) % 9) * 0.055;
          flat(
            trim,
            0x867869,
            l,
            r,
            spring - blind,
            spring + 0.045,
            -depth - 0.05,
          );
        } else if (entrance) {
          flat(trim, 0x44332a, l, r, low, spring - 0.38, -depth - 0.045);
          for (let s of [-1, 1])
            for (let row = 0; row < 3; row++) {
              let u = t + s * width * 0.227;
              flat(
                trim,
                row === 2 ? 0x343d3b : 0x644932,
                u - 0.17 * width,
                u + 0.17 * width,
                low + 0.125 + row * 0.58,
                low + 0.61 + row * 0.58,
                -depth - 0.021,
              );
            }
          piece(t, low + 0.93, -depth + 0.04, 0.063, 0.38, 0.096, 0xc3a571);
          piece(t, low - 0.054, 0.103, width + 0.25, 0.13, 0.61, 0xb0a897);
        } else {
          // Work behind the actual glazing. Step the stock forward from
          // the back wall and leave alternate bays open for pendant lights.
          const bakery = id % 8 === 1 && (k + id) % 3 !== 0;
          const rows = bakery ? 2 : 1 + ((id + k) % 3);
          const wood = [0x815238, 0x44332a, 0x5b4535][id % 3];
          const counter = low + 0.53;
          flat(trim, wood, l, r, low, counter, -0.69);
          mouldDisplay(counter, 0.071, 0xbaa98c);
          function mouldDisplay(h, thick, color) {
            flat(trim, color, l, r, h, h + thick, -0.64);
            quad(
              trim,
              color,
              [l, h + thick, -0.64],
              [r, h + thick, -0.64],
              [r, h + thick, -1.13],
              [l, h + thick, -1.13],
            );
          }
          for (let row = 0; row < rows; row++) {
            const h = counter + row * 0.395;
            if (h + 0.34 > spring) break;
            if (row) mouldDisplay(h, 0.038, wood);
            const count = bakery ? 5 : 6 + ((k + row) % 4);
            const size = width / count;
            for (let j = 0; j < count; j++) {
              const u = l + size * (j + 0.5);
              const variation = Math.sin(j * 41 + seed * 31 + row * 5);
              if (variation < -0.77) continue;
              const baseY = h + (row ? 0.038 : 0.071);
              if (bakery) {
                const radius = size * (0.32 + variation * 0.09);
                for (let b = 0; b < 6; b++) {
                  const rim = (i) => [
                    u - radius * Math.cos((i * Math.PI) / 6),
                    baseY + radius * 0.62 * Math.sin((i * Math.PI) / 6),
                    -0.79,
                  ];
                  quad(
                    trim,
                    b < 3 ? 0xc47830 : 0xe5a44c,
                    rim(b),
                    rim(b + 1),
                    [rim(b + 1)[0], baseY, -0.79],
                    [rim(b)[0], baseY, -0.79],
                  );
                }
              } else {
                flat(
                  trim,
                  [0xc39863, 0x596852, 0x814237, 0xb8a086, 0x4c5860][
                    (j + row + k) % 5
                  ],
                  u - size * 0.36,
                  u + size * 0.36,
                  baseY,
                  baseY + 0.19 + variation * 0.081,
                  -0.79,
                );
              }
            }
          }
          for (const u of [t - width * 0.24, t + width * 0.24]) {
            const h = spring - 0.55 - seed * 0.19;
            flat(trim, 0x292321, u - 0.009, u + 0.009, h, spring, -0.91);
            quad(
              trim,
              wood,
              [u - 0.164, h, -0.91],
              [u + 0.164, h, -0.91],
              [u + 0.056, h + 0.14, -0.91],
              [u - 0.056, h + 0.14, -0.91],
            );
            flat(
              lighting,
              night ? 0xffdda2 : 0xffe6c6,
              u - 0.124,
              u + 0.124,
              h - 0.034,
              h,
              -0.91,
            );
          }
          // Retractable canvas over selected display bays, clear of the doorway.
          if (historic && level > 3.16 && (id + k) % 3 !== 0) {
            const cloth = [0x304c42, 0x783732, 0x3c4656, 0x665342][id % 4];
            const h = Math.max(low + 2.01, spring - 0.21);
            for (let j = 0; j < 13; j++) {
              const a = l - 0.09 + ((width + 0.18) * j) / 13;
              const b = a + (width + 0.18) / 13;
              const c = j % 2 ? 0xe7d4af : cloth;
              quad(
                trim,
                c,
                [a, h, 0.92],
                [b, h, 0.92],
                [b, h + 0.44, 0.07],
                [a, h + 0.44, 0.07],
              );
              flat(trim, c, a, b, h - 0.133, h, 0.92);
            }
            for (const u of [l, r])
              piece(u, h - 0.03, 0.46, 0.031, 0.034, 0.91, 0x403b36);
          }
        }
        if (range < 74 && historic && !wide) {
          const sill = spring + rise + 0.12;
          mould(l - 0.17, r + 0.17, sill, sill + 0.088, 0.155, cornice);
          if (f === 1 || (id + f) % 3 === 1) {
            const ridge = Math.min(y + level - 0.12, sill + 0.336);
            if (ridge > sill + 0.145)
              for (const d of [-1, 1]) {
                const edge = t + d * (width / 2 + 0.24);
                quad(
                  trim,
                  cornice,
                  [edge, sill + 0.083, 0.173],
                  [t, ridge, 0.173],
                  [t, ridge + 0.084, 0.173],
                  [edge, sill + 0.162, 0.173],
                );
                quad(
                  trim,
                  0x938776,
                  [edge, sill + 0.083, 0.173],
                  [t, ridge, 0.173],
                  [t, ridge, 0],
                  [edge, sill + 0.083, 0],
                );
              }
          }
        }
        const rail = wide ? shopFrame : frame;
        for (let u of [l + 0.021, t, r - 0.021])
          flat(
            trim,
            rail,
            u - 0.032,
            u + 0.032,
            low,
            spring + (u === t ? rise : 0),
            -depth + 0.019,
          );
        flat(trim, rail, l, r, spring - 0.41, spring - 0.352, -depth + 0.024);
        flat(trim, rail, l, r, low, low + 0.066, -depth + 0.023);
        mould(l - 0.14, r + 0.14, low - 0.083, low + 0.007, 0.178, cornice);
        if (accent) {
          piece(t, spring + rise + 0.09, 0.08, 0.19, 0.24, 0.14, cornice);
          if (k % 3 === 0 && range < 51) {
            piece(t, low - 0.12, 0.45, width + 0.68, 0.191, 0.97, 0xc1b39e);
            for (let j = -6; j <= 6; j++)
              piece(
                t + (j * (width + 0.46)) / 12,
                low + 0.42,
                0.87,
                0.029,
                0.87,
                0.034,
                0x282926,
              );
            for (let y1 of [low + 0.11, low + 0.84])
              piece(t, y1, 0.87, width + 0.52, 0.05, 0.058, 0x302926);
            for (let s of [-1, 1])
              piece(
                t + (s * (width + 0.46)) / 2,
                low + 0.84,
                0.44,
                0.058,
                0.06,
                0.88,
                0x292a2b,
              );
          }
        }
      }
      if (storefront) {
        if (range < 65 && len > 6) {
          const at = q * 0.33,
            Y = y + level - 0.69;
          piece(at, Y + 0.397, 0.65, 0.056, 0.069, 1.3, 0x3f3933);
          piece(at, Y, 0.771, 0.113, 0.624, 1.13, 0x302b26);
          for (const d of [-1, 1]) {
            const u = at + d * 0.06;
            quad(
              signs,
              0xffffff,
              [u, Y - 0.27, 0.24],
              [u, Y - 0.27, 1.3],
              [u, Y + 0.27, 1.3],
              [u, Y + 0.27, 0.24],
              id % 8,
            );
          }
        }
        let center = n >= 5 ? 1.1 * q : len / 2;
        let w = Math.min(len - 0.4, 4.35);
        piece(
          center,
          y + level - 0.35,
          0.117,
          w + 0.11,
          0.509,
          0.261,
          0x332c25,
        );
        flat(
          signs,
          0xffffff,
          center - w / 2,
          center + w / 2,
          y + level - 0.59,
          y + level - 0.11,
          0.256,
          id % 8,
        );
      }
    }
    mould(0, len, top - 0.24, top, 0.26, cornice);
    mould(0, len, top - 0.37, top - 0.292, 0.162, cornice);
    piece(
      0.135,
      top - (top - base) / 2,
      0.122,
      0.11,
      top - base,
      0.11,
      0x5c5752,
    );
    if (palace)
      for (let y = base + 0.25; y < top - 0.46; y += 0.456)
        for (let t of [0.238, len - 0.238])
          piece(t, y, 0.067, 0.451, 0.426, 0.171, cornice);
  }
  return {
    build,
    finish() {
      for (let m of [plaster, stucco, trim, panes, signs, lighting]) m.finish();
    },
  };
}
