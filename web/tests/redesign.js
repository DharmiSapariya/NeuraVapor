import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const base = process.env.SITE_URL || "http://127.0.0.1:4193/";
const dir = "../docs/redesign/";
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (
      /^https?:/.test(r.url()) &&
      new URL(r.url()).origin !== new URL(base).origin
    )
      errors.push(r.url());
  });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    window.contexts = new Set();
    HTMLCanvasElement.prototype.getContext = function (...args) {
      const r = original.apply(this, args);
      if (args[0] === "webgl2" && r) window.contexts.add(r);
      return r;
    };
  });
  await page.goto(base);
  await page.waitForSelector(".viewport canvas");
  await page.keyboard.press("Tab");
  assert.equal(
    await page.evaluate(() => document.activeElement.textContent),
    "Skip the story",
  );
  await page.keyboard.press("Tab");
  await page.evaluate(() => document.activeElement.blur());
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [1280, 720],
    [1280, 600],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    for (let i = 0; i < (height === 600 || width === 1920 ? 1 : 7); i++) {
      await page
        .locator("article")
        .nth(i)
        .evaluate((e) => e.scrollIntoView({ block: "start" }));
      await page.waitForTimeout(470);
      const result = await page.evaluate(() => [
        document.querySelector(".story").dataset.chapter,
        document.body.scrollWidth,
        window.contexts.size,
      ]);
      console.log(width, height, i, result);
      await page.screenshot({
        path: dir + width + "x" + height + "-" + i + ".jpg",
        quality: 86,
      });
      if (+result[0] !== i || result[1] > width || result[2] !== 1)
        errors.push([width, height, i, result]);
    }
  }
  for (const hash of [
    "bench",
    "rig/R06",
    "runs?sample=clean",
    "hall?pump=off",
    "about",
  ]) {
    await page.evaluate((h) => (location.hash = h), hash);
    await page.waitForTimeout(600);
    assert.equal(await page.evaluate(() => window.contexts.size), 1);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
