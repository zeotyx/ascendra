import { PNG } from "pngjs";
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
const root = "public/relief";
mkdirSync(root, { recursive: true });
const tile = (z, x, y) => {
  let bytes = execFileSync("curl", [
    "-fsSL",
    "--retry",
    "2",
    "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/" +
      z +
      "/" +
      x +
      "/" +
      y +
      ".png",
  ]);
  let { data } = PNG.sync.read(bytes);
  return Int16Array.from(
    { length: 65536 },
    (_, i) => data[4 * i] * 256 + data[4 * i + 1] - 32768,
  );
};
let grid = new Int16Array(1024 ** 2);
for (let x = 0; x < 4; x++)
  for (let y = 0; y < 4; y++) {
    let a = tile(2, x, y);
    for (let j = 0; j < 256; j++)
      grid.set(
        a.subarray(j * 256, (j + 1) * 256),
        (y * 256 + j) * 1024 + x * 256,
      );
  }
writeFileSync(root + "/world.bin", grid);
for (let [i, [lat, lon]] of [
  [50.0755, 14.4142],
  [46.3636, 14.0938],
  [35.6938, 139.7034],
  [36.998, -110.098],
].entries()) {
  let x = ((lon + 180) / 360) * 1024,
    y = (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) * 512;
  let arr = new Int16Array(160 ** 2),
    tiles = {};
  for (let j = 0; j < 160; j++)
    for (let k = 0; k < 160; k++) {
      let u = Math.floor(x * 256) + k - 80,
        v = Math.floor(y * 256) + j - 80;
      let a = (tiles[(u >> 8) + "," + (v >> 8)] ??= tile(10, u >> 8, v >> 8));
      arr[j * 160 + k] = a[(v % 256) * 256 + (u % 256)];
    }
  writeFileSync(root + "/" + i + ".bin", arr);
  console.log(i, arr[80 * 161]);
}
