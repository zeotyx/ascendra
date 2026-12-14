import test from "node:test";
import assert from "node:assert/strict";
import { step, geo, wrap, driveline } from "./drive.mjs";
import fs from "node:fs";
const car = () => ({ x: 0, z: 0, h: 0, v: 0, slip: 0, steer: 0 });
function run(p, n, g, t = 0, valid = () => true) {
  for (let i = 0; i < n; i++) step(p, g, t, false, 1, 1 / 120, valid);
}
test("geographic offsets and date line", () => {
  let [y, x] = geo(50, 179.999, 300, -30);
  assert.ok(x < 0);
  let [a, b] = geo(y, x, -300, 30);
  assert.ok(Math.abs(a - 50) + Math.abs(b - 179.999) < 0.000001);
  assert.equal(wrap(181), -179);
  assert.ok(geo(90, 0, 1, -1).every(Number.isFinite));
});
test("rest, acceleration, braking and reverse", () => {
  let p = car();
  run(p, 120, 0);
  assert.equal(p.z, 0);
  run(p, 240, 1);
  assert.ok(p.z < -15);
  let v = p.v;
  run(p, 80, -1);
  assert.ok(p.v < v && p.v > 0);
  run(p, 300, -1);
  assert.ok(p.v < 0);
});
test("steering and rejection of off-road positions", () => {
  let p = car();
  run(p, 160, 1, 0.65);
  assert.ok(p.x > 0 && p.h > 0);
  run(p, 400, 1, 0, (x) => x < 6);
  assert.ok(p.x <= 6);
});
test("places", () =>
  assert.equal(JSON.parse(fs.readFileSync("public/places.json")).length, 7342));
test("worker masks inland, ocean, lake and polar positions", async () => {
  let data = JSON.parse(fs.readFileSync("public/geo.json")),
    out;
  let send = new Function(
    "fetch",
    "postMessage",
    "let onmessage;" + fs.readFileSync("geo.js") + ";return onmessage",
  )(
    async () => ({ json: () => data }),
    (a) => (out = a[1]),
  );
  for (let [lat, lon, ok] of [
    [50.0755, 14.4142, true],
    [0, 0, false],
    [90, 0, false],
    [47.7, -87.5, false],
  ]) {
    await send({ data: [1, lat, lon] });
    assert.equal(!!out.land && !out.lakes, ok);
  }
});
import { surface, suspension } from "./surface.mjs";
test("Prague 3.8 km loop includes two bridges and intersections", () => {
  const m = surface({ kind: 0 });
  for (let z = -1754; z <= -58; z += 0.5)
    for (let x of [2.6, -214.6]) assert.ok(m.clear(x, z, 0));
  for (let z of [-1754, -58])
    for (let x = -214.6; x < 2.6; x += 0.5)
      assert.ok(m.clear(x, z, Math.PI / 2));
  assert(!m.clear(-45, 0, Math.PI / 2));
});
test("spawn clearance and suspension at tile boundaries", () => {
  for (let kind of [0, 1, 2, 3, -1]) {
    let m = surface({ kind }),
      p = car();
    p.x = kind === 2 ? -2.62 : 2.6;
    assert(m.clear(p.x, 0, 0));
    for (let z = -3900; z <= 3900; z += 300) {
      assert.equal(m.height(2.6, z + 150), m.height(2.6, z + 300 - 150));
      p.z = z;
      for (let i = 0; i < 120; i++) suspension(p, m.height, 1 / 120, 0);
      assert(Math.abs(p.y - m.height(p.x, z)) < 0.01);
      assert(p.contacts.every(Number.isFinite));
    }
  }
});
test("fixed steps drive 3 km crossing successive local origins", () => {
  let m = surface({ kind: 0 }),
    p = car();
  p.x = 2.6;
  for (let n = 0; n < 6000; n++) step(p, 1, 0, false, 1, 1 / 120, m.clear);
  assert(p.z < -3000);
  assert.equal(p.x, 2.6);
});
test("coachwork mesh indices, panels and dimensions", () => {
  const model = JSON.parse(fs.readFileSync("public/body.json"));
  for (let k of ["door1", "door-1", "windshield", "roof", "nose", "tail"]) {
    let [a, b] = model[k];
    assert(a.every(Number.isFinite));
    assert(b.every((i) => i >= 0 && i < a.length / 3));
    assert.equal(b.length % 3, 0);
  }
  let z = (a) => a.filter((_, i) => i % 3 === 2);
  let length = Math.max(...z(model.tail[0])) - Math.min(...z(model.nose[0]));
  assert(length > 4.5 && length < 4.6);
});
test("relief files include elevations in signed metres", () => {
  for (let [n, elevation] of [200, 475, 51, 1608].entries()) {
    let data = fs.readFileSync("public/relief/" + n + ".bin");
    assert.equal(data.length, 51200);
    assert.equal(data.readInt16LE(2 * 80 * 161), elevation);
  }
  assert.equal(fs.statSync("public/relief/world.bin").size, 2097152);
});

import { network, resolveCity } from "./network.mjs";
for (let [id, name, count] of [
  [0, "Prague", 6371],
  [4, "Pardubice", 5142],
]) {
  test(name + " map, roof, street clearance, local grade and driving", () => {
    let base = "public/maps/" + id;
    let data = JSON.parse(fs.readFileSync(base + ".json"));
    let dem = new Int16Array(fs.readFileSync(base + ".bin").buffer);
    let roofs = JSON.parse(fs.readFileSync(base + "-roofs.json"));
    assert.equal(data.b.length, count);
    assert.equal(roofs.length, count);
    assert(roofs.every((r) => r.length % 9 === 0 && r.every(Number.isFinite)));
    assert.equal(dem.length, 181 ** 2);
    assert(data.r.length > 1900 && data.w.length && data.g.length > 900);
    assert.equal(data.tram.length > 0, id === 0);
    let n = network(data, dem);
    let p = { ...car(), ...n.spawn() },
      start = { ...p };
    assert(n.clear(p.x, p.z, p.h) && n.clearance(p.x, p.z, 2.9));
    assert(Number.isFinite(p.y));
    for (let i = 0; i < 300; i++) step(p, 1, 0, false, 1, 1 / 120, n.clear);
    assert(Math.hypot(p.x - start.x, p.z - start.z) > 12);
    assert(n.clear(p.x, p.z, p.h));
    for (let x of [-1200, 0, 1200])
      for (let z of [-1150, 0, 1150]) {
        let q = n.spawn(x, z);
        assert(n.clear(q.x, q.z, q.h));
        assert(Math.abs(n.height(q.x, q.z) - q.y) < 1e-6);
      }
    let pin = { lat: data.lat + 0.002, lon: data.lon + 0.001 };
    assert.equal(resolveCity(pin), id);
    assert(Math.abs(pin.dz + 222) < 1);
  });
}
test("DCC exported fascia geometry", () => {
  const data = JSON.parse(fs.readFileSync("public/fascia.json"));
  let count = 0;
  for (let [a, b] of Object.values(data)) {
    assert(
      a.every(Number.isFinite) && b.every((i) => i >= 0 && i < a.length / 3),
    );
    count += b.length / 3;
  }
  assert.equal(count, 4608);
});
test("surfaced car has valid moving and rigid patches", () => {
  const car = JSON.parse(fs.readFileSync("public/body.json"));
  for (const key of [
    "lip",
    "forged",
    "quarter",
    "sail",
    "door1",
    "door-1",
    "splitter",
    "louvre",
    "lamptrim",
    "ruby",
    "optic",
  ])
    assert(car[key]);
  for (const [a, b] of Object.values(car)) {
    assert.equal(a.length % 3, 0);
    assert.equal(b.length % 3, 0);
    assert(a.every(Number.isFinite));
    assert(b.every((i) => Number.isInteger(i) && i >= 0 && i < a.length / 3));
  }
});

test("six gears, bounded revs and level-road launch", () => {
  const p = car(),
    gears = new Set();
  let launch = 0;
  for (let i = 1; i <= 6000; i++) {
    run(p, 1, 1);
    const { gear, rpm } = driveline(p);
    if (gear !== "N") gears.add(gear);
    assert.ok(rpm >= 870 && rpm <= 8200);
    if (!launch && p.v * 3.6 >= 100) launch = i / 120;
  }
  assert.deepEqual([...gears], [1, 2, 3, 4, 5, 6]);
  assert.ok(launch > 3.4 && launch < 4.6, String(launch));
  assert.ok(p.v * 3.6 > 300 && p.v <= 91);
});
test("wet stopping distance and combined braking while turning", () => {
  const stop = (grip, turn) => {
    const p = { ...car(), v: 100 / 3.6 };
    for (let i = 0; p.v > 0 && i < 900; i++)
      step(p, -1, turn, false, grip, 1 / 120, () => true);
    assert.equal(p.v, 0);
    return p;
  };
  const dry = stop(1, 0),
    wet = stop(0.77, 0),
    curve = stop(1, 1);
  assert.ok(-dry.z > 31 && -dry.z < 39);
  assert.ok(-wet.z > -dry.z * 1.2);
  assert.ok(curve.h > 0.1 && curve.x > 0);
});
test("high speed sweep rejects a thin barrier and permits backing out", () => {
  const p = { ...car(), v: 90 };
  step(p, 1, 0, false, 1, 1 / 120, (x, z) => z > -0.3 || z < -0.61);
  assert.equal(p.z, 0);
  assert.ok(p.v < 0);
  run(p, 30, -1);
  assert.ok(p.z > 0);
  assert.equal(driveline(p).gear, "R");
});
test("handbrake holds a stationary car on a grade", () => {
  const p = car();
  for (let i = 0; i < 240; i++)
    step(p, 0, 0, true, 1, 1 / 120, () => true, 0.12);
  assert.equal(p.v, 0);
  assert.equal(p.z, 0);
});

test("mapped lane offset uses north-up bearings", async () => {
  const { laneOffset } = await import("./network.mjs");
  const pin = { dx: 10, dz: -5 };
  assert.deepEqual(laneOffset(pin, { x: 10, z: -35 }), {
    metres: 30,
    bearing: 0,
  });
  assert.deepEqual(laneOffset(pin, { x: -20, z: -5 }), {
    metres: 30,
    bearing: 270,
  });
});
test("duplicate city loads share work and allow retry after corrupt elevation", async (t) => {
  const { loadCity, cityFor } = await import("./network.mjs");
  const loc = { lat: 50.037, lon: 15.779 };
  let invalid = true,
    requests = 0;
  t.mock.method(globalThis, "fetch", async (path) => {
    requests++;
    return new Response(
      invalid && path.endsWith(".bin")
        ? new Uint8Array(2)
        : fs.readFileSync("public" + path),
    );
  });
  await assert.rejects(loadCity(loc), /Incomplete city data/);
  assert.equal(cityFor(loc), undefined);
  invalid = false;
  const other = { ...loc };
  await Promise.all([loadCity(loc), loadCity(other)]);
  assert.equal(requests, 6);
  assert.ok(cityFor(loc).spawn());
  assert.equal(cityFor(other), cityFor(loc));
});

test("traffic keeps position and paint across an origin shift and queues behind the driver", async () => {
  const { traffic } = await import("./traffic.ts");
  const { Group, Matrix4, Color } = await import("three/webgpu");
  const net = {
    data: {
      r: [
        [
          6,
          true,
          [
            [0, 0],
            [0, -220],
          ],
        ],
      ],
    },
    valid: () => true,
    clearance: () => false,
    height: () => 0,
  };
  const group = new Group(),
    driver = { x: 0, z: -25 };
  const first = traffic(net, group, 0, 0);
  for (let i = 0; i < 600; i++) first(1 / 60, driver);
  const read = (group) => {
    const m = new Matrix4(),
      c = new Color();
    group.children[0].getMatrixAt(0, m);
    group.children[0].getColorAt(0, c);
    return { z: m.elements[14], color: c.getHex() };
  };
  const start = read(group);
  assert.ok(start.z < -19 && start.z > -20.2);
  const next = new Group();
  traffic(net, next, 0, -108)(0, driver);
  const end = read(next);
  assert.ok(Math.abs(start.z - (end.z - 108)) < 0.01);
  assert.equal(start.color, end.color);
  assert.equal(next.children[0].geometry, group.children[0].geometry);
});

test("Czech labels match spawn headings and search stays within the extract", async () => {
  const { streetIndex } = await import("./streets.mjs");
  for (const [id, city, street] of [
    [0, "Prague", "Masarykovo nábřeží"],
    [4, "Pardubice", "Smetanovo náměstí"],
  ]) {
    const file = (ext) => fs.readFileSync("public/maps/" + id + ext);
    const data = JSON.parse(file(".json"));
    const n = network(data, new Int16Array(file(".bin").buffer));
    const index = streetIndex(
      JSON.parse(file("-streets.json")),
      data.lat,
      data.lon,
      city,
    );
    const p = n.spawn();
    assert.equal(index.nearby(p.x, p.z, p.h), street);
    assert.equal(index.nearby(9999, -9999, p.h), "");
    assert.ok(index.options.length > 180);
    for (const [name, region, lat, lon] of index.options) {
      assert.equal(region, city);
      assert.ok(name);
      assert.equal(resolveCity({ lat, lon }), id);
    }
    for (const dx of [-1640, 1640])
      for (const dz of [-1640, 1640]) {
        const q = n.spawn(dx, dz);
        assert.ok(n.clear(q.x, q.z, q.h));
      }
  }
});

test("Prague tram holds for the driver, tracks the grade and survives recentering", async () => {
  const { tram } = await import("./tram.ts");
  const { Group } = await import("three/webgpu");
  const net = {
    data: JSON.parse(fs.readFileSync("public/maps/0.json")),
    height: (x, z) => z * 0.025,
  };
  const group = new Group(),
    move = tram(net, group, 0, 0);
  const far = { x: 150, z: 0 };
  const start = move(0, far);
  for (let i = 0; i < 30; i++) move(1 / 30, { x: start.x - 1, z: start.z + 6 });
  assert.equal(move(0, far).distanceTo(start), 0);
  for (let i = 0; i < 30; i++) move(1 / 30, far);
  const end = move(0, far);
  assert.ok(Math.abs(start.distanceTo(end) - 8) < 0.001);
  const next = new Group();
  const after = tram(net, next, 0, -108);
  assert.equal(after(0, far).distanceTo(end), 0);
  assert.equal(next.children[0].position.z, end.z + 108);
  assert.equal(next.children[0].position.y, net.height(end.x, end.z));
  const points = Array.from({ length: 1400 }, () => after(0.1, far).z);
  assert.ok(Math.max(...points) > 215 && Math.min(...points) < -180);
  assert.equal(tram({ data: { lon: 15.779 } }, next, 0, 0), undefined);
});

test("baked crown layers, fir views and stem attributes are complete", () => {
  for (const [prefix, count] of [
    ["layer", 9],
    ["fir", 4],
  ]) {
    for (let i = 0; i < count; i++) {
      const bytes = fs.readFileSync("public/trees/" + prefix + i + ".webp");
      assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
      assert.equal(bytes.readUInt32LE(4) + 8, bytes.length);
    }
  }
  const stem = JSON.parse(fs.readFileSync("public/trees/stem.json"));
  assert.equal(stem.length, 1471 * 3 * 8);
  assert.ok(stem.every(Number.isFinite));
  for (let i = 0; i < stem.length; i += 8)
    assert.ok(
      Math.abs(Math.hypot(stem[i + 3], stem[i + 4], stem[i + 5]) - 1) < 0.001,
    );
});
