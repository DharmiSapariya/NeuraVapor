import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const base = process.env.SITE_URL || "http://127.0.0.1:4190/";
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e);
  });
  page.on("console", (e) => {
    if (e.type() === "error") console.log(e.text().slice(0, 300));
  });
  await page.addInitScript(() => {
    const f = HTMLCanvasElement.prototype.getContext;
    window.gl = new Set();
    HTMLCanvasElement.prototype.getContext = function (...args) {
      const r = f.apply(this, args);
      if (args[0] === "webgl2" && r) window.gl.add(r);
      return r;
    };
  });
  for (const width of [1440, 390, 768]) {
    await page.setViewportSize({ width, height: 880 });
    await page.goto(base);
    await page.locator(".viewport canvas").waitFor();
    for (const [i, route] of [
      "",
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "bench?scenario=blocked",
      "rig/R06",
      "hall?pump=off",
      "runs?sample=clean",
      "about",
    ].entries()) {
      if (i > 0 && i < 7)
        await page
          .locator("article")
          .nth(i)
          .evaluate((e) => e.scrollIntoView());
      if (i >= 7) await page.evaluate((r) => (location.hash = r), route);
      await page.waitForTimeout(450);
      console.log(
        width,
        i,
        await page.evaluate(() => [
          document.querySelector(
            "article[data-active=true] h2,main h1,article[data-active=true] h1",
          )?.textContent,
          document.body.scrollWidth,
          window.gl.size,
        ]),
      );
      await page.screenshot({
        path: "/private/tmp/nv" + width + "-" + i + ".png",
      });
      if (i === 7)
        assert.equal(
          await page.locator("[aria-label=Scenario]").inputValue(),
          "blocked",
        );
    }
    assert.equal(await page.evaluate(() => window.gl.size), 1);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
