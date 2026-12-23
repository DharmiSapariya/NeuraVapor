import { chromium } from "playwright-core";
import fs from "node:fs";
import assert from "node:assert/strict";
const dir = "../docs/review/" + (process.argv[2] || "after");
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  for (const width of [1440, 820, 390, 320]) {
    await p.setViewportSize({
      width,
      height: width === 820 ? 1080 : width === 1440 ? 900 : 844,
    });
    await p.goto("http://127.0.0.1:4193/");
    await p.waitForSelector(".viewport canvas[data-calls]");
    await p.evaluate(() => document.fonts.ready);
    await p.keyboard.press("Tab");
    console.log(
      width,
      await p.evaluate(() => document.activeElement.textContent),
    );
    await p.evaluate(() => document.activeElement.blur());
    for (const route of [
      "",
      "bench",
      "rig/R06",
      "runs?sample=clean",
      "hall?pump=off",
      "about",
    ]) {
      if (route) await p.evaluate((r) => (location.hash = r), route);
      await p.waitForTimeout(550);
      const id = route.split(/[/?]/)[0] || "story";
      const info = await p.evaluate(() => [
        document.body.scrollWidth,
        document.querySelector(".stop")?.getBoundingClientRect().bottom,
        document.querySelector("h1")?.textContent,
      ]);
      console.log(width, id, info);
      if (info[0] > width || info[1] > p.viewportSize().height + 1)
        errors.push([width, id, info]);
      if (width !== 320)
        await p.screenshot({
          path: dir + "/" + id + "-" + width + ".jpg",
          quality: 83,
        });
    }
    await p.goto("about:blank");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
