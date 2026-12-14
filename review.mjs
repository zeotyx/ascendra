// Advance one real render at a time for repeatable captures on CPU-only machines.
// Synthetic animation timestamps make this unsuitable for performance testing.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: [
    "--enable-unsafe-swiftshader",
    "--no-sandbox",
    "--disable-dev-shm-usage",
  ],
});
try {
  const page = await browser.newPage({ viewport: { width: 880, height: 500 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
    if (m.type() !== "warning") console.log(m.text().slice(0, 200));
  });
  await page.addInitScript(() => {
    let frames = [],
      now = 1000;
    window.requestAnimationFrame = (fn) => frames.push(fn);
    window.advance = (ms) => {
      now += ms;
      for (const fn of frames.splice(0)) fn(now);
    };
  });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.hostname !== "127.0.0.1") return route.abort();
    return route.fulfill({
      path:
        (process.env.TEST_DIST || "dist") +
        (url.pathname === "/" ? "/index.html" : url.pathname),
    });
  });
  await page.goto("http://127.0.0.1:4178/?gl");
  const advance = (ms = 160) => page.evaluate((ms) => window.advance(ms), ms);
  for (let i = 0; i < 200; i++) {
    await advance();
    if (await page.evaluate(() => !!window.telemetry)) break;
    await page.waitForTimeout(100);
  }
  const read = () => page.evaluate(() => window.telemetry);
  assert.equal((await read()).backend, "WebGL2");
  const key = (k) => page.keyboard.press(k);
  const shot = async (name) => {
    await advance();
    await page.screenshot({
      path: "../shots/" + (process.env.TAG || "after") + "-" + name + ".jpg",
      quality: 94,
      timeout: 90000,
    });
    const t = await read();
    console.log(name, t.loc.name, t.mode, t.speed);
  };
  if (!process.env.TOURS) {
    await shot("road");
    await key("c");
    await shot("cockpit");
    await key("c");
    await key("c");
    await page.evaluate(() =>
      document
        .querySelector("body > canvas")
        .dispatchEvent(new WheelEvent("wheel", { deltaY: -195 })),
    );
    await shot("front");
    await page.mouse.move(600, 485);
    await page.mouse.down();
    await page.mouse.move(322, 453);
    await shot("side");
    await page.mouse.move(210, 480);
    await page.mouse.up();
    await shot("rear");
    await key("e");
    for (let i = 0; i < 5; i++) await advance();
    await shot("open");
    await key("e");
    await key("c");
    await key("m");
    await shot("globe");
  } else {
    await key("m");
    await page.fill("#query", "0, 0");
    await page.waitForFunction(
      () => document.querySelector("#go").textContent.includes("Water"),
      null,
      { polling: 100 },
    );
    assert.ok(await page.isDisabled("#go"));
    await shot("ocean");
    // A second selection must supersede the first even during map loading.
    await page.evaluate(() =>
      document.querySelectorAll("#trips button")[4].click(),
    );
  }
  for (const k of process.env.TOURS ? [1, 2, 3, 0] : [4, 0]) {
    await page.evaluate((k) => {
      document.querySelectorAll("#trips button")[k].click();
    }, k);
    await page.waitForFunction(
      () => !document.querySelector("#go").disabled,
      null,
      { polling: 100 },
    );
    await page.evaluate(() => document.querySelector("#go").click());
    for (let j = 0; j < 60 && (await read()).loc.kind !== k; j++) {
      await page.waitForTimeout(100);
      await advance(1600);
    }
    assert.equal((await read()).loc.kind, k);
    await shot(["return", "bled", "tokyo", "valley", "pardubice"][k]);
    await page.keyboard.down("w");
    await advance();
    await advance();
    await page.keyboard.up("w");
    assert.ok((await read()).speed > 0);
    await key("r");
    await advance();
    assert.equal((await read()).speed, 0);
    if (k) await key("m");
  }
  if (process.env.TOURS) {
    await key("Escape");
    for (const [id, res, reflect, ultra] of [
      ["low", "0.5", false, false],
      ["balanced", "0.75", false, false],
      ["maximum", "1.5", true, true],
      ["detail", "1", true, false],
    ]) {
      const prefs = await page.evaluate((id) => {
        document.getElementById(id).click();
        return JSON.parse(localStorage.viewPrefs);
      }, id);
      assert.deepEqual(
        [prefs.res, prefs.reflect, prefs.ultra],
        [res, reflect, ultra],
      );
    }
    await shot("presets");
    await key("Escape");
    await shot("resumed");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
