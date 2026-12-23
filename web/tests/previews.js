import { chromium } from "playwright-core";
import fs from "node:fs";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(22000);
  for (const [name, route, sel] of [
    ["hall", "hall?pump=off", ".hallFloor"],
    ["bench", "bench", ".cutCanvas"],
    ["runs", "runs?sample=clean", ".timeChart"],
  ]) {
    await p.goto("http://127.0.0.1:4193/?preview=" + name + "#" + route);
    const el = p.locator(sel);
    await el.waitFor();
    await p.addStyleTag({
      content:
        sel +
        "{width:640px!important;height:320px!important;max-height:none!important;position:fixed!important;top:120px!important;left:50px!important;z-index:500!important;background:#f0eee8!important;margin:0!important;transform:none!important}",
    });
    await p.waitForTimeout(750);
    const box = await el.boundingBox();
    console.log(name, box);
    const sheet = await p.evaluateHandle(() => {
      const c = document.createElement("canvas");
      c.width = 7680;
      c.height = 320;
      return c;
    });
    if (name === "hall") {
      await p.mouse.move(box.x + 310, box.y + 160);
      await p.mouse.down();
    }
    for (let i = 0; i < 12; i++) {
      if (name === "hall") await p.mouse.move(box.x + 310 + i * 2, box.y + 160);
      else
        await p
          .getByLabel(name === "bench" ? "Tilt" : "Sample", { exact: true })
          .evaluate(
            (e, v) => {
              Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype,
                "value",
              ).set.call(e, v);
              e.dispatchEvent(new Event("input", { bubbles: true }));
            },
            name === "bench" ? 19 - i : Math.floor((i * 99) / 11),
          );
      await p.waitForTimeout(100);
      const data = (await el.screenshot()).toString("base64");
      await sheet.evaluate(
        async (c, [src, x]) => {
          let img = new Image();
          img.src = "data:image/png;base64," + src;
          await img.decode();
          c.getContext("2d").drawImage(img, x, 0, 640, 320);
        },
        [data, i * 640],
      );
    }
    await p.mouse.up();
    const raw = await sheet.evaluate((c) => c.toDataURL("image/webp", 0.88));
    fs.writeFileSync(
      "src/story/" + name + ".webp",
      Buffer.from(raw.split(",")[1], "base64"),
    );
  }
} finally {
  await b.close();
}
