import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import fs from "node:fs/promises";
import assert from "node:assert/strict";
const bytes = await fs.readFile("Waterfront.glb");
const gltf = await new GLTFLoader().parseAsync(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  "",
);
let triangles = 0,
  paint = 0,
  glass = 0,
  hinges = 0,
  hubs = 0;
gltf.scene.traverse((o) => {
  if (o.name.includes("hinge")) hinges++;
  if (o.name.includes("steer")) hubs++;
  if (!o.isMesh) return;
  const { position, normal } = o.geometry.attributes;
  assert.equal(position.count, normal.count);
  for (let i = 0; i < normal.count; i++) {
    const len = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i));
    assert.ok(
      Number.isFinite(len) && Math.abs(len - 1) < 0.001,
      o.name + " bad normal " + len,
    );
  }
  assert.ok(o.material.isMeshStandardMaterial);
  if (o.material.clearcoat > 0 && o.material.opacity === 1) paint++;
  if (o.material.opacity < 1) glass++;
  triangles += (o.geometry.index?.count ?? position.count) / 3;
});
console.log({ triangles, paint, glass, hinges, hubs });
assert.equal(triangles, 191806);
assert.equal(hinges, 2);
assert.equal(hubs, 2);
assert.ok(paint && glass);
