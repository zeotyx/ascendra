import fs from "node:fs";
let dir = process.argv[2] || "../../work/OrbitDrive/WorldData";
let read = (k) =>
  JSON.parse(
    fs.readFileSync(dir + "/" + fs.readdirSync(dir).find((x) => x.includes(k))),
  ).features;
let cities = read("populated")
  .map(({ properties: p }) => [
    p.name,
    p.adm0name,
    p.latitude,
    p.longitude,
    p.pop_max,
    p.nameascii,
  ])
  .sort((a, b) => b[4] - a[4]);
fs.writeFileSync("public/places.json", JSON.stringify(cities));
let grid = {},
  shapes = [];
for (let k of ["land", "lakes", "urban", "rivers"])
  for (let { geometry: g } of read(k)) {
    for (let r of g.type.startsWith("Multi")
      ? g.coordinates
      : [g.coordinates]) {
      let a = k == "rivers" ? [r] : r,
        x = a[0].map((p) => p[0]),
        y = a[0].map((p) => p[1]),
        i = shapes.push([k, a]) - 1;
      for (let u = Math.floor(Math.min(...x)); u <= Math.max(...x); u++)
        for (let v = Math.floor(Math.min(...y)); v <= Math.max(...y); v++)
          (grid[u + "," + v] ??= []).push(i);
    }
  }
fs.writeFileSync(
  "public/geo.json",
  JSON.stringify({ grid, shapes }, (k, v) =>
    typeof v == "number" ? +v.toFixed(5) : v,
  ),
);
