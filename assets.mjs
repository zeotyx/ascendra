import { execFileSync as exec } from "node:child_process";
const get = (url, ...args) =>
  exec("curl", ["-fsSL", "--retry", "2", "-A", "OrbitDrive", url, ...args], {
    maxBuffer: 8000000,
  });
for (const [alias, id] of Object.entries({
  road: "asphalt_04",
  pave: "cobblestone_pavement",
  plaster: "white_plaster_02",
  roof: "clay_roof_tiles_02",
})) {
  const files = JSON.parse(get("https://api.polyhaven.com/files/" + id));
  for (let [kind, key] of Object.entries({
    diff: "Diffuse",
    normal: "nor_gl",
    arm: "arm",
  })) {
    let src =
      files[key][kind === "diff" && alias === "road" ? "2k" : "1k"].jpg.url;
    console.log(src);
    get(src, "-o", "public/pbr/" + alias + "-" + kind + ".jpg");
  }
}
get(
  "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/venice_sunset_1k.hdr",
  "-o",
  "public/pbr/sky.hdr",
);
