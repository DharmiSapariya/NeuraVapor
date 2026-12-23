import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1240, height: 780 } });
  const errors = [];
  p.on("console", (m) => {
    if (m.type() === "error") {
      console.log(m.text().slice(0, 800));
      errors.push(m.text());
    }
  });
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e);
  });
  await p.goto("http://127.0.0.1:4190/");
  await p.waitForSelector(".viewport canvas[data-calls]");
  await p.keyboard.press("Tab");
  assert.equal(
    await p.evaluate(() => document.activeElement.textContent),
    "Skip the story",
  );
  await p.keyboard.press("Tab");
  const dir = "../docs/frontend/preview/";
  for (const [i, values] of [
    [0, [0]],
    [1, [0.38, 0.81]],
    [2, [0.45, 0.68]],
    [3, [0.22, 0.61, 0.81, 0.95]],
    [4, [0.66]],
    [5, [0.45, 0.63, 0.75, 0.87, 0.63]],
    [6, [0.12]],
  ]) {
    for (const value of values) {
      await p
        .locator("article")
        .nth(i)
        .evaluate(
          (el, v) =>
            scrollTo(
              0,
              v === 0
                ? 0
                : el.offsetTop + el.offsetHeight * v - innerHeight * 0.5,
            ),
          value,
        );
      await p.waitForTimeout(1040);
      const state = await p.evaluate(() => [
        document.querySelector(".story").dataset.chapter,
        document.querySelector(".viewport canvas")?.dataset.calls,
        document.body.scrollWidth,
      ]);
      console.log(i, value, state);
      assert.equal(+state[0], i);
      assert.ok(+state[1] < 80);
      assert.equal(state[2], 1240);
      const shot = await p.screenshot({ path: dir + "chapter-" + i + ".png" });
      fs.writeFileSync("/private/tmp/nvc-" + i + "-" + value + ".png", shot);
      if (i === 2) {
        const button = p.getByRole("button", { name: /Block the tube/ });
        await button.focus({ preventScroll: true });
        await p.keyboard.press("Space");
        await p.keyboard.press("Space");
      }
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
