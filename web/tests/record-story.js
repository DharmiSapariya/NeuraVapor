import { chromium } from "playwright-core";
import fs from "node:fs";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto("http://127.0.0.1:4193/");
  await page.waitForSelector(".viewport canvas[data-calls]");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1600);
  await page.screenshot({ path: "src/story/film.jpg", quality: 82 });
  const client = await page.context().newCDPSession(page);
  await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1280;
    c.height = 720;
    const ctx = c.getContext("2d"),
      rec = new MediaRecorder(c.captureStream(24), {
        mimeType: "video/mp4;codecs=avc1.420028",
        videoBitsPerSecond: 1200000,
      }),
      parts = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    let count = 0;
    window.frame = async (data) => {
      const img = new Image();
      img.src = "data:image/jpeg;base64," + data;
      await img.decode();
      ctx.drawImage(img, 0, 0, 1280, 720);
      if (!count++) rec.start();
    };
    window.finish = () =>
      new Promise((resolve) => {
        rec.onstop = () => {
          const r = new FileReader();
          r.onload = () => resolve([count, r.result.split(",")[1]]);
          r.readAsDataURL(new Blob(parts));
        };
        rec.stop();
      });
  });
  let busy = false;
  client.on("Page.screencastFrame", async ({ data, sessionId }) => {
    await client.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    if (busy) return;
    busy = true;
    try {
      await page.evaluate((d) => window.frame(d), data);
    } finally {
      busy = false;
    }
  });
  await client.send("Page.startScreencast", {
    format: "jpeg",
    quality: 90,
    maxWidth: 1280,
    maxHeight: 720,
  });
  await page.waitForTimeout(2200);
  for (let i = 0; i < 2; i++) {
    await page.locator(".pullcord-knob").click();
    await page.waitForTimeout(1900);
  }
  for (const [i, duration] of [
    0, 6500, 8000, 8500, 7700, 9500, 8000, 5300,
  ].entries()) {
    if (!i) continue;
    console.log(i);
    await page.evaluate(
      async ([i, duration]) => {
        const a = document.querySelectorAll("article")[i],
          from = scrollY;
        const to = a
          ? a.offsetTop + a.offsetHeight - innerHeight * 0.56
          : document.documentElement.scrollHeight - innerHeight;
        const start = performance.now();
        await new Promise((done) => {
          function step(t) {
            const u = Math.max(0, Math.min(1, (t - start) / duration));
            scrollTo(
              0,
              from + (to - from) * (u - Math.sin(2 * Math.PI * u) * 0.095),
            );
            if (u < 1) requestAnimationFrame(step);
            else done();
          }
          requestAnimationFrame(step);
        });
      },
      [i, duration],
    );
    await page.waitForTimeout(i === 7 ? 2400 : 500);
    console.log(await page.locator(".story").getAttribute("data-chapter"));
  }
  await client.send("Page.stopScreencast");
  const [count, data] = await page.evaluate(() => window.finish());
  console.log(count, data.length);
  if (count < 100) throw Error("insufficient frames");
  fs.writeFileSync(
    "../docs/frontend/preview/journey.mp4",
    Buffer.from(data, "base64"),
  );
} finally {
  await browser.close();
}
