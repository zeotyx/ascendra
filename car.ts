import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export function vehicle(wheelData, panels) {
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  let paint = new T.MeshPhysicalMaterial({
    color: 0xffbf02,
    metalness: 0.31,
    envMapIntensity: 1.55,
    roughness: 0.205,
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
      opacity: 0.49,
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
  for(let key of ["lip","rocker","scoop","pillar","buttress","sail","wing","chin","rear"])coach(key,paint)
  for(let key of ["wells","duct","wingduct","inlet","throat","lamptrim","scuttle","shut","seam"])coach(key,black)
  coach("frame",rubber);coach("divider",rubber);coach("vent",black);coach("jamb",rubber);coach("splitter",paint)
  coach("headbed",mat(0x12141a,.31,.25));coach("eyelid",silver);coach("optic",lens);coach("beam",white)
  coach("headlens",glass)
  coach("louvre",mat(0x161b22,.46,.24))
  coach("quarter",mat(0x1b2531,.32,.1))
  coach("ruby",red);coach("crystal",rev);coach("stop",red)
  coach("flute",mat(0x91151c,.34,.18))
  if(panels.grille)coach("grille",gun)
  box(0,.596,2.288,.914,.126,.017,black)
  box(0,.393,2.306,.49,.136,.013,gun)
  box(0,.397,2.315,.438,.098,.007,mat(0xfaf9ee,.18,.32))
  if(typeof document!=="undefined"){
    let plate=document.createElement("canvas");plate.width=512;plate.height=116
    let ctx=plate.getContext("2d");ctx.fillStyle="#ecece7";ctx.fillRect(0,0,512,116)
    ctx.fillStyle="#1a3672";ctx.fillRect(0,0,42,116)
    ctx.fillStyle="#fff";ctx.font="bold 21px sans-serif";ctx.fillText("CZ",6,103)
    ctx.fillStyle="#11161b";ctx.font="bold 89px monospace";ctx.fillText("OD  0620",59,91)
    let number=new T.CanvasTexture(plate);number.colorSpace=T.SRGBColorSpace
    mesh(new T.PlaneGeometry(.443,.102),new T.MeshStandardMaterial({map:number}),0,.397,2.323)
  }
  box(-.199,.397,2.32,.031,.099,.009,mat(0x184887))
  box(0,.19,2.25,.601,.142,.08,black)
  box(0,.233,2.287,.475,.073,.03,black)
  for(let i=-1;i<=1;i++)bead(Array.from({length:28},(_,j)=>{
   let f=(j/27-.5)*1.9;return [.945*f,.132+.006*i,-2.319+.255*f**4]
  }),.005,gun)
  bead(Array.from({length:22},(_,j)=>{let f=j/21*1.25-.625;return [f,.76+.002*Math.cos(f*2),2.279-.224*(f/.97)**5*Math.sign(f)]}),.004,gun)
  panel([[-.85,.19,.351],[.85,.19,.351],[.685,1.131,.51],[-.685,1.131,.51]],rubber)
  box(0,.129,0,1.67,.055,4.35,black)
  box(0,.267,-2.283,.839,.205,.034,black)
  for(let j=-19;j<=19;j++)box(j*.021,.267,-2.302,.004,.191,.006,gun)


  box(0,1.12,.14,1.27,.018,.73,black)
  panel([[-.65,1.135,.51],[.65,1.135,.51],[.692,.837,1.74],[-.692,.837,1.74]],black)
  // Formed bucket backs terminate under the headrest.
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
    bead([ [s*.91,.721,-.877],[s*.905,.708,-1.052],[s*.853,.732,-1.14]],.013,rubber)
    for(let k=0;k<8;k++){
      let f=.51+.048*k
      bead(Array.from({length:6},(_,i)=>{let y=.191+i*.035;return [s*f*.945,y,-2.294+.255*f**4+.038*Math.sin(Math.PI*(y-.127)/.315)-.018]}),.003,gun)
    }
    for(let j=0;j<7;j++){
      bead(Array.from({length:10},(_,i)=>{let f=.52+.384*i/9;return [s*f*.97,.261+j*.037,2.28-.213*f**5+.027*Math.sin(Math.PI*(.131+j*.037)/.59)+.013]}),.004,rubber)
    }
    mesh(new T.TorusGeometry(.071,.008,12,44),silver,s*.088,.221,2.366)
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
      const [rim,indices]=panels.forged
      const forged=new T.BufferGeometry()
      forged.setAttribute("position",new T.Float32BufferAttribute(rim,3));forged.setIndex(indices);forged.computeVertexNormals()
      mesh(forged,silver,0,0,0,roll).scale.x=s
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
    mesh(new RoundedBoxGeometry(.471,.56,.165,5,.082),black,s*.394,.788,.282).rotation.x=.21;
    for(let j of [-1,1])mesh(new T.SphereGeometry(1,22,12),rubber,s*.394+j*.176,.707,.16).scale.set(.059,.20,.11)
    box(s * 0.39, 0.97, 0.325, 0.28, 0.198, 0.104, rubber);
  }
  mesh(new RoundedBoxGeometry(1.61,.156,.506,5,.075),rubber,0,.736,-.695)
  bead([[-.743,.795,-.593],[-.38,.816,-.543],[0,.824,-.561],[.385,.811,-.553],[.747,.794,-.582]],.004,gun)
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
  mesh(new RoundedBoxGeometry(.45,.235,.193,6,.059),rubber,-.38,.853,-.545)
  bead([[-.589,.821,-.457],[-.562,.93,-.466],[-.482,.961,-.464],[-.38,.972,-.461],[-.255,.965,-.468],[-.19,.924,-.47],[-.173,.821,-.459]],.013,black)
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
        obj.material === glass || obj.material.map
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
