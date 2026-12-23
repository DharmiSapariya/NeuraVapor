import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage();
  p.setDefaultTimeout(8000);
  for (const width of [1440, 820, 390, 320]) {
    await p.setViewportSize({ width, height: width === 1440 ? 980 : 844 });
    await p.goto("http://127.0.0.1:4193/");
    await p.waitForSelector(".experiment");
    await p.evaluate(() =>
      document
        .querySelector(".experiments")
        .scrollIntoView({ block: "center" }),
    );
    await p.waitForTimeout(650);
    const sizes = await p
      .locator(".labDrawing")
      .evaluateAll((items) =>
        items.map((i) => [i.clientWidth, i.clientHeight]),
      );
    if (width === 1440) {
      const valid = await p
        .locator(".labDrawing img")
        .evaluateAll(async (imgs) =>
          Promise.all(
            imgs.map(async (img) => {
              await img.decode();
              const c = document.createElement("canvas");
              c.width = 640;
              c.height = 320;
              const ctx = c.getContext("2d");
              const frame = (x) => {
                ctx.drawImage(img, -640 * x, 0);
                return c.toDataURL();
              };
              return (
                img.naturalWidth === 7680 &&
                img.naturalHeight === 320 &&
                frame(0) !== frame(11)
              );
            }),
          ),
        );
      assert.deepEqual(valid, [true, true, true]);
    }
    console.log(width, sizes);
    assert.equal(new Set(sizes.map(String)).size, 1);
    assert(
      await p
        .locator(".experiments")
        .evaluate((el) => el.getAnimations({ subtree: true }).length > 0),
    );
    await p
      .locator(".experiments")
      .screenshot({
        style: "header{visibility:hidden!important}",
        path: "../docs/redesign/experiments-" + width + ".jpg",
      });
    await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await p.waitForTimeout(400);
    await p
      .locator(".endLab")
      .screenshot({ path: "../docs/redesign/end-" + width + ".jpg" });
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.locator(".colophon button").click();
    await p.waitForFunction(() => scrollY < 2);
    await p.emulateMedia({ reducedMotion: "no-preference" });
  }
  const targets = [
    "#hall?pump=off",
    "#bench?scenario=blocked",
    "#runs?sample=clean",
  ];
  await p.emulateMedia({ reducedMotion: "reduce" });
  for (const [index, href] of targets.entries()) {
    await p.goto("http://127.0.0.1:4193/");
    const row = p.locator(".experiment").nth(index);
    await row.focus();
    assert.equal(
      await row.evaluate((el) => el.getAnimations({ subtree: true }).length),
      0,
    );
    await p.keyboard.press("Enter");
    await p.waitForURL("**/" + href);
    await p.locator("main h1").waitFor();
    console.log(href, await p.locator("main h1").innerText());
  }
} finally {
  await b.close();
}
