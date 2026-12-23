import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const url = process.env.SITE_URL || "http://127.0.0.1:4193/";
try {
  for (const width of [1440, 390]) {
    const p = await browser.newPage({
      viewport: { width, height: 844 },
      reducedMotion: "no-preference",
    });
    p.setDefaultTimeout(6500);
    await p.goto(url, { waitUntil: "domcontentloaded" });
    await p.waitForSelector(".opening.playing svg");
    await p.waitForTimeout(360);
    const box = await p.locator(".opening svg").boundingBox();
    assert(box && Math.abs(box.x + box.width / 2 - width / 2) < 4);
    await p.waitForSelector(".opening", { state: "hidden" });
    assert.equal(
      await p
        .locator(".logo")
        .evaluate((e) => getComputedStyle(e, "::before").visibility),
      "visible",
    );
    await p.reload({ waitUntil: "domcontentloaded" });
    await p.waitForSelector(".opening.playing", { state: "attached" });
    await p.keyboard.press("Tab");
    assert.equal(await p.locator(".opening.playing").count(), 0);
    assert.equal(
      await p.evaluate(() => document.activeElement.textContent),
      "Skip the story",
    );
    await p.goto(url + "#bench");
    await p.waitForSelector(".work");
    await p.locator("header .logo").click();
    await p.waitForSelector(".story");
    assert.equal(await p.locator(".opening.playing").count(), 0);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.reload();
    await p.waitForSelector(".story");
    assert.equal(await p.locator(".opening.playing").count(), 0);
    console.log(width, "opening, skip, return and reduced motion passed");
    await p.close();
  }
} finally {
  await browser.close();
}
