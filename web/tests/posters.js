import { chromium } from "playwright-core";
import fs from "node:fs";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const base = "http://127.0.0.1:4193/";
  for (const [name, w, h] of [
    ["wide", 1600, 1000],
    ["portrait", 900, 1200],
  ]) {
    await p.goto(base + "?shots=1");
    await p.addStyleTag({
      content:
        ".viewport{width:" + w + "px!important;height:" + h + "px!important}",
    });
    await p.waitForFunction(
      (w) => document.querySelector(".viewport canvas")?.width === w,
      w,
    );
    const url = await p.evaluate(
      () =>
        new Promise((resolve) => {
          const c = document.querySelector(".viewport canvas");
          const gl = c.getContext("webgl2");
          const fn = gl.drawElements.bind(gl);
          gl.drawElements = (...args) => {
            fn(...args);
            queueMicrotask(() => resolve(c.toDataURL("image/webp", 0.85)));
          };
          dispatchEvent(new Event("scroll"));
        }),
    );
    fs.writeFileSync(
      "public/story/" + name + ".webp",
      Buffer.from(url.split(",")[1], "base64"),
    );
  }
} finally {
  await b.close();
}
