import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const base = process.env.SITE_URL || "http://127.0.0.1:4190/";
const dir = "../docs/frontend/preview/";
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 760 } });
  p.setDefaultTimeout(16000);
  p.on("pageerror", console.error);
  await p.goto(base);
  await p.waitForSelector("canvas[data-calls]");
  for (let i = 0; i <= 6; i++) {
    await p
      .locator("article")
      .nth(i)
      .evaluate((el) => el.scrollIntoView());
    await p.waitForFunction(
      (i) => document.querySelector(".story")?.dataset.chapter === String(i),
      i,
    );
    await p.waitForTimeout(940);
    const calls = +(await p
      .locator(".viewport canvas")
      .getAttribute("data-calls"));
    console.log(i, calls);
    assert.ok(calls < 80);
    await p.screenshot({ path: dir + "chapter-" + i + ".png" });
  }
  await p.locator('a[href="#bench?scenario=blocked"]').click();
  await p.waitForSelector(".cutCanvas canvas");
  await p.waitForTimeout(600);
  await p.screenshot({ path: dir + "bench.png" });
  await p.addInitScript(() => {
    const f = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...a) {
      return a[0].startsWith("webgl") ? null : f.apply(this, a);
    };
  });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.goto(base + "?fallback=1");
  await p.locator(".scientific img").waitFor();
  await p.locator("header .primary").click();
  await p.locator("#section").waitFor();
  console.log("SVG fallback passed");
} finally {
  await browser.close();
}
