import * as T from "three/webgpu";
let tiles = new Map<number, Int16Array>();
async function read(n) {
  const response = await fetch("/relief/" + n + ".bin");
  if (!response.ok) throw new Error("Relief unavailable");
  const data = new Int16Array(await response.arrayBuffer());
  if (data.length !== (n === "world" ? 1024 : 160) ** 2)
    throw new Error("Incomplete elevation data");
  return data;
}
export async function loadRegion(i) {
  if (i >= 0 && i < 4 && !tiles.has(i)) tiles.set(i, await read(i));
}
function sample(a, n, x, y) {
  let i = Math.floor(x),
    j = Math.floor(y),
    k = i + j * n;
  if (i < 0 || j < 0 || j >= n - 1 || i >= n - 1) return null;
  let u = x - i,
    v = y - j;
  return (
    (1 - v) * (a[k] * (1 - u) + a[k + 1] * u) +
    v * (a[k + n] * (1 - u) + a[k + n + 1] * u)
  );
}
export function localRelief(loc, x, z) {
  let a = tiles.get(loc.kind);
  if (!a) return null;
  let m = (40075016.686 * Math.cos((loc.lat * Math.PI) / 180)) / 262144;
  return sample(a, 160, 80 + x / m, 80 + z / m);
}
let planetHeights: Int16Array;
// Coarse biome cue only. The ground collision surface remains independent.
export function regionalElevation(lat, lon) {
  if (!planetHeights) return 0;
  const row =
    512 *
    (1 -
      Math.asinh(Math.tan((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180)) /
        Math.PI);
  return sample(planetHeights, 1024, ((lon + 180) / 360) * 1023, row) ?? 0;
}
export async function globe(planet) {
  let dem = await read("world");
  planetHeights = dem;
  let g = new T.SphereGeometry(1, 768, 384);
  let p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let u = g.attributes.uv.getX(i),
      v = g.attributes.uv.getY(i);
    let row = 512 * (1 - Math.asinh(Math.tan(Math.PI * (v - 0.5))) / Math.PI);
    let h =
      sample(dem, 1024, (u % 1) * 1023, Math.max(0, Math.min(1022, row))) || 0;
    let radius = 1 + Math.max(0, h) / 6378137;
    p.setXYZ(i, p.getX(i) * radius, p.getY(i) * radius, p.getZ(i) * radius);
  }
  g.computeVertexNormals();
  let old = planet.geometry;
  planet.geometry = g;
  old.dispose();
}
