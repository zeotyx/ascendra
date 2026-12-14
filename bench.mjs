import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
let browser = await chromium.launch({
  args: [
    ...(process.env.NATIVE
      ? [
          "--enable-unsafe-webgpu",
          "--disable-vulkan-surface",
          "--ignore-gpu-blocklist",
          "--enable-features=Vulkan",
          "--use-angle=vulkan",
          "--disable-features=VulkanFromANGLE,DefaultANGLEVulkan",
        ]
      : process.env.GPU
        ? [
            "--enable-unsafe-webgpu",
            "--use-vulkan=swiftshader",
            "--enable-features=Vulkan",
            "--use-angle=vulkan",
          ]
        : []),
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
import { mkdirSync, writeFileSync } from "node:fs";
const tag = process.argv[2],
  dir = "checks/" + tag,
  base = ".assembly/bench";
mkdirSync(dir, { recursive: true });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = [];
page.on("pageerror", (err) => errors.push(err.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
let bodyDigest;
page.on("response", async (r) => {
  if (r.url().endsWith("/body.json"))
    bodyDigest = createHash("sha256")
      .update(await r.body())
      .digest("hex");
});
page.on("console", (m) => {
  if (m.type() !== "warning") console.log(m.text().slice(0, 600));
});
const { build } = await import("vite");
await build({
  logLevel: "error",
  build: { outDir: base },
  plugins: [
    {
      name: "validation",
      enforce: "pre",
      transform(code, id) {
        if (!id.endsWith("/main.ts")) return;
        return (
          'import {saturation} from "./climate";\n' +
          code
            .replace("antialias: true", "trackTimestamp: true, antialias: true")
            .replace("land.tick?.(paused ? 0 : dt, p);", "land.tick?.(0, p);")
            .replace("slope,\n      );", "0,\n      );")
            .replace(
              "firstSubmission ||=",
              "window.cpu=performance.now()-frameStart;if(renderer.backend.trackTimestamp)renderer.resolveTimestampsAsync().then(t=>window.gpu=t);firstSubmission ||=",
            )
            .replace(
              "  function frame(now) {",
              `window.poseTest=async(kind,hour,rain,view,yaw,elev,distance)=>{
let trip=kind<0?{name:"Šumava",country:"Czechia",kind,lat:49.01,lon:13.58}:{name:featured[kind][0],country:featured[kind][1],lat:featured[kind][2],lon:featured[kind][3],kind}
if(loc.kind!==kind){await loadCity(trip);await loadRegion(kind);spawn(trip)}
if(+$("hour").value!==hour||!!wet!==!!rain){$("hour").value=hour;$("weather").value=rain?"Rain":"Clear";rebuild()}
if(!rain) saturation.value=0;
lights=!!rain;mode=view;az=yaw;pitch=elev;dist=distance;descent=0
}; window.deviceInfo=()=>[backend,renderer.backend.device?.adapterInfo?.vendor,renderer.backend.device?.adapterInfo?.architecture,canvas.width,$('res').value,$('reflect').checked,$('ultra').checked];
function frame(now) {`,
            )
        );
      },
    },
  ],
});
await page.route("**/*", (r) => {
  let p = new URL(r.request().url()).pathname;
  return r.fulfill({ path: base + (p === "/" ? "/index.html" : p) });
});
try {
  await page.goto("http://127.0.0.1:4178/" + (process.env.NATIVE ? "" : "?gl"));
  await page.waitForFunction(() => window.telemetry, null, { timeout: 60000 });
  console.log(await page.evaluate(() => deviceInfo()));
  for (let [name, ...opts] of [
    ["river", 0, 17, 0, 0],
    ["rear", 0, 17, 0, 3, -0.49, 0.24, 5.08],
    ["front", 0, 17, 0, 3, 2.49, 0.29, 5.25],
    ["cabin", 0, 17, 0, 1],
    ["sunset", 0, 19, 0, 0],
    ["square", 4, 17, 0, 0],
    ["rain", 4, 23, 1, 0],
    ["wet", 4, 23, 1, 2],
    ["forest", -1, 17, 0, 0],
    ["lake", 1, 17, 0, 0],
  ]) {
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(name))
      continue;
    await page.evaluate((opts) => poseTest(...opts), opts);
    let data = await page.evaluate(
      async (count) => {
        let times = [],
          cpu = [],
          gpu = [],
          prev;
        for (let i = -165; i <= count; i++) {
          let time = await new Promise(requestAnimationFrame);
          if (i > 0) {
            times.push(time - prev);
            cpu.push(window.cpu);
            gpu.push(window.gpu);
          }
          prev = time;
        }
        return {
          times,
          cpu,
          gpu,
          info: telemetry,
          heap: performance.memory.usedJSHeapSize,
        };
      },
      ["river", "rain", "square"].includes(name) ? 180 : 5,
    );
    writeFileSync(dir + "/" + name + ".json", JSON.stringify(data));
    console.log(
      name,
      data.info.backend,
      data.info.loc.name,
      data.info.calls,
      data.info.triangles,
      data.info.fps,
    );
    await page.screenshot({ path: dir + "/" + name + ".jpg", quality: 94 });
  }
  assert.equal(
    bodyDigest,
    createHash("sha256").update(readFileSync("public/body.json")).digest("hex"),
  );
  console.log("body.json", bodyDigest);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
