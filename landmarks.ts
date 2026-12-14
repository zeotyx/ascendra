import * as T from "three/webgpu";
import { load } from "./district";

// Local axes along the measured footprint, with the facade facing positive depth.
function frame(add, x, y, z, angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return (u, h, v, w, b, d, col, k = "box", tilt = 0) =>
    add(
      x + u * c + v * s,
      y + h,
      z - u * s + v * c,
      w,
      b,
      d,
      col,
      k,
      angle,
      tilt,
    );
}
export function tower(group, add, height, cx, cz) {
  const x = -34.44,
    z = -191.8,
    y = height(x, z),
    angle = 0.411;
  const part = frame(add, x, y, z, angle);
  let stone = new T.MeshStandardMaterial({
    map: load("plaster", "diff"),
    normalMap: load("plaster", "normal"),
    color: 0xb8a084,
    roughness: 0.92,
  });
  let g = new T.BoxGeometry(9.92, 34.8, 9.92, 2, 6, 2);
  let u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2.5, u.getY(i) * 7);
  let shaft = new T.Mesh(g, stone);
  shaft.rotation.y = angle;
  shaft.position.set(x - cx, y + 17.2, z - cz);
  shaft.receiveShadow = shaft.castShadow = true;
  group.add(shaft);
  for (let y of [2, 8, 14, 20, 26, 32, 34])
    part(0, y, 0, 10.2, y > 30 ? 0.53 : 0.18, 10.2, 0xa38d72);
  for (let k = 0; k < 4; k++) {
    let side = frame(add, x, y, z, angle + (k * Math.PI) / 2);
    for (let i = 0; i < 5; i++) {
      let h = 5 + i * 5.94;
      for (let s of [-1, 1]) {
        let a = s * 2.18;
        side(
          a,
          h,
          4.995,
          i === 4 ? 1.18 : 0.68,
          i === 4 ? 2.45 : 1.04,
          0.12,
          0x262727,
        );
        side(
          a,
          h - (i === 4 ? 1.27 : 0.54),
          5.04,
          i === 4 ? 1.54 : 0.99,
          0.16,
          0.28,
          0xd1bb99,
        );
      }
    }
    for (let i = 0; i < 42; i++)
      for (let s of [-1, 1])
        side(
          s * 4.54,
          0.4 + 0.8 * i,
          4.99,
          i % 2 ? 0.87 : 1.2,
          0.756,
          0.16,
          i % 3 ? 0xab9375 : 0xbca484,
        );
  }
  let profile = [
    [7.8, 34.45],
    [7.94, 34.8],
    [7.7, 35],
    [6.9, 35.65],
    [6.4, 36.4],
    [6.15, 37.5],
    [6.1, 38.4],
    [5.93, 39.36],
    [5.44, 40.13],
    [4.4, 40.8],
    [2.78, 41.28],
    [2.1, 41.94],
    [1.84, 42.4],
    [1.9, 42.74],
    [1.45, 43],
    [1.28, 44.1],
    [0.6, 45],
    [0.06, 46.6],
  ];
  let crown = new T.Mesh(
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      4,
      Math.PI / 4,
    ),
    new T.MeshStandardMaterial({
      color: 0x344c50,
      metalness: 0.43,
      roughness: 0.49,
      side: T.DoubleSide,
    }),
  );
  crown.rotation.y = angle;
  crown.position.set(x - cx, y, z - cz);
  crown.castShadow = true;
  group.add(crown);
  part(0, 47, 0, 0.115, 3.8, 0.115, 0x896828);
  part(0, 48.6, 0, 1.52, 0.62, 0.06, 0xc09851);
}
export function theatre(add, height) {
  let x = -98.4,
    z = 0.3;
  let face = frame(add, x, height(x, z), z, Math.PI - 0.347);
  let cream = 0xf5dfb2,
    ochre = 0xc9a170,
    bronze = 0x42413a;
  face(0, 10, 1.9, 21, 20, 1.2, cream);
  for (let i = 0; i < 6; i++)
    face(0, 0.1 + i * 0.16, 3.7 - i * 0.23, 18, 0.2, 2.1, 0x9d958a);
  for (let i = -2; i <= 2; i++) {
    let t = i * 3.3;
    face(t, 2.63, 2.6, 2.25, 4.43, 0.31, 0x443329);
    face(t, 3.12, 2.8, 1.91, 2.74, 0.06, 0x39464d, "glazing");
    face(t, 3.12, 2.86, 0.085, 2.74, 0.05, ochre);
    face(t, 10, 2.65, 2.38, 6.35, 0.2, 0x394650, "glazing");
    for (let j = -1; j <= 1; j++)
      face(t + j * 0.59, 10, 2.82, 0.095, 6.35, 0.14, ochre);
    for (let k = 0; k <= 20; k++) {
      let a = (Math.PI * k) / 20;
      face(
        t + 1.32 * Math.cos(a),
        13.1 + 1.32 * Math.sin(a),
        2.88,
        0.28,
        0.36,
        0.33,
        ochre,
        "box",
        a,
      );
    }
  }
  for (let i = -3; i <= 2; i++) {
    let t = (i + 0.5) * 3.3;
    face(t, 8, 2.72, 0.63, 15.8, 0.6, 0xecd4a4);
    for (let h of [1.2, 5.75, 14.4, 15.55])
      face(t, h, 2.78, 0.97, 0.45, 0.97, ochre);
  }
  face(0, 5.27, 3.72, 18.3, 0.57, 3.2, cream);
  for (let i = -42; i <= 42; i++)
    face(i * 0.21, 6.15, 5.17, 0.048, 1.28, 0.06, bronze);
  face(0, 6.8, 5.17, 18, 0.092, 0.09, bronze);
  for (let h of [15.21, 16.3, 19.65]) face(0, h, 2.72, 21.8, 0.38, 0.86, ochre);
  for (let side of [-1, 1]) {
    face(side * 5.3, 20.78, 2.48, 11.38, 0.43, 1.7, cream, "box", -side * 0.24);
    face(side * 10, 10, 1, 1.72, 21, 4.6, cream);
    face(side * 10, 21, 1, 2.1, 2.9, 4.9, 0x54645d, "cone");
  }
}
