import * as T from "three/webgpu";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// A fictional double-ended car on the surveyed embankment track. All the
// static details share a vertex-coloured mesh, including the roof collector.
function carriage() {
  const parts: T.BufferGeometry[] = [];
  function part(x, y, z, w, h, d, color, r = 0, pitch = 0, roll = 0) {
    const g = r
      ? new RoundedBoxGeometry(w, h, d, 2, r)
      : new T.BoxGeometry(w, h, d).toNonIndexed();
    g.rotateX(pitch).rotateZ(roll).translate(x, y, z);
    // Wick the entire assembly around the cab ends, including the glazing,
    // seals, lamps and route board. Both ends share the same curved template.
    const attr = g.attributes.position;
    for (let i = 0; i < attr.count; i++) {
      const X = attr.getX(i),
        Y = attr.getY(i),
        Z = attr.getZ(i);
      const end = T.MathUtils.smoothstep(Math.abs(Z), 5.88, 6.73);
      const rake = T.MathUtils.smoothstep(Y, 1.42, 2.91);
      attr.setXYZ(
        i,
        X * (1 - end * (0.055 + 0.065 * rake)),
        Y,
        Z - Math.sign(Z) * end * (0.21 * X * X + 0.163 * rake),
      );
    }
    g.computeVertexNormals();
    const n = g.attributes.position.count,
      c = new T.Color(color);
    const rgb = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) c.toArray(rgb, 3 * i);
    g.setAttribute("color", new T.BufferAttribute(rgb, 3));
    parts.push(g);
  }
  const red = 0xc51f22,
    ivory = 0xffecc5,
    iron = 0x262930,
    glass = 0x293d49;
  part(0, 0.52, 0, 2, 0.52, 12, iron, 0.15);
  part(0, 1.04, 0, 2.44, 1.23, 13.55, red, 0.34);
  part(0, 2.13, 0, 2.4, 1.53, 13.46, ivory, 0.28);
  part(0, 2.98, 0, 2.38, 0.39, 13.38, 0xaaa79c, 0.19);
  part(0, 3.26, 1.9, 1.5, 0.28, 3.3, 0x67696a, 0.06);
  for (const s of [-1, 1]) {
    part(0, 0.72, s * 6.76, 2.02, 0.16, 0.22, iron, 0.06);
    part(0, 2.03, s * 6.715, 2.06, 1.08, 0.124, iron, 0.062);
    part(0, 2.05, s * 6.78, 1.96, 0.98, 0.061, 0x45617a, 0.03);
    part(0, 2.04, s * 6.821, 0.042, 1.02, 0.024, iron);
    part(0, 1.63, s * 6.816, 1.97, 0.13, 0.025, 0x192331);
    part(0, 2.692, s * 6.715, 1.46, 0.262, 0.08, iron, 0.04);
    // MÁNES, a landmark board for the local shuttle.
    const board = [
      "10001/11011/10101/10001/10001",
      "01110/10001/11111/10001/10001",
      "10001/11001/10101/10011/10001",
      "11111/10000/11110/10000/11111",
      "01111/10000/01110/00001/11110",
    ];
    board.forEach((letter, i) =>
      letter.split("/").forEach((row, j) => {
        for (const match of row.matchAll(/1+/g)) {
          const n = match[0].length;
          part(
            s * ((i - 2) * 6 + match.index + (n - 1) * 0.5 - 2) * 0.036,
            2.684 + (2 - j) * 0.034,
            s * 6.762,
            n * 0.036,
            0.03,
            0.012,
            0xffc15b,
          );
        }
      }),
    );
    part(
      -s * 0.205,
      2.786,
      s * 6.762,
      0.054,
      0.021,
      0.012,
      0xffc15b,
      0,
      0,
      s * 0.46,
    );
    part(0, 0.63, s * 6.88, 0.36, 0.19, 0.3, iron, 0.035);
    for (const k of [-1, 1]) {
      part(k * 0.49, 1.91, s * 6.84, 0.027, 0.69, 0.018, iron, 0, 0, -0.61 * s);
      part(k * 0.49, 1.82, s * 6.85, 0.022, 0.59, 0.018, iron, 0, 0, 0.62 * s);
      part(k * 0.72, 1.14, s * 6.765, 0.43, 0.27, 0.078, iron, 0.039);
    }
    part(s * 1.17, 0.48, 0, 0.09, 0.19, 11.9, 0x474540);
    for (const k of [-1, 1])
      part(s * 1.19, 0.33, k * 4.1, 0.105, 0.23, 2, iron);
    part(s * 1.22, 0.69, 0, 0.026, 0.067, 12.95, ivory);
    for (let i = -5; i <= 5; i++) {
      const door = i === 0 || Math.abs(i) === 5;
      const z = 1.105 * i;
      if (door) part(s * 1.225, 1.56, z, 0.045, 2.17, 1.06, iron);
      part(s * 1.219, 2.06, z, 0.083, 1.02, 1.01, glass, 0.04);
      part(s * 1.266, 2.33, z, 0.017, 0.05, 1, iron);
      if (door) {
        part(s * 1.252, 1.04, z, 0.028, 0.84, 0.944, red);
        part(s * 1.268, 0.566, z, 0.055, 0.064, 1.04, 0xc1b8a4);
      }
      if (door) part(s * 1.265, 1.56, z, 0.025, 2.14, 0.074, ivory);
    }
    for (const k of [-1, 1]) {
      part(s * 0.72, 1.14, k * 6.806, 0.31, 0.18, 0.082, 0xffe6bc, 0.04);
      for (const j of [-1, 1])
        part(s * 0.772, 0.32, k * 4.1 + j * 0.82, 0.19, 0.59, 0.59, iron, 0.09);
      part(
        s * 0.43,
        4.52 + k * 0.665,
        -2,
        0.052,
        2.08,
        0.055,
        iron,
        0,
        -k * 0.88,
      );
    }
  }
  part(0, 5.86, -2.8, 1.69, 0.06, 0.12, iron);
  for (const s of [-1, 1])
    for (const x of [-0.72, 0.72]) {
      const trim = new T.LatheGeometry(
        [
          new T.Vector2(0.055, 0),
          new T.Vector2(0.069, 0.008),
          new T.Vector2(0.075, 0.003),
          new T.Vector2(0.08, -0.013),
        ],
        24,
      ).toNonIndexed();
      trim
        .rotateX((s * Math.PI) / 2)
        .rotateY(s * x * 0.38)
        .translate(x * 0.945, 1.14, s * (6.851 - 0.21 * x * x));
      trim.setAttribute(
        "color",
        new T.Float32BufferAttribute(
          new Float32Array(trim.attributes.position.count * 3).fill(0.48),
          3,
        ),
      );
      parts.push(trim);
    }
  return new T.Mesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.43,
      metalness: 0.18,
    }),
  );
}

let model: ReturnType<typeof carriage>;
const services = new WeakMap<
  object,
  { path: T.CurvePath<T.Vector3>; t: number }
>();
export function tram(net, group, cx, cz) {
  if (net.data.lon !== 14.4142 || Math.abs(cx) > 600 || Math.abs(cz) > 820)
    return;
  let service = services.get(net);
  if (!service) {
    // Require both matching segments in the bundled OSM snapshot. Avoid
    // drawing a connection if an updated extract changes the alignment.
    const lines = net.data.tram;
    const north = lines.find((l) => l[0][0] === 10.11 && l[0][1] === -190.76);
    const south = lines.find((l) => l[0][0] === -9.82 && l[0][1] === -72.97);
    if (
      !north ||
      !south ||
      north.at(-1)[0] !== south[0][0] ||
      north.at(-1)[1] !== south[0][1]
    )
      return;
    const pts = [...north, ...south.slice(1)].map(
      ([x, z]) => new T.Vector3(x, 0, z),
    );
    const path = new T.CurvePath<T.Vector3>();
    for (let i = 1; i < pts.length; i++)
      path.add(new T.LineCurve3(pts[i - 1], pts[i]));
    service = { path, t: 0.106 };
    services.set(net, service);
  }
  model ??= carriage();
  const car = model.clone();
  car.userData.sharedTraffic = true;
  car.castShadow = car.receiveShadow = true;
  group.add(car);
  const { path } = service,
    len = path.getLength(),
    margin = 8 / len;
  return (dt, driver) => {
    const phase = service.t % 2;
    const u = margin + (phase < 1 ? phase : 2 - phase) * (1 - 2 * margin);
    const p = path.getPoint(u),
      a = path.getPoint(u - 4 / len),
      b = path.getPoint(u + 4 / len);
    const f = b.sub(a).normalize();
    const dx = driver.x - p.x,
      dz = driver.z - p.z;
    const gap = (dx * f.x + dz * f.z) * (phase < 1 ? 1 : -1);
    const free =
      gap >= 0 && Math.abs(dx * f.z - dz * f.x) < 2.33
        ? Math.max(0, gap - 10)
        : Infinity;
    const toEnd = (1 - (phase % 1)) * (len - 16);
    const speed = Math.min(8, free, Math.sqrt(3 * toEnd));
    service.t = (service.t + (speed * dt) / (len - 16)) % 2;
    car.position.set(p.x - cx, net.height(p.x, p.z), p.z - cz);
    car.rotation.set(
      -Math.atan(
        (net.height(p.x + 4 * f.x, p.z + 4 * f.z) -
          net.height(p.x - 4 * f.x, p.z - 4 * f.z)) /
          8,
      ),
      Math.atan2(f.x, f.z),
      0,
      "YXZ",
    );
    return p;
  };
}
