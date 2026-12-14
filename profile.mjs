// CPU-only generation profile. No renderer, GPU synchronization or game simulation.
import { chromium } from "playwright";
import { createServer } from "vite";
const vite = await createServer({
  server: { host: "127.0.0.1", port: 4186 },
  logLevel: "error",
});
await vite.listen();
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  await page.goto(vite.resolvedUrls.local[0] + "THREE-LICENSE.txt");
  const results = await page.evaluate(async () => {
    await (await import("/grove.ts")).prepareGrove();
    await (await import("/civic.ts")).prepareSquare();
    const { world } = await import("/world.ts");
    const { loadCity } = await import("/network.mjs");
    const T = await import("/node_modules/three/build/three.webgpu.js");
    const scene = new T.Scene(),
      out = [];
    for (const [lat, lon] of [
      [50.0755, 14.4142],
      [50.037, 15.779],
    ]) {
      const loc = { lat, lon, city: true };
      await loadCity(loc);
      const times = [];
      let land;
      for (const z of [
        0, -108, -216, -324, -432, -540, -648, -540, -432, -324, -216, -108, 0,
      ]) {
        const start = performance.now();
        land?.dispose();
        land = world(scene, loc, 0, z, false, false, true, false);
        times.push(Math.round(performance.now() - start));
        await new Promise((resolve) => setTimeout(resolve, 30));
      }
      land.dispose();
      const sorted = times.slice(1).sort((a, b) => a - b);
      out.push({
        lat,
        times,
        median: (sorted[5] + sorted[6]) / 2,
        max: sorted.at(-1),
      });
    }
    return out;
  });
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
  await vite.close();
}
