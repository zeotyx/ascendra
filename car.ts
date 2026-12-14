import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export function vehicle(wheelData, panels) {
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  let paint = new T.MeshPhysicalMaterial({
    color: 0xffc20a,
    metalness: 0.26,
    envMapIntensity: 1.55,
    roughness: 0.185,
    clearcoat: 1,
    clearcoatRoughness: 0.078,
    side: T.DoubleSide,
  });
  const mat = (color, metalness = 0.1, roughness = 0.4) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      side: T.DoubleSide,
    });
  const black = mat(0x12141a),
    silver = mat(0xb7bdc3, 0.84, 0.21),
    rubber = mat(0x1c1c20, 0, 0.86),
    glass = new T.MeshPhysicalMaterial({
      color: 0x273b4d,
      transparent: true,
      opacity: 0.27,
      depthWrite: false,
      ior: 1.52,
      clearcoat: 1,
      roughness: 0.1,
      metalness: 0.14,
      side: T.DoubleSide,
    }),
    red = mat(0xab0910),
    white = mat(0xdfeaff),
    rev = mat(0xb2b8a9);
  function mesh(g, m, x = 0, y = 0, z = 0, parent: T.Object3D = body) {
    let o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    parent.add(o);
    o.castShadow = m !== glass;
    o.receiveShadow = true;
    return o;
  }
  let box = (x, y, z, w, h, d, m, parent: T.Object3D = body) =>
    mesh(
      Math.min(w, h, d) > 0.038
        ? new RoundedBoxGeometry(
            w,
            h,
            d,
            2,
            Math.min(0.045, w * 0.18, h * 0.18, d * 0.18),
          )
        : new T.BoxGeometry(w, h, d),
      m,
      x,
      y,
      z,
      parent,
    );
  function panel(a, m, parent: T.Object3D = body) {
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(a.flat(), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    return mesh(g, m, 0, 0, 0, parent);
  }
  function coach(name, m, parent = body) {
    let [a, b] = panels[name],
      g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(a, 3));
    g.setIndex(b);
    g.computeVertexNormals();
    return mesh(
      g,
      m,
      -parent.position.x,
      -parent.position.y,
      -parent.position.z,
      parent,
    );
  }
  function bead(vertices, r, m, parent = body) {
    let path = new T.CatmullRomCurve3(vertices.map((a) => new T.Vector3(...a)));
    mesh(
      new T.TubeGeometry(path, Math.max(14, vertices.length * 2), r, 6, false),
      m,
      0,
      0,
      0,
      parent,
    );
  }
  coach("nose", paint);
  coach("tail", paint);
  coach("roof", paint);
  coach("windshield", glass);
  let gun = mat(0x515155, 0.74, 0.28),
    disc = mat(0x797875, 0.71, 0.36),
    lens = mat(0x2d3946, 0.55, 0.09);
  red.roughness = 0.15;
  red.metalness = 0.25;
  for (let i = -22; i <= 22; i++)
    box(i * 0.019, 0.295, -2.304, 0.005, 0.16, 0.012, gun);
  if (panels.grille) coach("grille", gun);
  box(0, 0.408, 2.302, 0.44, 0.113, 0.016, black);
  for (let i of [-1, 1])
    box(i * 0.18, 0.443, 2.314, 0.014, 0.014, 0.009, silver);
  box(0, 0.728, 2.236, 1.76, 0.033, 0.102, paint);
  box(0, 0.136, -2.25, 1.58, 0.034, 0.107, gun);
  box(0, 0.15, 0, 1.72, 0.09, 4.35, black);
  box(0, 0.294, 2.28, 0.517, 0.052, 0.054, black);
  for (let i = -3; i <= 3; i++)
    box(i * 0.19, 0.132, 2.12, 0.021, 0.111, 0.42, black);
  box(0, 0.735, 2.258, 1.71, 0.016, 0.035, black);
  if (panels.bumper) {
    coach("bumper", paint);
    coach("surround", black);
    coach("ruby", red);
    coach("crystal", rev);
  } else box(0, 0.424, 2.218, 1.78, 0.57, 0.104, paint);
  box(0, 0.266, -2.236, 1.44, 0.248, 0.108, paint);
  box(0, 0.301, -2.293, 0.886, 0.19, 0.02, black);
  box(0, 0.597, 2.279, panels.bumper ? 0.97 : 1.837, 0.17, 0.028, black);
  box(0, 0.414, 2.29, 0.505, 0.11, 0.015, white);
  box(0, 0.182, 2.27, 0.94, 0.13, 0.06, black);
  box(0, 1.111, 0.14, 1.31, 0.016, 0.78, black);

  panel(
    [
      [-0.67, 1.13, 0.53],
      [0.67, 1.13, 0.53],
      [0.73, 0.82, 1.63],
      [-0.73, 0.82, 1.63],
    ],
    black,
  );
  for (let i = 0; i < 9; i++)
    box(
      0,
      1.11 - i * 0.032,
      0.656 + i * 0.115,
      1.23,
      0.032,
      0.087,
      black,
    ).rotation.x = 0.21;
  let wheels = [],
    doors = [],
    lights = [];
  for (let s of [-1, 1]) {
    let door = new T.Group();
    body.add(door);
    doors.push(door);
    door.position.set(s * 0.943, 0.726, -0.896);
    panel(
      [
        [0, 0, 0],
        [0.04 * s, 0.054, 1.43],
        [-0.27 * s, 0.406, 1.32],
        [-0.28 * s, 0.406, 0.64],
      ],
      glass,
      door,
    );
    coach("door" + s, paint, door);
    bead(
      [
        [0, 0, 0],
        [0.041 * s, 0.037, 0.66],
        [0.043 * s, 0.059, 1.38],
      ],
      0.009,
      black,
      door,
    );
    bead(
      [
        [0, 0, 0],
        [-0.278 * s, 0.408, 0.64],
        [-0.265 * s, 0.413, 1.32],
        [0.04 * s, 0.054, 1.43],
      ],
      0.014,
      rubber,
      door,
    );
    bead(
      [
        [0.017 * s, -0.203, 0.05],
        [0.061 * s, -0.188, 0.7],
        [0.061 * s, -0.173, 1.24],
      ],
      0.006,
      gun,
      door,
    );
    panel(
      [
        [-0.034 * s, -0.028, 0.02],
        [-0.008 * s, 0.03, 1.37],
        [-0.023 * s, -0.48, 1.37],
        [-0.034 * s, -0.5, 0.02],
      ],
      black,
      door,
    );
    box(-0.047 * s, -0.184, 0.78, 0.062, 0.047, 0.55, silver, door);
    box(0.059 * s, -0.073, 1.14, 0.017, 0.026, 0.153, black, door);
    box(0.009 * s, 0.04, 1.41, 0.03, 0.021, 0.037, rubber, door);
    bead(
      [
        [0, 0.01, 0.17],
        [0.055 * s, 0.088, 0.21],
        [0.16 * s, 0.117, 0.21],
      ],
      0.022,
      black,
      door,
    );
    mesh(
      new T.SphereGeometry(1, 24, 16),
      paint,
      0.16 * s,
      0.13,
      0.21,
      door,
    ).scale.set(0.127, 0.055, 0.091);
    mesh(
      new T.SphereGeometry(1, 24, 16),
      silver,
      0.16 * s,
      0.131,
      0.275,
      door,
    ).scale.set(0.106, 0.042, 0.022);
    bead(
      [
        [s * 0.455, 0.54, -2.02],
        [s * 0.533, 0.635, -1.69],
        [s * 0.617, 0.733, -1.17],
      ],
      0.0045,
      gun,
    );
    bead(
      [
        [s * 0.45, 0.543, -2.02],
        [s * 0.245, 0.542, -2.044],
        [0, 0.538, -2.048],
      ],
      0.004,
      gun,
    );
    for (let a of [-1, 1]) {
      let points = Array.from({ length: 35 }, (_, i) => [
        s * (a > 0 ? 1.011 : 0.987),
        0.341 + 0.373 * Math.sin((i * Math.PI) / 34),
        a * 1.33 + 0.373 * Math.cos((i * Math.PI) / 34),
      ]);
      bead(points, 0.012, paint);
      bead(
        points.map(([x, y, z]) => [x - s * 0.021, y - 0.017, z]),
        0.021,
        rubber,
      );
    }

    panel(
      [
        [s * 0.84, 0.736, -1.12],
        [s * 0.901, 0.74, -1.05],
        [s * 0.69, 1.16, -0.22],
        [s * 0.63, 1.16, -0.26],
      ],
      paint,
    );
    panel(
      [
        [s * 0.65, 1.15, 0.42],
        [s * 0.71, 1.13, 0.54],
        [s * 0.975, 0.795, 1.79],
        [s * 0.974, 0.8, 0.52],
      ],
      paint,
    );
    panel(
      [
        [s * 1.01, 0.71, 0.764],
        [s * 1.021, 0.39, 0.887],
        [s * 0.98, 0.173, 0.166],
        [s * 0.995, 0.365, 0.34],
      ],
      black,
    );
    box(s * 0.958, 0.158, 0, 0.114, 0.084, 1.89, paint);
    panel(
      [
        [s * 0.486, 0.549, -2.03],
        [s * 0.828, 0.638, -2.03],
        [s * 0.916, 0.763, -1.63],
        [s * 0.63, 0.69, -1.64],
      ],
      black,
    );
    for (let j of [0, 1]) {
      let x = s * (0.646 + j * 0.146);
      mesh(
        new T.SphereGeometry(0.065, 24, 14),
        gun,
        x,
        0.653 + j * 0.035,
        -1.843,
      ).scale.set(1, 0.33, 1.32);
      mesh(
        new T.SphereGeometry(0.051, 24, 14),
        lens,
        x,
        0.664 + j * 0.035,
        -1.843,
      ).scale.set(1, 0.38, 1.29);
      mesh(
        new T.TorusGeometry(0.041, 0.005, 7, 24),
        white,
        x,
        0.672 + j * 0.035,
        -1.846,
      ).rotation.x = -1.24;
    }
    panel(
      [
        [s * 0.484, 0.556, -2.03],
        [s * 0.83, 0.646, -2.03],
        [s * 0.92, 0.774, -1.63],
        [s * 0.627, 0.698, -1.64],
      ],
      glass,
    );
    for (let k = -4; k <= 4; k++)
      box(
        s * 0.67 + k * 0.033,
        0.289,
        -2.302 + s * k * 0.006,
        0.006,
        0.14,
        0.012,
        gun,
      );
    if (!panels.bumper)
      for (let k = 0; k < 6; k++)
        box(0.704 * s, 0.56 + k * 0.019, 2.322, 0.35, 0.004, 0.005, red);
    mesh(
      new T.TorusGeometry(0.07, 0.009, 12, 40),
      silver,
      s * 0.088,
      0.221,
      2.366,
    );

    box(s * 0.669, 0.289, -2.266, 0.343, 0.17, 0.061, black).rotation.y =
      -s * 0.18;
    box(s * 0.696, 0.38, 2.292, 0.405, 0.243, 0.039, black).rotation.y =
      s * 0.14;
    if (panels.bumper) {
      for (let j = 0; j < 4; j++) {
        let x = 0.594 + j * 0.088;
        box(
          s * x,
          0.608,
          2.345 - 0.079 * (x / 0.95) ** 8,
          0.011,
          0.136,
          0.009,
          black,
        );
      }
      for (let k = 0; k < 5; k++)
        bead(
          Array.from({ length: 10 }, (_, i) => {
            let x = 0.61 + i * 0.033;
            return [s * x, 0.565 + k * 0.022, 2.344 - 0.079 * (x / 0.95) ** 8];
          }),
          0.003,
          red,
        );
    }
    for (let i = 0; i < 7; i++)
      box(
        s * 0.696,
        0.29 + 0.03 * i,
        2.314,
        0.38,
        0.008,
        0.01,
        rubber,
      ).rotation.y = s * 0.14;
    if (!panels.bumper)
      for (let i = 0; i < 4; i++)
        box(
          s * (0.55 + i * 0.094),
          0.611,
          2.303,
          0.085,
          0.119,
          0.034,
          i === 0 ? rev : red,
        ).rotation.z = 0.22;
    for (let m of [silver, black])
      mesh(
        new T.CylinderGeometry(
          m === silver ? 0.077 : 0.061,
          m === silver ? 0.077 : 0.061,
          m === silver ? 0.162 : 0.17,
          24,
        ),
        m,
        s * 0.088,
        0.221,
        2.284,
      ).rotation.x = Math.PI / 2;
    let light = new T.SpotLight(0xfff4dd, 0, 90, 0.43, 0.52, 1.5);
    light.position.set(0.757 * s, 0.63, -2.05);
    light.target.position.set(s * 2, 0, -13);
    body.add(light, light.target);
    lights.push(light);
    for (let z of [-1.33, 1.33]) {
      let pivot = new T.Group(),
        roll = new T.Group();
      root.add(pivot);
      pivot.position.set(0.846 * s, 0.344, z);
      pivot.add(roll);
      wheels.push({ pivot, roll, z });
      wheelData.forEach(([a, b], i) => {
        let g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(a, 3));
        g.setIndex(b);
        g.computeVertexNormals();
        mesh(g, i ? silver : rubber, 0, 0, 0, roll).scale.x = s;
      });
      for (let j = 0; j < 5; j++) {
        let a = j * Math.PI * 0.4;
        for (let b of [-1, 1]) {
          let t = a + b * 0.104;
          box(
            s * 0.135,
            Math.sin(t) * 0.12,
            Math.cos(t) * 0.12,
            0.029,
            0.026,
            0.186,
            silver,
            roll,
          ).rotation.x = -t;
        }
        mesh(
          new T.CylinderGeometry(0.008, 0.008, 0.016, 8),
          gun,
          s * 0.171,
          0.046 * Math.sin(a),
          0.046 * Math.cos(a),
          roll,
        ).rotation.z = Math.PI / 2;
      }
      for (let j = 0; j < 32; j++) {
        let a = (j * Math.PI) / 16;
        for (let radius of [0.138, 0.161])
          mesh(
            new T.CircleGeometry(0.004, 5),
            black,
            s * 0.118,
            radius * Math.sin(a),
            radius * Math.cos(a),
            roll,
          ).rotation.y = Math.PI / 2;
      }
      for (let radius of [0.246, 0.302, 0.317])
        mesh(
          new T.TorusGeometry(radius, 0.0024, 4, 64),
          rubber,
          s * 0.144,
          0,
          0,
          roll,
        ).rotation.y = Math.PI / 2;
      for (let [x, r, m] of [
        [0.105, 0.178, disc],
        [0.154, 0.06, silver],
        [0.17, 0.029, black],
      ] as any)
        mesh(
          new T.CylinderGeometry(r, r, 0.023, 28),
          m,
          x * s,
          0,
          0,
          roll,
        ).rotation.z = Math.PI / 2;
      box(0.119 * s, 0, 0.146, 0.042, 0.161, 0.062, mat(0xe22f14), pivot);
    }
    box(s * 0.394, 0.788, 0.282, 0.471, 0.56, 0.165, black).rotation.x = 0.21;
    box(s * 0.39, 0.97, 0.325, 0.28, 0.198, 0.104, rubber);
  }
  box(0, 0.773, -0.682, 1.566, 0.113, 0.453, black);
  box(0, 0.687, -0.14, 0.28, 0.235, 0.872, rubber);
  for (let a of [-0.68, -0.096, 0.091, 0.66]) {
    mesh(new T.TorusGeometry(0.045, 0.004, 6, 24), silver, a, 0.764, -0.447);
    for (let i = -2; i <= 2; i++)
      box(a, 0.764 + i * 0.013, -0.446, 0.072, 0.005, 0.014, rubber);
  }
  for (let i = 0; i < 6; i++)
    box(0, 0.655 + i * 0.014, -0.33, 0.16, 0.006, 0.007, silver);
  for (let i of [-1, 1]) {
    box(i * 0.122, 0.81, -0.163, 0.006, 0.007, 0.55, silver);
    for (let j = 0; j < 5; j++)
      box(i * 0.392 + j * 0.018, 0.804, 0.199, 0.002, 0.35, 0.013, rubber);
  }
  for (let a of [-1, 1]) {
    for (let j of [-1, 1])
      bead(
        [
          [a * 0.39 + j * 0.187, 0.54, 0.146],
          [a * 0.39 + j * 0.185, 0.79, 0.162],
          [a * 0.39 + j * 0.105, 1.038, 0.246],
        ],
        0.007,
        silver,
      );
    box(a * 0.39, 0.495, -0.018, 0.43, 0.128, 0.536, black);
    box(a * 0.393, 0.732, 0.103, 0.371, 0.42, 0.072, rubber).rotation.x = 0.25;
  }
  mesh(new T.SphereGeometry(0.037, 24, 16), silver, 0, 0.91, -0.168);
  mesh(new T.CylinderGeometry(0.009, 0.013, 0.105), gun, 0, 0.85, -0.168);
  for (let j of [-1, 1]) {
    bead(
      [
        [j * 0.843, 0.742, -1.099],
        [j * 0.746, 0.951, -0.656],
        [j * 0.655, 1.128, -0.262],
      ],
      0.033,
      rubber,
    );
    bead(
      [
        [j * 0.45, 0.822, -0.46],
        [j * 0.595, 0.823, -0.472],
        [j * 0.732, 0.821, -0.516],
      ],
      0.0025,
      gun,
    );
  }
  box(-0.38, 0.857, -0.516, 0.442, 0.214, 0.102, rubber);
  let steering = mesh(
    new T.TorusGeometry(0.164, 0.019, 10, 40),
    black,
    -0.382,
    0.821,
    -0.381,
  );
  steering.rotation.x = -0.34;
  box(0, 0, 0, 0.307, 0.035, 0.024, silver, steering);
  box(0, 0, 0, 0.118, 0.089, 0.056, black, steering);
  const dial =
    typeof document === "undefined" ? null : document.createElement("canvas");
  if (dial) {
    dial.width = 512;
    dial.height = 192;
  }
  let ctx = dial?.getContext("2d"),
    texture = dial ? new T.CanvasTexture(dial) : null;
  if (texture) texture.colorSpace = T.SRGBColorSpace;
  mesh(
    new T.PlaneGeometry(0.372, 0.139),
    new T.MeshBasicMaterial({ map: texture }),
    -0.38,
    0.874,
    -0.442,
  );
  // Batch rigid parts without collapsing steering or animated pivots.
  for (const parent of [body, ...doors, ...wheels.map((w) => w.roll)]) {
    let parts = new Map();
    for (const obj of parent.children) {
      if (
        !obj.isMesh ||
        obj.children.length ||
        obj === steering ||
        obj.material === glass
      )
        continue;
      let a = parts.get(obj.material) || [];
      a.push(obj);
      parts.set(obj.material, a);
    }
    for (const [material, objects] of parts) {
      if (objects.length < 2) continue;
      let geometry = mergeGeometries(
        objects.map((o) => {
          o.updateMatrix();
          let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
          g.deleteAttribute("uv");
          g.applyMatrix4(o.matrix);
          parent.remove(o);
          return g;
        }),
      );
      mesh(geometry, material, 0, 0, 0, parent);
    }
  }
  let lastDial = "";
  return {
    root,
    body,
    lights,
    update(p, speed, rpm, gear, open, on, braking, dt) {
      let i = 0;
      for (let { pivot, z, roll } of wheels) {
        pivot.position.y = 0.344 + (p.contacts?.[i++] ?? 0) - (p.y || 0);
        pivot.rotation.y = z < 0 ? -p.steer : 0;
        roll.rotation.x -= (p.v * dt) / 0.34;
      }
      doors.forEach(
        (d) =>
          (d.rotation.x +=
            ((open ? -1.18 : 0) - d.rotation.x) * Math.min(1, dt * 5)),
      );
      steering.rotation.z = -p.steer * 2.7;
      red.emissive.setHex(braking ? 0xff1910 : on ? 0xb11204 : 0x410500);
      white.emissive.setHex(on ? 0xffffff : 0x393834);
      rev.emissive.setHex(p.v < 0 ? 0xffffff : 0x000000);
      lights.forEach((o) => (o.intensity = on ? 480 : 0));
      let reading = speed + "-" + rpm + "-" + gear;
      if (!ctx || reading === lastDial) return;
      lastDial = reading;
      ctx.fillStyle = "#101317";
      ctx.fillRect(0, 0, 512, 192);
      ctx.fillStyle = "white";
      ctx.font = "bold 75px monospace";
      ctx.textAlign = "center";
      ctx.fillText(speed + "", 256, 121);
      ctx.font = "bold 33px monospace";
      ctx.fillText(gear, 256, 166);
      for (let j of [0, 1]) {
        let x = j ? 413 : 99;
        ctx.lineWidth = 5;
        for (let k = 0; k <= 32; k++) {
          let a = 2.35 + k * 0.147;
          ctx.strokeStyle = k > 26 ? "#ff5936" : "#b0c6d9";
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(a) * 80, 106 + Math.sin(a) * 80);
          ctx.lineTo(
            x + Math.cos(a) * (k % 4 ? 75 : 65),
            106 + Math.sin(a) * (k % 4 ? 75 : 65),
          );
          ctx.stroke();
        }
        let a = 2.35 + 4.7 * (j ? rpm / 9000 : speed / 360);
        ctx.strokeStyle = "#ffae13";
        ctx.beginPath();
        ctx.moveTo(x, 106);
        ctx.lineTo(x + Math.cos(a) * 63, 106 + Math.sin(a) * 63);
        ctx.stroke();
        ctx.font = "bold 19px monospace";
        ctx.fillText(j ? rpm + " RPM" : "KM/H", x, 166);
      }
      ctx.fillStyle = "#ffc200";
      ctx.fillRect(14, 12, rpm / 18, 7);
      texture.needsUpdate = true;
    },
  };
}
