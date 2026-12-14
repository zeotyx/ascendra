import * as T from "three/webgpu";
import { load } from "./district";

// Southbound, starting at the theatre. These keys refer to the packaged
// Prague polygons, including separate roof sections over the theatre.
const fronts = new Map([
  [5960, [11, 12]],
  [6238, [3]],
  [6165, [0, 1]],
  [5961, [3, 4, 5]],
  [4589, [16, 17, 18]],
  [5248, [7]],
  [4590, [6, 7]],
  [4592, [3]],
]);
const palette = new Map([
  [5960, 0xba8961],
  [6238, 0xc79970],
  [6165, 0xc18a60],
  [5961, 0xf2d6a0],
  [4589, 0xe9b38a],
  [5248, 0xf1dfc2],
  [4590, 0xcdd1bf],
  [4592, 0xe6b079],
]);
export function quay(group, geometry, cx, cz, night) {
  if (Math.hypot(cx + 42, cz + 500) > 404) return;
  const face = geometry(
    group,
    new T.MeshStandardMaterial({
      map: load("stucco", "diff"),
      normalMap: load("stucco", "normal"),
      normalScale: new T.Vector2(0.29, 0.29),
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.83,
    }),
    true,
  );
  const detail = geometry(
    group,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.62,
    }),
    true,
  );
  const glass = geometry(
    group,
    new T.MeshPhysicalMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      userData: { pane: true },
      metalness: 0.2,
      roughness: 0.127,
    }),
    true,
  );
  const lamp = geometry(
    group,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    true,
  );
  const c = new T.Color();
  function frontage({ id, j, x, z, a, b, side, len, top, base, piece }) {
    if (!fronts.get(id)?.includes(j)) return false;
    const theatre = id === 5960 || id === 6238 || id === 6165;
    const near = Math.hypot(x - cx, z - cz) < 153,
      n = Math.max(2, Math.round(len / (theatre ? 4.38 : 3.58)));
    const S = len / n,
      H = top - base,
      levels = theatre ? 5 : Math.round(H / 4.15);
    const paint = palette.get(id),
      stone = theatre ? 0xd4a779 : 0xf7e8ce,
      baseStone = theatre ? 0x996c49 : 0xb8a489,
      iron = 0x343b3c;
    function quad(buf, col, ...pts) {
      for (const [u, y, d] of pts) {
        c.setHex(col).multiplyScalar(
          (buf === face ? 1.32 : 1) * (d < 0 ? 0.66 : 1),
        );
        buf.point(
          x + a * u - side * b * d - cx,
          base + y,
          z + b * u + side * a * d - cz,
          u * 0.24,
          y * 0.24,
          c,
        );
      }
    }
    function flat(buf, col, l, r, y, t, d = 0) {
      if (r > l && t > y)
        quad(buf, col, [l, y, d], [r, y, d], [r, t, d], [l, t, d]);
    }
    function band(l, r, y, h, d, col) {
      flat(detail, col, l, r, y, y + h, d);
      quad(
        detail,
        col,
        [l, y + h, d],
        [r, y + h, d],
        [r, y + h, 0],
        [l, y + h, 0],
      );
      quad(detail, baseStone, [l, y, 0], [r, y, 0], [r, y, d], [l, y, d]);
    }
    flat(face, baseStone, 0, len, -1.7, 0.1);
    const heights = Array.from({ length: levels + 1 }, (_, i) =>
      i ? 5.3 + ((H - 5.3) * (i - 1)) / (levels - 1) : 0.1,
    );
    for (let f = 0; f < levels; f++) {
      const y = heights[f],
        t = heights[f + 1],
        floor = t - y;
      const wall = f ? paint : baseStone;
      band(0, len, y, 0.14, 0.23, stone);
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) * S,
          portal = !f && k === Math.floor(n / 2);
        const wide = (theatre && f === 2) || portal;
        const w = S * (wide ? 0.66 : 0.5),
          l = u - w / 2,
          r = u + w / 2;
        const low = y + (portal ? 0.07 : floor * 0.19),
          spring = t - (wide ? 1.72 : 1.04),
          rise = wide ? 1.07 : 0.23;
        flat(face, wall, u - S * 0.5, l, y, t);
        flat(face, wall, r, u + S * 0.5, y, t);
        flat(face, wall, l, r, y, low);
        const inset = portal ? -0.63 : -0.225;
        for (const edge of [l, r]) {
          quad(
            face,
            stone,
            [edge, low, 0],
            [edge, spring, 0],
            [edge, spring, inset],
            [edge, low, inset],
          );
          flat(
            detail,
            stone,
            edge - 0.092,
            edge + 0.092,
            low - 0.04,
            spring,
            0.083,
          );
        }
        const lit = night && (id + f * 7 + k * 3) % 11 === 1;
        const tint = lit ? 0xc58547 : portal ? 0x453023 : 0x344452;
        flat(lit ? lamp : glass, tint, l, r, low, spring, inset);
        const divisions = wide ? 14 : 6;
        for (let m = 0; m < divisions; m++) {
          const pt = (i, d, h = 0) => [
            l + (w * i) / divisions,
            spring + rise * Math.sin((i * Math.PI) / divisions) + h,
            d,
          ];
          const A = pt(m, 0),
            B = pt(m + 1, 0);
          quad(face, wall, A, B, [B[0], t, 0], [A[0], t, 0]);
          quad(detail, baseStone, A, B, pt(m + 1, inset), pt(m, inset));
          quad(
            glass,
            tint,
            [A[0], spring - 0.01, inset],
            [B[0], spring - 0.01, inset],
            pt(m + 1, inset),
            pt(m, inset),
          );
          quad(
            detail,
            stone,
            pt(m, 0.12),
            pt(m + 1, 0.12),
            pt(m + 1, 0.12, 0.17),
            pt(m, 0.12, 0.17),
          );
        }
        band(l - 0.2, r + 0.2, low - 0.116, 0.125, 0.31, stone);
        flat(
          detail,
          stone,
          u - 0.042,
          u + 0.042,
          low,
          spring + rise,
          inset + 0.04,
        );
        flat(detail, stone, l, r, spring - 0.58, spring - 0.498, inset + 0.044);
        if (near || theatre) {
          const edge = k * S;
          if (theatre || k === 1 || k === n - 1) {
            piece(edge, base + (y + t) / 2, 0.115, 0.39, floor, 0.29, stone);
            piece(edge, base + t - 0.26, 0.18, 0.64, 0.22, 0.46, stone);
          }
          if (!f)
            for (let h = 0.42; h < floor; h += 0.51) {
              flat(detail, 0x765540, edge, l, y + h, y + h + 0.021, 0.01);
              flat(detail, 0x765540, r, edge + S, y + h, y + h + 0.021, 0.01);
            }
          if (!theatre && f > 0 && f < 4 && k % 3 === 1) {
            band(l - 0.47, r + 0.47, low - 0.24, 0.19, 1.08, stone);
            for (let q = 0; q < 15; q++) {
              const v = l - 0.39 + ((w + 0.78) * q) / 14;
              flat(
                detail,
                iron,
                v - 0.023,
                v + 0.023,
                low - 0.05,
                low + 0.95,
                1.055,
              );
            }
            band(l - 0.46, r + 0.46, low + 0.92, 0.067, 1.08, iron);
          }
        }
      }
    }
    band(0, len, H - 0.76, 0.19, 0.32, baseStone);
    band(0, len, H - 0.32, 0.28, 0.68, stone);
    for (let i = 0; i < 3 * n; i++)
      piece(((i + 0.5) * S) / 3, top - 0.484, 0.31, 0.24, 0.31, 0.46, stone);
    if (!theatre) {
      // Stepped pediment, curved shoulders, attic oculus and a folded coping.
      const center = len * (id === 5961 ? 0.5 : 0.43),
        span = Math.min(4.05, len * 0.3);
      const profile = [
        [-1, 0],
        [-0.96, 0.68],
        [-0.76, 0.79],
        [-0.71, 1.53],
        [-0.58, 1.85],
        [-0.45, 2.1],
        [-0.39, 3.38],
        [-0.27, 3.67],
        [0, 4.21],
        [0.27, 3.67],
        [0.39, 3.38],
        [0.45, 2.1],
        [0.58, 1.85],
        [0.71, 1.53],
        [0.76, 0.79],
        [0.96, 0.68],
        [1, 0],
      ];
      for (let i = 1; i < profile.length; i++) {
        let [u, y] = profile[i - 1],
          [v, t] = profile[i];
        u = center + u * span;
        v = center + v * span;
        quad(
          face,
          paint,
          [u, H - 0.12, 0.04],
          [v, H - 0.12, 0.04],
          [v, H + t, 0.04],
          [u, H + y, 0.04],
        );
        quad(
          detail,
          stone,
          [u, H + y, 0.21],
          [v, H + t, 0.21],
          [v, H + t + 0.19, 0.21],
          [u, H + y + 0.19, 0.21],
        );
        quad(
          detail,
          0x724636,
          [u, H + y + 0.19, 0.21],
          [v, H + t + 0.19, 0.21],
          [v, H + t + 0.19, -1.4],
          [u, H + y + 0.19, -1.4],
        );
      }
      for (let k = 0; k < 24; k++) {
        const ring = (m, r, d) => [
          center + r * Math.cos((m * Math.PI) / 12),
          H + 1.63 + r * Math.sin((m * Math.PI) / 12),
          d,
        ];
        quad(
          detail,
          stone,
          ring(k, 0.65, 0.14),
          ring(k + 1, 0.65, 0.14),
          ring(k + 1, 0.88, 0.14),
          ring(k, 0.88, 0.14),
        );
        quad(
          glass,
          iron,
          ring(k, 0.005, 0.11),
          ring(k + 1, 0.005, 0.11),
          ring(k + 1, 0.65, 0.11),
          ring(k, 0.65, 0.11),
        );
      }
      if (id === 5248 || (id === 5961 && j === 4)) {
        const dome = new T.Mesh(
          new T.LatheGeometry(
            [
              [1.74, -0.83],
              [1.77, 0.27],
              [1.94, 0.37],
              [1.93, 0.54],
              [1.63, 0.65],
              [1.41, 1.93],
              [1, 2.56],
              [0.61, 2.88],
              [0.55, 3.73],
              [0.72, 3.91],
              [0.59, 4.31],
              [0.22, 5.25],
              [0.088, 6.51],
              [0.01, 7.44],
            ].map(([r, y]) => new T.Vector2(r, y)),
            24,
          ),
          new T.MeshStandardMaterial({
            color: 0x455b57,
            roughness: 0.51,
            metalness: 0.38,
          }),
        );
        dome.position.set(
          x + a * 2 + b * side * 1.52 - cx,
          top,
          z + b * 2 - a * side * 1.52 - cz,
        );
        dome.castShadow = true;
        group.add(dome);
      }
    }
    return true;
  }
  return {
    frontage,
    palette,
    finish() {
      for (let m of [face, detail, glass, lamp]) m.finish();
    },
  };
}
