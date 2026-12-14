import { vehicle } from "./car.ts";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { Vector3 } from "three";
const load = (n) => JSON.parse(readFileSync("public/" + n + ".json"));
const car = vehicle(load("wheel"), { ...load("body"), grille: load("grille") });
const result = [];
car.root.updateMatrixWorld(true);
const vec = (v) => [v.x, v.z, v.y];
function walk(o, parent) {
  let next = parent;
  if (o.isGroup || o.isMesh) {
    const center = o.getWorldPosition(new Vector3());
    next = result.length;
    const a = { parent, pos: vec(center), label: o.name || "mount" };
    result.push(a);
    if (o.isMesh) {
      let g = o.geometry.clone().applyMatrix4(o.matrixWorld);
      const p = g.attributes.position;
      let points = [],
        idx = [],
        lookup = new Map();
      for (let i = 0; i < p.count; i++) {
        let v = vec(new Vector3().fromBufferAttribute(p, i).sub(center)).map(
            (n) => Number(n.toFixed(7)),
          ),
          key = v.join(",");
        if (!lookup.has(key)) {
          lookup.set(key, lookup.size);
          points.push(v);
        }
        idx.push(lookup.get(key));
      }
      let t = g.index ? Array.from(g.index.array, (i) => idx[i]) : idx,
        tri = [];
      const positive = o.matrixWorld.determinant() > 0;
      for (let i = 0; i < t.length; i += 3) {
        let f = [t[i], t[i + 1], t[i + 2]];
        if (positive) f.reverse();
        if (new Set(f).size === 3) tri.push(f);
      }
      let m = o.material;
      Object.assign(a, {
        points,
        tri,
        color: m.color.toArray(),
        alpha: m.opacity,
        rough: m.roughness ?? 0.44,
        metal: m.metalness ?? 0,
        coat: m.clearcoat ?? 0,
      });
    }
  }
  for (let child of o.children) walk(child, next);
}
walk(car.root, -1);
mkdirSync("../../work/surf", { recursive: true });
writeFileSync("../../work/surf/assembly.json", JSON.stringify(result));
console.log(
  result.length,
  result.reduce((sum, o) => sum + (o.tri?.length || 0), 0),
);
