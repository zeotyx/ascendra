import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Low draw-call traffic with continuous distance along OSM polylines.
function body() {
  const sections = [
    [-2.156, 0.6, 0.63],
    [-2.116, 0.766, 0.71],
    [-1.972, 0.84, 0.773],
    [-1.51, 0.886, 0.817],
    [-1.22, 0.882, 0.87],
    [-0.52, 0.864, 1.346],
    [-0.35, 0.86, 1.407],
    [0.17, 0.862, 1.439],
    [0.73, 0.866, 1.404],
    [0.94, 0.869, 1.344],
    [1.51, 0.879, 0.994],
    [1.86, 0.842, 0.933],
    [2.015, 0.77, 0.852],
    [2.089, 0.594, 0.74],
  ];
  const curve = new T.CatmullRomCurve3(
    sections.map(([z, w, h]) => new T.Vector3(z, w, h)),
  );
  const pts = [],
    colors = [],
    indices = [];
  function section(i) {
    let { x: z, y: w, z: h } = curve.getPoint(i / 52);
    let waist = Math.min(h - 0.062, 0.795 + 0.026 * z);
    let glass = Math.max(0, Math.min(1, (h - waist - 0.13) * 5));
    const side = [
      [w * 0.72, 0.194],
      [w * 0.945, 0.216],
      [w * 0.994, 0.313],
      [w, 0.44],
      [w * 0.998, waist - 0.041],
      [w * 0.982, waist],
      [w * 0.921, waist + 0.031],
      [w * (0.878 - 0.112 * glass), h - 0.075 * glass],
      [w * (0.79 - 0.089 * glass), h - 0.026 * glass],
      [w * 0.512, h - 0.005],
    ];
    return [
      ...side.map(([x, y]) => [-x, y, z]),
      [0, h + 0.007, z],
      ...side.reverse().map(([x, y]) => [x, y, z]),
    ];
  }
  for (let i = 0; i <= 52; i++) {
    let row = section(i);
    for (let j = 0; j < row.length; j++) {
      let [x, y, z] = row[j];
      let panel = Math.min(j, 20 - j);
      let glass =
        panel >= 6 &&
        z > -1.2 &&
        z < 1.53 &&
        (panel <= 7 || z < -0.44 || z > 0.9);
      let c = new T.Color(glass ? 0x192a3a : panel < 2 ? 0x34363a : 0xffffff);
      pts.push(x, y, z);
      colors.push(c.r, c.g, c.b);
      let a = i * 21 + j;
      if (i && j) indices.push(a - 22, a - 21, a, a - 22, a, a - 1);
    }
  }
  for (let k = 1; k < 20; k++)
    indices.push(0, k + 1, k, 1092, 1092 + k, 1093 + k);
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
// Five immutable batches are shared by all city instances. Dispose only the
// per-neighbourhood transforms and instance colours on a shift.
function makeFleet() {
  let wheels = [],
    rims = [],
    lamps = [],
    brakes = [];
  wheels.push(
    new RoundedBoxGeometry(0.89, 0.183, 0.068, 2, 0.032).translate(
      0,
      0.393,
      -2.163,
    ),
  );
  wheels.push(
    new RoundedBoxGeometry(0.68, 0.206, 0.068, 2, 0.032).translate(
      0,
      0.472,
      2.088,
    ),
  );
  rims.push(new T.BoxGeometry(0.423, 0.102, 0.018).translate(0, 0.478, 2.126));
  for (let i = -1; i <= 1; i++)
    rims.push(
      new T.BoxGeometry(0.812, 0.012, 0.012).translate(
        0,
        0.392 + i * 0.049,
        -2.201,
      ),
    );
  for (let s of [-1, 1]) {
    for (let z of [-1.32, 1.32]) {
      wheels.push(
        new T.CylinderGeometry(0.318, 0.318, 0.21, 16)
          .rotateZ(Math.PI / 2)
          .translate(s * 0.8, 0.32, z),
      );
      rims.push(
        new T.CylinderGeometry(0.204, 0.204, 0.02, 12)
          .rotateZ(Math.PI / 2)
          .translate(s * 0.912, 0.32, z),
      );
    }
    wheels.push(
      new T.BoxGeometry(0.05, 0.5, 0.088).translate(s * 0.746, 1.07, 0.15),
    );
    wheels.push(
      new RoundedBoxGeometry(0.213, 0.13, 0.189, 2, 0.051).translate(
        s * 0.922,
        0.929,
        -0.87,
      ),
    );
    for (let z of [-1.32, 1.32]) {
      wheels.push(
        new T.TorusGeometry(0.298, 0.047, 6, 24)
          .rotateY(Math.PI / 2)
          .translate(s * 0.899, 0.326, z),
      );
      wheels.push(
        new T.CylinderGeometry(0.13, 0.13, 0.018, 16)
          .rotateZ(Math.PI / 2)
          .translate(s * 0.931, 0.323, z),
      );
      for (let k = 0; k < 5; k++)
        rims.push(
          new T.BoxGeometry(0.016, 0.318, 0.024)
            .rotateX((k * Math.PI) / 5)
            .translate(s * 0.943, 0.323, z),
        );
    }
    lamps.push(
      new RoundedBoxGeometry(0.38, 0.115, 0.08, 1, 0.035).translate(
        0.51 * s,
        0.615,
        -2.14,
      ),
    );
    brakes.push(
      new RoundedBoxGeometry(0.4, 0.126, 0.08, 1, 0.035).translate(
        0.52 * s,
        0.655,
        2.076,
      ),
    );
  }

  // Belt trim, door shut lines and side repeaters.
  for (const s of [-1, 1]) {
    rims.push(
      new T.BoxGeometry(0.019, 0.023, 2.38).translate(s * 0.851, 0.79, 0.06),
    );
    for (const z of [-0.88, 0.16, 0.94]) {
      wheels.push(
        new T.BoxGeometry(0.013, 0.48, 0.012).translate(s * 0.865, 0.555, z),
      );
    }
    for (const z of [-0.06, 0.79])
      rims.push(
        new T.BoxGeometry(0.03, 0.043, 0.154).translate(s * 0.872, 0.72, z),
      );
  }
  return [
    {
      geometry: body(),
      material: new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        roughness: 0.26,
        metalness: 0.31,
      }),
    },
    ...[wheels, rims, lamps, brakes].map((gs, i) => ({
      geometry: mergeGeometries(
        gs.map((g) => (g.index ? g.toNonIndexed() : g)),
      ),
      material: new T.MeshStandardMaterial({
        color: [0x17191e, 0x93969d, 0xf1f6ff, 0xb91212][i],
        emissive: [0, 0, 0x948875, 0x6a0101][i],
        roughness: [0.82, 0.25, 0.17, 0.19][i],
        metalness: i === 1 ? 0.68 : 0.08,
      }),
    })),
  ];
}
let fleet: ReturnType<typeof makeFleet>;
const routeData = new WeakMap();
function roadPath(line) {
  let path = routeData.get(line);
  if (!path) {
    const points = line.map(([x, z]) => new T.Vector3(x, 0, z));
    path = new T.CurvePath<T.Vector3>();
    for (let i = 1; i < points.length; i++)
      path.add(new T.LineCurve3(points[i - 1], points[i]));
    routeData.set(line, path);
  }
  return path;
}
const moving = new WeakMap();
export function traffic(net, group, cx, cz, rail = null) {
  const cars = [],
    routes = new Map();
  for (let [w, one, line] of net.data.r) {
    const active = moving.get(line);
    if (
      w < 5 ||
      (!(active && Math.hypot(active.x - cx, active.z - cz) < 290) &&
        !line.some(([x, z]) => Math.hypot(x - cx, z - cz) < 290))
    )
      continue;
    const path = roadPath(line);
    const first = path.getPoint(0),
      key = Math.round(first.x * 10) + "," + Math.round(first.z * 10);
    if (!routes.has(key)) routes.set(key, []);
    routes.get(key).push(path);
    let len = path.getLength();
    if (len < 47) continue;
    let seed = Math.abs(Math.sin(line[0][0] * 31 + line[0][1]));
    if (len > 70) {
      let car = moving.get(line);
      if (!car) {
        car = {
          path,
          start: path,
          len,
          shift: one ? 0 : w * 0.22,
          phase: seed,
          speed: 6 + seed * 3,
          seed,
          velocity: 0,
        };
        moving.set(line, car);
      }
      cars.push(car);
    }
    const schoolSide =
      net.data.lon === 15.779 && Math.abs(line[0][0] - 59.15) < 0.1;
    for (
      let d = schoolSide ? 83 : 19;
      d < len - 10;
      d += schoolSide ? 6.6 : 43
    ) {
      let t = d / len,
        p = path.getPoint(t),
        f = path.getTangent(t),
        shift = w / 2 + 1.18;
      let x = p.x - f.z * shift,
        z = p.z + f.x * shift;
      if (
        Math.hypot(x - cx, z - cz) > 200 ||
        !net.clearance(x, z, 2.7) ||
        net.valid(x, z) ||
        (!schoolSide && Math.sin(d + p.x) < -0.18) ||
        (schoolSide && z < -24)
      )
        continue;
      cars.push({
        path,
        len,
        shift,
        phase: t,
        speed: 0,
        seed: Math.abs(Math.sin(d + p.x)),
      });
    }
  }
  if (!cars.length) return;
  fleet ??= makeFleet();
  const meshes = fleet.map(
    ({ geometry, material }) =>
      new T.InstancedMesh(geometry, material, cars.length),
  );
  const shell = meshes[0];
  for (let o of meshes) {
    o.userData.sharedTraffic = true;
    o.receiveShadow = true;
    o.castShadow = o === shell;
    o.frustumCulled = false;
    group.add(o);
  }
  cars.forEach((car, i) =>
    shell.setColorAt(
      i,
      new T.Color(
        [0x525965, 0xf1f3eb, 0x812d29, 0x8e9ba8, 0x233d60, 0x3e4543][
          Math.floor(car.seed * 53) % 6
        ],
      ),
    ),
  );
  let tmp = new T.Object3D();

  // Bucket the previous positions once per frame. A 20 m cell covers the
  // maximum follow distance at cruising speed including the standstill gap.
  const buckets = new Map<number, number>();
  const nextIndex = new Int32Array(cars.length);
  const cell = (x, z) => Math.floor(x / 20) * 1024 + Math.floor(z / 20);
  return function tick(dt, driver) {
    const train = rail?.(dt, driver);
    buckets.clear();
    cars.forEach((car, i) => {
      if (car.x === undefined) return;
      const key = cell(car.x, car.z);
      nextIndex[i] = buckets.get(key) ?? -1;
      buckets.set(key, i);
    });
    cars.forEach((car, i) => {
      if (!car.speed && car.done) return;
      let t = car.phase;
      let p = car.path.getPoint(t),
        f = car.path.getTangent(t);
      let x = p.x - f.z * car.shift,
        z = p.z + f.x * car.shift;
      let dx = driver.x - x,
        dz = driver.z - z,
        gap = dx * f.x + dz * f.z;
      if (car.speed && car.done) {
        let free =
          gap > 0 && Math.abs(dx * f.z - dz * f.x) < 2.1 ? gap : Infinity;
        if (train) {
          const u = train.x - x,
            v = train.z - z;
          const along = u * f.x + v * f.z;
          if (along > 0 && Math.abs(u * f.z - v * f.x) < 2.34)
            free = Math.min(free, along - 5);
        }
        // Check a short following corridor, including parked vehicles.
        const key = cell(x, z);
        for (let a = -1; a <= 1; a++)
          for (let b = -1; b <= 1; b++)
            for (
              let n = buckets.get(key + a * 1024 + b) ?? -1;
              n >= 0;
              n = nextIndex[n]
            ) {
              if (n === i) continue;
              const other = cars[n];
              const u = other.x - x,
                v = other.z - z;
              const ahead = u * f.x + v * f.z;
              if (
                ahead > 0 &&
                ahead < free &&
                Math.abs(u * f.z - v * f.x) < 1.9
              )
                free = ahead;
            }
        const target = Math.min(car.speed, Math.max(0, (free - 5) * 0.82));
        car.velocity += T.MathUtils.clamp(
          target - car.velocity,
          -6 * dt,
          2.4 * dt,
        );
        const travel = Math.min(car.velocity * dt, Math.max(0, free - 4.9));
        car.phase = Math.min(1, t + travel / car.len);
        if (car.phase >= 1) {
          const last = car.path.getPoint(1);
          const next = routes.get(
            Math.round(last.x * 10) + "," + Math.round(last.z * 10),
          );
          const continuation = next?.find(
            (q) => q !== car.path && q.getTangent(0).dot(f) > -0.45,
          );
          if (continuation && continuation.getLength() > 0.1) {
            car.path = continuation;
            car.len = continuation.getLength();
            car.phase = 0;
          } else if (
            Math.hypot(dx, dz) > 115 &&
            Math.hypot(
              driver.x - car.start.getPoint(0).x,
              driver.z - car.start.getPoint(0).z,
            ) > 115
          ) {
            car.path = car.start;
            car.len = car.path.getLength();
            car.phase = 0;
          }
        }
      }
      car.nextX = x;
      car.nextZ = z;
      const base = net.height(x, z);
      tmp.position.set(x - cx, base, z - cz);
      tmp.scale.set(
        0.97 + car.seed * 0.06,
        0.95 + car.seed * 0.19,
        0.92 + car.seed * 0.17,
      );
      tmp.rotation.order = "YXZ";
      tmp.rotation.x = Math.atan(
        (net.height(x + f.x, z + f.z) - net.height(x - f.x, z - f.z)) / 2,
      );
      tmp.rotation.y = Math.atan2(-f.x, -f.z);
      tmp.updateMatrix();
      for (let o of meshes) o.setMatrixAt(i, tmp.matrix);
      car.done = true;
    });
    for (const car of cars) {
      car.x = car.nextX;
      car.z = car.nextZ;
    }
    for (let o of meshes) o.instanceMatrix.needsUpdate = true;
  };
}
