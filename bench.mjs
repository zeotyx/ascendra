import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
let browser = await chromium.launch({
  args: [
    ...(process.env.NATIVE || process.argv[2]?.endsWith("fallback")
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
if (tag === "profile" || tag === "wet-cost")
  await page.addInitScript(() => {
    window.stages = {};
    window.pipelines = {};
    for (const name of [
      "createShaderModule",
      "createRenderPipeline",
      "createRenderPipelineAsync",
    ]) {
      const original = GPUDevice.prototype[name];
      const sample = (window.pipelines[name] = []);
      GPUDevice.prototype[name] = function (...args) {
        const start = performance.now();
        const result = original.apply(this, args);
        if (result.then)
          result.then(() => sample.push(performance.now() - start));
        else sample.push(performance.now() - start);
        return result;
      };
    }
  });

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
        if (tag.startsWith("civic"))
          code = code.replace(
            "sky.position.copy(cam.position);",
            `
          car.root.visible=!window.view;if(window.view){
            const [x,z,b,f,pitch]=window.view;
            cam.position.set(x-cx,land.height(x,z)+(x===-144?5.3:1.62),z-cz);
            cam.rotation.set(pitch*Math.PI/180,-b*Math.PI/180,0,'YXZ');
            cam.fov=f;cam.updateProjectionMatrix();
            $("hud").style.opacity="0";
          }
          window.lens=[...cam.position.toArray(),cam.fov,cam.rotation.y];
          sky.position.copy(cam.position);`,
          );

        if (tag === "profile" || tag === "wet-cost")
          code = code.replace(
            "let backend =",
            `
          const b=renderer.backend, labels=new Map(),orig=b.beginRender;
          b.beginRender=function(ctx){
            const r=orig.call(this,ctx);
            labels.set(b.getTimestampUID(ctx),[ctx.width,ctx.height,ctx.renderTarget?.texture?.name||"screen"].join("/"));
            return r
          }
          window.track=()=>{
            for(const [id,value] of b.timestampQueryPool.render.timestamps){
              if(!labels.has(id))continue;
              const name=labels.get(id);
              (window.stages[name]??=[]).push(value);
              labels.delete(id)
            }
          }
          let backend =`,
          );
        return (
          'import {saturation} from "./climate";\n' +
          code
            .replace("antialias: true", "trackTimestamp: true, antialias: true")
            .replace("land.tick?.(paused ? 0 : dt, p);", "land.tick?.(0, p);")
            .replace("slope,\n      );", "0,\n      );")
            .replace(
              "firstSubmission ||=",
              "window.cpu=performance.now()-frameStart;if(renderer.backend.trackTimestamp)renderer.resolveTimestampsAsync().then(t=>{window.gpu=t;window.track?.()});firstSubmission ||=",
            )
            .replace(
              "  function frame(now) {",
              `window.poseTest=async(kind,hour,rain,view,yaw,elev,distance)=>{
let trip=kind<0?{name:"Šumava",country:"Czechia",kind,lat:49.01,lon:13.58}:{name:featured[kind][0],country:featured[kind][1],lat:featured[kind][2],lon:featured[kind][3],kind}
if(window.view&&kind===0){trip.dx=-76;trip.dz=-609;await loadCity(trip);await loadRegion(kind);spawn(trip)}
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
  if (tag === "profile" || tag === "wet-cost") {
    if (tag === "wet-cost") await page.evaluate(() => poseTest(4, 23, 1, 0));
    for (const preset of tag === "wet-cost"
      ? ["detail"]
      : ["detail", "maximum", "cinematic"]) {
      if (preset !== "detail")
        await page.evaluate(
          (id) => document.getElementById(id).click(),
          preset,
        );
      const data = await page.evaluate(async () => {
        for (let i = 0; i < 42; i++) await new Promise(requestAnimationFrame);
        window.stages = {};
        for (let i = 0; i < 30; i++) await new Promise(requestAnimationFrame);
        return {
          device: deviceInfo(),
          stages: window.stages,
          pipelines: window.pipelines,
          lens: window.lens,
          info: telemetry,
        };
      });
      console.log(preset, data.device, data.info.fps);
      writeFileSync(dir + "/" + preset + ".json", JSON.stringify(data));
      await page.screenshot({ path: dir + "/" + preset + ".jpg", quality: 90 });
    }
  }
  for (let [name, ...opts] of [
    ["axis", 0, 16, 0, 0],
    ["bridge", 0, 16, 0, 0],
    ["quay", 0, 16, 0, 0],
    ["east", 4, 14, 0, 0],
    ["school", 4, 14, 0, 0],
    ["chase", 4, 14, 0, 0],
    ["park", 4, 14, 0, 0],
    ["night", 4, 23, 1, 0],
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
    if (tag === "profile" || tag === "wet-cost") break;
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(name))
      continue;
    const views = {
      axis: [-86, -647, 165, 48, 3],
      bridge: [-144, -651, 137, 30, 3],
      quay: [-49, -537, 126, 52, 10],
      east: [-3, 13, 6, 36, 6.6],
      school: [-7, 1, 68, 31, 9],
      park: [-69, 22, 68, 38, 5],
    };
    if (tag.startsWith("civic")) {
      if (
        ![
          "axis",
          "bridge",
          "quay",
          "east",
          "school",
          "chase",
          "park",
          "night",
        ].includes(name)
      )
        continue;
      await page.evaluate((v) => (window.view = v), views[name]);
    } else if (
      [
        "axis",
        "bridge",
        "quay",
        "east",
        "school",
        "chase",
        "park",
        "night",
      ].includes(name)
    )
      continue;
    await page.evaluate((opts) => poseTest(...opts), opts);
    let data = await page.evaluate(
      async (count) => {
        let times = [],
          cpu = [],
          gpu = [],
          prev;
        for (let i = -85; i <= count; i++) {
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
          lens: window.lens,
          info: telemetry,
          heap: performance.memory.usedJSHeapSize,
        };
      },
      ["chase", "night", "river", "rain", "square"].includes(name) ? 180 : 5,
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
