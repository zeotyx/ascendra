import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
let browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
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
        : process.env.AUTO
          ? ["--enable-unsafe-webgpu"]
          : []),
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
try {
  let page = await browser.newPage({
    viewport: {
      width: process.env.FULL ? 1920 : 880,
      height: process.env.FULL ? 1080 : 500,
    },
  });
  if (process.env.POSE)
    await page.addInitScript(
      (p) => (localStorage.pose = JSON.stringify(p)),
      JSON.parse(process.env.POSE),
    );
  if (process.env.ROAD && !process.env.TRIP)
    process.env.TRIP = JSON.stringify({
      name: "Prague",
      country: "Czechia",
      kind: 0,
      lat: 50.0755,
      lon: 14.4142,
      legacy: true,
    });
  if (process.env.TRIP)
    await page.addInitScript(
      (l) => (localStorage.lastTrip = JSON.stringify(l)),
      JSON.parse(process.env.TRIP),
    );
  const verified = [];
  if (process.env.MODEL)
    page.on("response", async (response) => {
      let asset = new URL(response.url()).pathname.slice(1);
      if (!["body.json", "grille.json", "wheel.json"].includes(asset)) return;
      const sha = (b) => createHash("sha256").update(b).digest("hex");
      let digest = sha(await response.body());
      assert.equal(digest, sha(readFileSync("public/" + asset)));
      verified.push(asset);
      console.log(asset, digest);
    });
  await page.route("**/*", (r) =>
    r.request().url().startsWith("http://127.0.0.1:4178/")
      ? process.env.OFFLINE
        ? r.fulfill({
            path:
              (process.env.TEST_DIST || "dist") +
              (new URL(r.request().url()).pathname === "/"
                ? "/index.html"
                : new URL(r.request().url()).pathname),
          })
        : r.continue()
      : r.abort(),
  );
  const renderErrors = [];
  page.on("pageerror", (e) => {
    renderErrors.push(e.message);
    console.log(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") renderErrors.push(m.text());
    if (m.type() != "warning") console.log(m.text().slice(0, 350));
  });
  if (process.env.STRESS)
    await page.addInitScript(
      () => (localStorage.viewPrefs = JSON.stringify({ res: "0.5" })),
    );
  await page.goto(
    "http://127.0.0.1:4178/" +
      (process.env.GPU || process.env.NATIVE || process.env.AUTO ? "" : "?gl"),
  );
  if (process.env.NATIVE)
    console.log(
      await page.evaluate(async () => {
        let a = await navigator.gpu?.requestAdapter();
        return a
          ? [
              a.info.vendor,
              a.info.architecture,
              a.info.description,
              a.info.isFallbackAdapter,
            ]
          : "No adapter";
      }),
    );
  let frame = async (n = 2) =>
    page.evaluate(async (n) => {
      while (n--) await new Promise(requestAnimationFrame);
    }, n);
  let shot = async (n) => {
    await frame();
    await page.screenshot({ path: "../shots/" + n + ".jpg", quality: 92 });
    console.log(
      n,
      await page.evaluate(() => [
        window.telemetry?.speed,
        window.telemetry?.fps,
        window.telemetry?.loc.name,
      ]),
    );
  };
  if (process.env.EXPECT_FALLBACK) {
    await page.waitForURL("**/?gl=1", { timeout: 90000 });
    console.log(
      "Reloaded after WebGPU loss",
      renderErrors.length,
      "prior errors",
    );
    renderErrors.length = 0;
  }
  await page.waitForFunction(() => window.telemetry, null, {
    timeout: process.env.TIMING ? 120000 : 45000,
  });
  if (process.env.TIMING) {
    // Real animation timestamps in the default Prague chase camera.
    const n = Number(process.env.TIMING);
    assert.ok(Number.isInteger(n) && n >= 5);
    const sample = await page.evaluate(async (count) => {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2");
      const info = gl?.getExtension("WEBGL_debug_renderer_info");
      const adapter =
        window.telemetry.backend === "WebGPU"
          ? await navigator.gpu?.requestAdapter()
          : null;
      const next = () => new Promise(requestAnimationFrame);
      for (let i = 0; i < 3; i++) await next();
      let previous = await next(),
        intervals = [],
        submission = [];
      for (let i = 0; i < count; i++) {
        const now = await next();
        intervals.push(now - previous);
        if (window.telemetry.submissionMs)
          submission.push(window.telemetry.submissionMs);
        previous = now;
      }
      const {
        backend,
        loc,
        speed,
        calls,
        triangles,
        textures,
        textureBytes,
        firstSubmission,
      } = window.telemetry;
      const resources = performance.getEntriesByType("resource");
      const slow = [...intervals]
        .sort((a, b) => b - a)
        .slice(0, Math.ceil(count * 0.01));
      const avg = intervals.reduce((a, b) => a + b) / count;
      return {
        backend,
        city: loc.name,
        calls,
        triangles,
        textures,
        textureBytes,
        firstSubmission,
        lastAssetMs: Math.max(...resources.map((v) => v.responseEnd)),
        meanSubmissionMs: submission.length
          ? submission.reduce((sum, v) => sum + v, 0) / submission.length
          : null,
        slowestPercentFps:
          (1000 * slow.length) / slow.reduce((sum, v) => sum + v, 0),
        maxMs: Math.max(...intervals),
        speed,
        width: innerWidth,
        height: innerHeight,
        renderer:
          backend === "WebGPU"
            ? [
                adapter?.info.vendor,
                adapter?.info.architecture,
                adapter?.info.isFallbackAdapter,
              ]
            : info
              ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
              : "unreported",
        intervals,
        avg,
        fps: 1000 / avg,
        heap: performance.memory?.usedJSHeapSize,
      };
    }, n);

    await page.screenshot({
      path: "../shots/" + sample.backend + "-timing.jpg",
      quality: 94,
      timeout: 90000,
    });
    assert.equal(renderErrors.length, 0, renderErrors[0]);
    assert.ok(await page.isHidden("#msg"), "Renderer reported an error");
    if (sample.backend === "WebGPU")
      assert.ok(sample.renderer[0], "Missing adapter");
    console.log(JSON.stringify(sample));
    await browser.close();
    process.exit(0);
  }
  let key = (k) => page.keyboard.press(k);
  if (process.env.STRESS) {
    let read = () => page.evaluate(() => window.telemetry);
    let input = async (k, n) => {
      await page.keyboard.down(k);
      await frame(n);
      await page.keyboard.up(k);
      await frame(2);
      return read();
    };
    let a = await input("w", 7);
    assert(a.speed > 0);
    let b = await input("d", 3);
    assert(b.h > 0);
    let c = await input("Space", 10);
    assert(c.speed < b.speed);
    await key("r");
    let d = await input("s", 6);
    assert(d.v < 0);
    console.log("Motion", a.speed, b.h, c.speed, d.v);
    await key("r");
    await key("m");
    await page.fill("#query", "0,0");
    await page.waitForSelector("#near", { timeout: 15000 });
    assert(await page.isDisabled("#go"));
    console.log(await page.innerText("#near"));
    await page.fill("#query", "90,180");
    await page.fill("#query", "Praha");
    await page.waitForSelector("#go:enabled");
    await page.click("#save");
    await page.reload();
    await page.waitForFunction(() => window.telemetry);
    await key("m");
    assert((await page.innerText("#saved")).includes("Prague"));
    let cdp = await page.context().newCDPSession(page);
    for (let i = 0; i < 20; i++) {
      let k = [2, 3, 1, 0][i % 4];
      await page.locator("#trips button").nth(k).click();
      await page.click("#go");
      await page.waitForFunction((k) => window.telemetry.loc.kind === k, k);
      let t = await read();
      assert.equal(t.speed, 0);
      if (i % 4 === 3) {
        await cdp.send("HeapProfiler.collectGarbage");
        console.log(i + 1, await cdp.send("Runtime.getHeapUsage"));
      }
      await key("m");
    }
    await browser.close();
    process.exit(0);
  }
  if (process.env.CABIN) {
    await frame(40);
    await key("c");
    await frame(process.env.QUICK ? 1 : 12);
    await shot("new-cockpit");
    await page.keyboard.down("w");
    await page.keyboard.down("d");
    await frame(28);
    await shot("new-wheel");
    await browser.close();
    process.exit(0);
  }
  if (process.env.MODEL) {
    const tag = process.env.MODEL;
    const capture = async (name) => {
      await frame(process.env.QUICK ? 1 : 12);
      await shot(tag + "-" + name);
    };
    await page.waitForTimeout(1000);
    await capture("road");
    for (let i = 0; i < 3; i++) await key("c");
    await page.mouse.wheel(0, -195);
    await capture("front");
    await page.mouse.move(600, 485);
    await page.mouse.down();
    await page.mouse.move(322, 453, { steps: process.env.QUICK ? 1 : 10 });
    await capture("side");
    await page.mouse.move(210, 480, { steps: process.env.QUICK ? 1 : 10 });
    await page.mouse.up();
    await capture("rear");
    await key("e");
    await page.waitForTimeout(1250);
    await capture("open");
    await key("e");
    await page.waitForTimeout(1400);
    await page.mouse.move(210, 480);
    await page.mouse.down();
    await page.mouse.move(715, 453, { steps: process.env.QUICK ? 1 : 10 });
    await page.mouse.up();
    await capture("wall");
    assert.equal(verified.length, 3);
    await browser.close();
    process.exit(0);
  }
  if (process.env.CITIES) {
    const cdp = await page.context().newCDPSession(page);
    for (let k of [0, 4, 0]) {
      const label = k === 0 ? "prague" : "pardubice";
      await page.waitForTimeout(1400);
      await frame(20);
      const current = await page.evaluate(() => window.telemetry);
      assert.equal(current.loc.kind, k);
      console.log("position", current.x, current.z, current.h);
      if (process.env.STORM && k === 4) {
        await key("Escape");
        await page.evaluate(() => {
          document.querySelector("#weather").value = "Rain";
          document.querySelector("#hour").value = 23;
          document
            .querySelector("#hour")
            .dispatchEvent(new Event("change", { bubbles: true }));
        });
        await key("Escape");
        await key("l");
        await frame(180);
      }
      await shot("mapped-" + label);
      if (k === 0 && process.env.RETURNED) break;
      await page.keyboard.down("w");
      const run = await page.evaluate(async () => {
        const start = performance.now(),
          p = window.telemetry;
        let last = start,
          t = [],
          peak = 0;
        while (last - start < 3000) {
          await new Promise(requestAnimationFrame);
          const now = performance.now();
          t.push(now - last);
          last = now;
          peak = Math.max(peak, window.telemetry.speed);
        }
        let q = window.telemetry;
        t.sort((a, b) => a - b);
        let low = t.slice(-Math.ceil(t.length / 100));
        return {
          distance: Math.hypot(q.x - p.x, q.z - p.z),
          peak,
          frames: t.length,
          average: (t.length * 1000) / (last - start),
          low: (1000 * low.length) / low.reduce((a, b) => a + b),
          p95: t[Math.floor(0.95 * t.length)],
          max: t.at(-1),
        };
      });
      await page.keyboard.up("w");
      assert(run.distance > 10);
      console.log(label, run, await cdp.send("Runtime.getHeapUsage"));
      await shot("moving-" + label);
      if (process.env.STORM && k === 4) {
        await page.keyboard.down("Space");
        await frame(10);
        await shot("wet-brake");
        await frame(80);
        await page.keyboard.up("Space");
        assert((await page.evaluate(() => telemetry.speed)) < run.peak);
        assert.equal(renderErrors.length, 0);
      }
      await key("r");
      await frame(10);
      if (k === 0) {
        process.env.RETURNED = "1";
        await key("c");
        await frame(8);
        await shot("mapped-cockpit");
        await key("e");
        await page.waitForTimeout(1100);
        await shot("mapped-car");
      }
      await key("m");
      await page
        .locator("#trips button")
        .nth(k === 0 ? 4 : 0)
        .click();
      await page.click("#go");
      await page.waitForFunction((k) => window.telemetry.loc.kind !== k, k, {
        timeout: 60000,
      });
    }
    await browser.close();
    process.exit(0);
  }
  if (process.env.TRAVEL) {
    await page.keyboard.down("w");
    await page.waitForTimeout(1000);
    await frame(7);
    await page.keyboard.up("w");
    assert(await page.evaluate(() => window.telemetry.speed > 0));
    await shot("drive");
    await key("r");
    for (let k of [1, 2, 3, 0]) {
      await key("m");
      await page.locator("#trips button").nth(k).click();
      await page.click("#go");
      await page.waitForFunction((k) => window.telemetry.loc.kind === k, k, {
        timeout: 60000,
      });
      await page.waitForTimeout(1800);
      await shot(["city", "bled", "tokyo", "desert"][k]);
    }
    await browser.close();
    process.exit(0);
  }
  if (process.env.ROAD) {
    await frame(20);
    await page.keyboard.down("w");
    const metrics = await page.evaluate(async () => {
      let start = performance.now(),
        t = start,
        ms = [];
      while (window.telemetry.z > -3000 && t - start < 90000) {
        await new Promise(requestAnimationFrame);
        const n = performance.now();
        ms.push(n - t);
        t = n;
      }
      ms.sort((a, b) => a - b);
      return {
        meters: -window.telemetry.z,
        frames: ms.length,
        seconds: (t - start) / 1000,
        fps: (ms.length * 1000) / (t - start),
        p95: ms[Math.floor(ms.length * 0.95)],
        max: ms.at(-1),
        over50: ms.filter((n) => n > 50).length,
      };
    });
    console.log(metrics);
    assert(metrics.meters >= 3000);
    await page.keyboard.up("w");
    await shot("distance");
    await browser.close();
    process.exit(0);
  }
  if (process.env.BENCH) {
    await frame(process.env.QUICK ? 1 : 12);
    let ms = await page.evaluate(async () => {
      let start = performance.now();
      for (let i = 0; i < 60; i++) await new Promise(requestAnimationFrame);
      return (performance.now() - start) / 60;
    });
    console.log(browser.version(), ms, 1000 / ms);
    await shot(process.env.BASE);
    await browser.close();
    process.exit(0);
  }
  if (process.env.VIEWS) {
    await shot("prague");
    await key("c");
    await shot("cockpit");
    await key("e");
    await frame(3);
    await page.waitForTimeout(1000);
    await shot("car");
    await key("m");
    await frame(6);
    await page.waitForTimeout(1200);
    await shot("earth");
    await browser.close();
    process.exit(0);
  }
  await shot(process.env.BASE || "prague");
  if (process.env.BASE) {
    await browser.close();
    process.exit(0);
  }
  await page.keyboard.down("w");
  await frame(7);
  await page.keyboard.up("w");
  await shot("drive");
  await key("r");
  await key("c");
  await shot("cockpit");
  await key("e");
  await shot("car");
  await key("m");
  await shot("earth");
  for (let i of [1, 2, 3, 0]) {
    await page.locator("#trips button").nth(i).click();
    await page.click("#go");
    await shot(["city", "bled", "tokyo", "desert"][i]);
    await key("m");
  }
  await page.fill("#query", "0,0");
  await page.waitForSelector("#go:disabled");
  await shot("ocean");
  await page.fill("#query", "Praha");
  await page.click("#go");
  await page.click("#info");
  await shot("location");
} finally {
  await browser.close();
}
