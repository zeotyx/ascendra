import test from "node:test";
import assert from "node:assert/strict";
import { step, geo, wrap } from "./drive.mjs";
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
