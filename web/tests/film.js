import { chromium } from "playwright-core";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const out = mkdtempSync(tmpdir() + "/nv-film-");
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.SITE_URL || "http://127.0.0.1:4193/");
  await page.locator(".pullcord-knob").click();
  await page.waitForSelector(".dark");
  await page.waitForTimeout(700);
  await page.screenshot({ path: "../docs/redesign/lamp-night.jpg" });
  await page.reload();
  await page.waitForSelector(".dark");
  await page.locator(".cord").click();
  assert.equal(await page.locator("dialog video").count(), 0);
  assert.equal(
    await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .some((r) => r.name.includes(".mp4")),
    ),
    false,
  );
  await page.locator(".playFilm").click();
  const video = page.locator("dialog video");
  const duration = await video.evaluate(async (v) => {
    await v.play();
    return v.duration;
  });
  console.log("Film duration", duration);
  assert(duration > 57);
  for (const t of [3, 20, 33, 46, duration - 1]) {
    await video.evaluate(async (v, t) => {
      v.currentTime = t;
      await new Promise((resolve) => (v.onseeked = resolve));
    }, t);
    await page.waitForTimeout(180);
    await video.screenshot({
      path: out + "/shot" + Math.round(t) + ".jpg",
    });
  }
  await page.keyboard.press("Escape");
  await page.waitForTimeout(250);
  assert.equal(await video.count(), 0);
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.locator(".notebook summary").first().click();
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(550);
    await page.screenshot({
      path: "../docs/redesign/footer-" + width + ".jpg",
    });
    console.log(width, await page.evaluate(() => document.body.scrollWidth));
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
