import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto("http://127.0.0.1:4193/");
  await p.waitForSelector(".logo");
  await p.evaluate(() => document.fonts.ready);
  for (const dark of [false, true]) {
    if (dark) await p.locator(".cord").click();
    await p.waitForTimeout(300);
    await p.screenshot({
      path: "../docs/brand/header-" + dark + ".png",
      clip: { x: 0, y: 0, width: 300, height: 64 },
    });
    for (const w of [320, 390, 820, 1440]) {
      await p.setViewportSize({ width: w, height: 844 });
      assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    }
  }
  await p.evaluate(() => {
    const host = document.createElement("div");
    host.style.cssText =
      "position:fixed;inset:0 auto auto 0;z-index:10000;width:820px";
    for (const night of [false, true]) {
      const row = document.createElement("div");
      row.className = night ? "app dark" : "app";
      row.style.cssText =
        "display:grid;place-items:center;min-height:0;height:240px;background:var(--pane)";
      const a = document.querySelector(".logo").cloneNode(true);
      a.style.cssText =
        "font:720 82px/1 Bricolage;letter-spacing:-.055em;gap:23px";
      row.append(a);
      host.append(row);
    }
    document.body.append(host);
  });
  await p.waitForTimeout(300);
  await p.screenshot({
    path: "../docs/brand/NeuraVapor.png",
    clip: { x: 0, y: 0, width: 820, height: 480 },
  });
} finally {
  await b.close();
}
