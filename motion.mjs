import { vehicle } from "./car.ts";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { Vector3 } from "three";
const read = (k) => JSON.parse(readFileSync("public/" + k + ".json"));
let car = vehicle(read("wheel"), { ...read("body"), grille: read("grille") });
let hinges = [],
  hubs = [],
  rolls = [];
car.root.traverse((o) => {
  if (o.name.includes("hinge")) hinges.push(o);
  if (o.name.includes("steer")) hubs.push(o);
  if (o.name.includes("rotation")) rolls.push(o);
});
assert.equal(hinges.length, 2);
assert.equal(hubs.length, 2);
assert.equal(rolls.length, 4);
let minEye = Infinity,
  radial = 0;
for (let n = 0; n < 210; n++) {
  const steer = 0.57 * Math.cos((Math.PI * n) / 105),
    contacts = [0.012, -0.012, 0.012, -0.012];
  car.update(
    { steer, contacts, v: 8, y: 0 },
    29,
    1700,
    "1",
    n < 100,
    true,
    false,
    1 / 60,
  );
  car.root.updateMatrixWorld(true);
  for (let hub of hubs) assert(Math.abs(steer + hub.rotation.y) < 0.00001);
  for (let door of hinges) {
    assert(door.rotation.x <= 0 && door.rotation.x >= -1.181);
    if (n === 99) assert(door.rotation.x < -1.17);
    door.traverse((o) => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 4) {
        let v = new Vector3()
          .fromBufferAttribute(p, i)
          .applyMatrix4(o.matrixWorld);
        minEye = Math.min(
          minEye,
          v.distanceTo(new Vector3(-0.38, 1.033, -0.018)),
        );
      }
    });
  }
  for (let r of rolls) {
    for (let m of r.children.filter((o) => o.isMesh)) {
      let p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 5) {
        let v = new Vector3()
          .fromBufferAttribute(p, i)
          .applyMatrix4(m.matrixWorld);
        if (Math.abs(v.x) > 0.96 && v.y > 0.344)
          radial = Math.max(
            radial,
            Math.hypot(v.y - 0.344, v.z - r.parent.position.z),
          );
      }
    }
  }
}
assert(hinges.every((o) => Math.abs(o.rotation.x) < 0.001));
assert(rolls.every((o) => o.rotation.x < -70));
assert(minEye > 0.23 && radial < 0.375);
console.log({ minEye, radial, lipRadius: 0.375 });
