import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export function vehicle(wheelData, panels) {
  const root = new T.Group(),
    body = new T.Group();
  root.name = "Chassis";
  body.name = "Sprung body";
  root.add(body);
  let paint = new T.MeshPhysicalMaterial({
    color: 0xffba04,
    metalness: 0.21,
    envMapIntensity: 1.55,
    roughness: 0.26,
    clearcoat: 1,
    clearcoatRoughness: 0.062,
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
      color: 0x304550,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      ior: 1.52,
      clearcoat: 1,
      roughness: 0.1,
      metalness: 0.02,
      side: T.DoubleSide,
    }),
    red = mat(0xc41317),
    white = mat(0xdfeaff),
    rev = mat(0xd0cec5, 0.37, 0.17);
  const optics = new T.MeshPhysicalMaterial({
    color: 0xd7e2ee,
    roughness: 0.055,
    ior: 1.51,
    clearcoat: 1,
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const graphite = mat(0x28272a, 0.56, 0.41);
  const polished = mat(0xe4e7ed, 0.98, 0.065);
  function mesh(g, m, x = 0, y = 0, z = 0, parent: T.Object3D = body) {
    let o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    parent.add(o);
    o.castShadow = !m.transparent;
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
  for (let key of [
    "lip",
    "rocker",
    "scoop",
    "pillar",
    "buttress",
    "sail",
    "wing",
    "chin",
    "rear",
  ])
    coach(key, paint);
  for (let key of [
    "wells",
    "duct",
    "wingduct",
    "inlet",
    "throat",
    "lamptrim",
    "scuttle",
    "shut",
    "seam",
  ])
    coach(key, black);
  coach("frame", rubber);
  coach("divider", rubber);
  coach("vent", black);
  coach("jamb", rubber);
  coach("splitter", paint);
  coach("headbed", mat(0x12141a, 0.31, 0.25));
  coach("eyelid", silver);
  coach("optic", lens);
  coach("beam", white);
  coach("headlens", optics);
  coach("cover", optics);
  coach("louvre", mat(0x0e1319, 0.26, 0.32));
  coach("quarter", mat(0x101b26, 0.46, 0.14));
  coach("ruby", red);
  coach("crystal", rev);
  coach("stop", red);
  coach("flute", mat(0x91151c, 0.34, 0.18));
  if (panels.grille) coach("grille", gun);
  box(0, 0.596, 2.288, 0.914, 0.126, 0.017, black);
  box(0, 0.393, 2.269, 0.49, 0.136, 0.013, gun);
  box(0, 0.397, 2.278, 0.438, 0.098, 0.007, mat(0xfaf9ee, 0.18, 0.32));
  if (typeof document !== "undefined") {
    let plate = document.createElement("canvas");
    plate.width = 512;
    plate.height = 116;
    let ctx = plate.getContext("2d");
    ctx.fillStyle = "#ecece7";
    ctx.fillRect(0, 0, 512, 116);
    ctx.fillStyle = "#1a3672";
    ctx.fillRect(0, 0, 42, 116);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 21px sans-serif";
    ctx.fillText("CZ", 6, 103);
    ctx.fillStyle = "#11161b";
    ctx.font = "bold 89px monospace";
    ctx.fillText("OD  0620", 59, 91);
    let number = new T.CanvasTexture(plate);
    number.colorSpace = T.SRGBColorSpace;
    const registration = mesh(
      new T.PlaneGeometry(0.443, 0.102),
      new T.MeshStandardMaterial({ map: number }),
      0,
      0.397,
      2.286,
    );
    const front = registration.clone();
    front.position.set(0, 0.276, -2.302);
    front.rotation.y = Math.PI;
    body.add(front);
  }
  box(-0.199, 0.397, 2.283, 0.031, 0.099, 0.009, mat(0x184887));
  box(0, 0.19, 2.25, 0.601, 0.142, 0.08, black);
  box(0, 0.233, 2.287, 0.475, 0.073, 0.03, black);
  for (let i = -1; i <= 1; i++)
    bead(
      Array.from({ length: 28 }, (_, j) => {
        let f = (j / 27 - 0.5) * 1.9;
        return [0.945 * f, 0.132 + 0.006 * i, -2.319 + 0.215 * f ** 4];
      }),
      0.005,
      gun,
    );
  bead(
    Array.from({ length: 22 }, (_, j) => {
      let f = (j / 21) * 1.25 - 0.625;
      return [
        f,
        0.76 + 0.002 * Math.cos(f * 2),
        2.279 - 0.186 * (f / 0.97) ** 5 * Math.sign(f),
      ];
    }),
    0.004,
    gun,
  );
  panel(
    [
      [-0.85, 0.19, 0.351],
      [0.85, 0.19, 0.351],
      [0.685, 1.131, 0.51],
      [-0.685, 1.131, 0.51],
    ],
    rubber,
  );
  box(0, 0.129, 0, 1.67, 0.055, 4.35, black);
  // Early coupe has a painted central plinth between two corner intakes.
  mesh(
    new RoundedBoxGeometry(0.82, 0.235, 0.102, 4, 0.043),
    paint,
    0,
    0.27,
    -2.241,
  );
  box(0, 0.276, -2.294, 0.481, 0.124, 0.013, graphite);
  if (typeof document === "undefined")
    box(0, 0.276, -2.302, 0.445, 0.102, 0.004, mat(0xfaf9ee));

  box(0, 1.12, 0.14, 1.27, 0.018, 0.73, black);
  panel(
    [
      [-0.65, 1.135, 0.51],
      [0.65, 1.135, 0.51],
      [0.692, 0.837, 1.74],
      [-0.692, 0.837, 1.74],
    ],
    black,
  );
  // Rubber seals run continuously down the sill and rear jamb.
  for (let side of [-1, 1]) {
    bead(
      [
        [side * 0.886, 0.195, -0.886],
        [side * 0.887, 0.186, -0.465],
        [side * 0.888, 0.178, 0.227],
        [side * 0.893, 0.203, 0.372],
        [side * 0.911, 0.394, 0.387],
        [side * 0.927, 0.74, 0.39],
      ],
      0.019,
      rubber,
    );
    bead(
      [
        [side * 0.786, 0.176, -0.773],
        [side * 0.79, 0.171, -0.376],
        [side * 0.79, 0.167, 0.22],
      ],
      0.011,
      silver,
    );
    // Double-walled roof rail.
    bead(
      [
        [side * 0.651, 1.135, -0.265],
        [side * 0.665, 1.165, 0.05],
        [side * 0.666, 1.161, 0.32],
        [side * 0.65, 1.146, 0.52],
      ],
      0.013,
      paint,
    );
    bead(
      [
        [side * 0.96, 0.801, 0.52],
        [side * 0.936, 0.8, 0.68],
        [side * 0.94, 0.822, 0.91],
      ],
      0.012,
      gun,
    );
  }
  let wheels = [],
    doors = [],
    lights = [];
  for (let s of [-1, 1]) {
    let door = new T.Group();
    body.add(door);
    door.name = s < 0 ? "Left hinge" : "Right hinge";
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
      polished,
      0.16 * s,
      0.131,
      0.292,
      door,
    ).scale.set(0.111, 0.043, 0.011);
    bead(
      [
        [s * 0.91, 0.721, -0.877],
        [s * 0.905, 0.708, -1.052],
        [s * 0.853, 0.732, -1.14],
      ],
      0.013,
      rubber,
    );
    for (let k = 0; k < 8; k++) {
      let f = 0.51 + 0.048 * k;
      bead(
        Array.from({ length: 6 }, (_, i) => {
          let y = 0.191 + i * 0.035;
          return [
            s * f * 0.945,
            y,
            -2.294 +
              0.215 * f ** 4 +
              0.038 * Math.sin((Math.PI * (y - 0.127)) / 0.315) -
              0.018,
          ];
        }),
        0.003,
        gun,
      );
    }
    for (let j = 0; j < 7; j++) {
      bead(
        Array.from({ length: 10 }, (_, i) => {
          let f = 0.52 + (0.384 * i) / 9;
          return [
            s * f * 0.97,
            0.261 + j * 0.037,
            2.28 -
              0.186 * f ** 5 +
              0.027 * Math.sin((Math.PI * (0.131 + j * 0.037)) / 0.59) +
              0.013,
          ];
        }),
        0.004,
        rubber,
      );
    }
    // Rolled tip, dark inner sleeve and recessed end cap. The axis points aft.
    const tip = (profile: number[][], material: T.Material) => {
      const curve = profile.map(([r, z]) => new T.Vector2(r, z));
      mesh(
        new T.LatheGeometry(curve, 44),
        material,
        s * 0.085,
        0.221,
        0,
      ).rotation.x = Math.PI / 2;
    };
    tip(
      [
        [0.068, 2.284],
        [0.076, 2.34],
        [0.076, 2.36],
        [0.074, 2.364],
        [0.07, 2.365],
        [0.066, 2.362],
        [0.065, 2.354],
      ],
      silver,
    );
    tip(
      [
        [0.065, 2.354],
        [0.061, 2.334],
        [0.055, 2.296],
      ],
      graphite,
    );
    mesh(new T.CircleGeometry(0.056, 44), black, s * 0.085, 0.221, 2.296);
    let light = new T.SpotLight(0xfff4dd, 0, 90, 0.43, 0.52, 1.5);
    light.position.set(0.757 * s, 0.63, -2.05);
    light.target.position.set(s * 2, 0, -13);
    body.add(light, light.target);
    lights.push(light);
    for (let z of [-1.33, 1.33]) {
      let pivot = new T.Group(),
        roll = new T.Group();
      pivot.name = (s < 0 ? "L" : "R") + (z < 0 ? " front steer" : " rear hub");
      roll.name = "Wheel rotation";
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
      const [rim, indices] = panels.forged;
      const forged = new T.BufferGeometry();
      forged.setAttribute("position", new T.Float32BufferAttribute(rim, 3));
      forged.setIndex(indices);
      forged.computeVertexNormals();
      mesh(forged, silver, 0, 0, 0, roll).scale.x = s;
      for (let j = 0; j < 5; j++) {
        let a = j * Math.PI * 0.4;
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
    mesh(
      new RoundedBoxGeometry(0.471, 0.56, 0.165, 5, 0.082),
      black,
      s * 0.394,
      0.788,
      0.282,
    ).rotation.x = 0.21;
    for (let j of [-1, 1])
      mesh(
        new T.SphereGeometry(1, 22, 12),
        rubber,
        s * 0.394 + j * 0.176,
        0.707,
        0.16,
      ).scale.set(0.059, 0.2, 0.11);
    // A stitched insert follows the tilted seat pad and its lower cushion.
    for (const sign of [-1, 1]) {
      const x = s * 0.393 + sign * 0.124;
      bead(
        [
          [x, 0.548, 0.018],
          [x, 0.714, 0.06],
          [x, 0.912, 0.11],
        ],
        0.0016,
        gun,
      );
      bead(
        [
          [x, 0.56, -0.244],
          [x, 0.561, -0.114],
          [x, 0.561, 0.007],
        ],
        0.0016,
        gun,
      );
    }
    box(s * 0.39, 0.97, 0.325, 0.28, 0.198, 0.104, rubber);
  }
  mesh(
    new RoundedBoxGeometry(1.61, 0.156, 0.506, 5, 0.075),
    rubber,
    0,
    0.736,
    -0.695,
  );
  bead(
    [
      [-0.743, 0.795, -0.593],
      [-0.38, 0.816, -0.543],
      [0, 0.824, -0.561],
      [0.385, 0.811, -0.553],
      [0.747, 0.794, -0.582],
    ],
    0.004,
    gun,
  );
  mesh(
    new RoundedBoxGeometry(0.274, 0.215, 0.846, 5, 0.059),
    rubber,
    0,
    0.58,
    -0.12,
  );
  mesh(
    new RoundedBoxGeometry(0.256, 0.025, 0.338, 3, 0.011),
    gun,
    0,
    0.697,
    -0.18,
  );
  mesh(
    new RoundedBoxGeometry(0.181, 0.013, 0.21, 2, 0.006),
    silver,
    0,
    0.715,
    -0.169,
  );
  for (let k = -2; k <= 2; k++)
    box(k * 0.031, 0.723, -0.169, 0.012, 0.004, 0.161, black);
  box(0, 0.723, -0.169, 0.142, 0.004, 0.014, black);
  for (let a of [-1, 1]) {
    bead(
      [
        [a * 0.13, 0.68, -0.031],
        [a * 0.137, 0.684, -0.332],
        [a * 0.14, 0.735, -0.423],
      ],
      0.004,
      gun,
    );
    for (let k = 0; k < 4; k++)
      box(a * 0.108, 0.716, -0.068 - 0.062 * k, 0.018, 0.019, 0.034, black);
  }
  for (let a of [-0.68, -0.096, 0.091, 0.66]) {
    mesh(new T.TorusGeometry(0.045, 0.004, 6, 24), silver, a, 0.764, -0.447);
    for (let i = -2; i <= 2; i++)
      box(a, 0.764 + i * 0.013, -0.446, 0.072, 0.005, 0.014, rubber);
  }
  for (let i = 0; i < 6; i++)
    box(0, 0.655 + i * 0.014, -0.33, 0.16, 0.006, 0.007, silver);
  for (let i of [-1, 1]) {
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
        0.004,
        gun,
      );
    box(a * 0.39, 0.495, -0.018, 0.43, 0.128, 0.536, black);
    box(a * 0.393, 0.732, 0.103, 0.371, 0.42, 0.072, rubber).rotation.x = 0.25;
  }
  mesh(new T.SphereGeometry(0.033, 24, 16), silver, 0, 0.829, -0.168);
  mesh(new T.CylinderGeometry(0.009, 0.013, 0.105), gun, 0, 0.773, -0.168);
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
  mesh(
    new RoundedBoxGeometry(0.45, 0.235, 0.193, 6, 0.059),
    rubber,
    -0.38,
    0.853,
    -0.545,
  );
  bead(
    [
      [-0.589, 0.821, -0.457],
      [-0.562, 0.93, -0.466],
      [-0.482, 0.961, -0.464],
      [-0.38, 0.972, -0.461],
      [-0.255, 0.965, -0.468],
      [-0.19, 0.924, -0.47],
      [-0.173, 0.821, -0.459],
    ],
    0.013,
    black,
  );
  const leather = mat(0x17181a, 0.045, 0.58),
    brushed = mat(0x6a7075, 0.77, 0.31);
  let steering = mesh(
    new T.TorusGeometry(0.164, 0.017, 16, 72),
    leather,
    -0.382,
    0.77,
    -0.375,
  );
  steering.name = "Steering column";
  steering.rotation.x = -0.31;
  mesh(
    new T.TorusGeometry(0.149, 0.0018, 6, 72),
    mat(0x84613a, 0.1, 0.76),
    0,
    0,
    0.009,
    steering,
  );
  for (let angle of [0, Math.PI, Math.PI * 1.5]) {
    const x = Math.cos(angle),
      y = Math.sin(angle);
    mesh(
      new RoundedBoxGeometry(0.134, 0.039, 0.028, 3, 0.011),
      leather,
      x * 0.104,
      y * 0.104 - 0.01,
      0.003,
      steering,
    ).rotation.z = angle;
    mesh(
      new RoundedBoxGeometry(0.084, 0.017, 0.007, 2, 0.003),
      brushed,
      x * 0.104,
      y * 0.104 - 0.01,
      0.017,
      steering,
    ).rotation.z = angle;
  }
  mesh(
    new T.SphereGeometry(1, 36, 20),
    rubber,
    0,
    -0.004,
    0.011,
    steering,
  ).scale.set(0.083, 0.069, 0.042);
  mesh(
    new T.TorusGeometry(0.036, 0.002, 8, 36),
    brushed,
    0,
    -0.004,
    0.048,
    steering,
  );
  mesh(new T.CircleGeometry(0.033, 36), black, 0, -0.004, 0.052, steering);
  mesh(
    new T.TorusGeometry(0.016, 0.0022, 7, 32),
    mat(0xcfa335, 0.65, 0.3),
    0,
    -0.004,
    0.053,
    steering,
  );
  for (let s of [-1, 1]) {
    mesh(
      new RoundedBoxGeometry(0.029, 0.119, 0.012, 3, 0.005),
      brushed,
      -0.38 + s * 0.146,
      0.821,
      -0.423,
    ).rotation.z = -s * 0.18;
    mesh(
      new T.TorusGeometry(0.059, 0.0036, 8, 56),
      brushed,
      -0.38 + s * 0.103,
      0.87,
      -0.434,
    );
    mesh(
      new T.TorusGeometry(0.055, 0.002, 8, 56),
      black,
      -0.38 + s * 0.103,
      0.87,
      -0.432,
    );
  }
  for (let a of [-0.68, -0.096, 0.091, 0.66]) {
    mesh(new T.CircleGeometry(0.043, 28), black, a, 0.764, -0.434);
    for (let i = -2; i <= 2; i++)
      box(
        a,
        0.764 + i * 0.012,
        -0.432,
        0.074 - 0.004 * i * i,
        0.004,
        0.009,
        brushed,
      );
  }
  const dial =
    typeof document === "undefined" ? null : document.createElement("canvas");
  if (dial) {
    dial.width = 1024;
    dial.height = 384;
  }
  let ctx = dial?.getContext("2d"),
    texture = dial ? new T.CanvasTexture(dial) : null;
  if (texture) texture.colorSpace = T.SRGBColorSpace;
  mesh(
    new T.PlaneGeometry(0.336, 0.126),
    new T.MeshBasicMaterial({ map: texture }),
    -0.38,
    0.877,
    -0.44,
  );
  // Batch rigid parts without collapsing steering or animated pivots.
  for (const parent of [body, ...doors, ...wheels.map((w) => w.roll)]) {
    let parts = new Map();
    for (const obj of parent.children) {
      if (
        !obj.isMesh ||
        obj.children.length ||
        obj === steering ||
        obj.material.transparent ||
        obj.material.map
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
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.fillStyle = "#070b0e";
      ctx.fillRect(0, 0, 512, 192);
      ctx.fillStyle = "white";
      ctx.font = "bold 54px monospace";
      ctx.textAlign = "center";
      ctx.fillText(speed + "", 256, 95);
      ctx.font = "bold 33px monospace";
      ctx.fillText(gear, 256, 151);
      for (let j of [0, 1]) {
        let x = j ? 413 : 99;
        let grad = ctx.createRadialGradient(x, 106, 2, x, 106, 83);
        grad.addColorStop(0, "#343b42");
        grad.addColorStop(1, "#070b0d");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, 106, 82, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = "#f3f1e7";
        ctx.lineWidth = 2;
        for (let k = 0; k <= 32; k++) {
          let a = 2.35 + (k * Math.PI * 1.5) / 32;
          ctx.strokeStyle = k > 26 ? "#ff5936" : "#b0c6d9";
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(a) * 80, 106 + Math.sin(a) * 80);
          ctx.lineTo(
            x + Math.cos(a) * (k % 4 ? 75 : 65),
            106 + Math.sin(a) * (k % 4 ? 75 : 65),
          );
          ctx.stroke();
          if (k % 4 === 0) {
            ctx.font = "bold 13px sans-serif";
            ctx.fillText(
              String((k / 4) * (j ? 1 : 45)),
              x + Math.cos(a) * 52,
              111 + Math.sin(a) * 52,
            );
          }
        }
        let a = 2.35 + 4.7 * (j ? Math.min(1, rpm / 8000) : speed / 360);
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#ffad19";
        ctx.beginPath();
        ctx.moveTo(x, 106);
        ctx.lineTo(x + Math.cos(a) * 63, 106 + Math.sin(a) * 63);
        ctx.stroke();
        ctx.font = "bold 14px monospace";
        ctx.fillText(j ? rpm + " RPM" : "KM/H", x, 164);
        ctx.beginPath();
        ctx.arc(x, 106, 7, 0, Math.PI * 2);
        ctx.fillStyle = "#afb2b4";
        ctx.fill();
      }
      ctx.fillStyle = "#ffc200";
      ctx.fillRect(198, 23, Math.min(115, rpm / 70), 4);
      texture.needsUpdate = true;
    },
  };
}
