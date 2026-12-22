import { chromium } from "playwright-core";
import fs from "node:fs";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1344, height: 960 },
  });
  const click = (n) =>
    page.getByRole("button", { name: n, exact: true }).click();
  await page.goto("http://127.0.0.1:8000/");
  await page.locator("[name=token]").fill("test");
  await click("Connect");
  await page.locator("#section").waitFor();
  await click("Start");
  await click("Dismiss");
  const dir = fs.mkdtempSync("/private/tmp/nvframes-");
  console.log(dir);
  for (let i = 0; i < 144; i++) {
    let t = Date.now();
    if (i === 38) await click("Dark");
    if (i === 54) await page.getByText("Rig", { exact: true }).click();
    if (i === 69)
      await page.getByLabel("Part", { exact: true }).selectOption("R08");
    if (i === 80) await page.getByText("Hall", { exact: true }).click();
    if (i === 108) await click("Pump stopped");
    if (i === 129) await page.getByText("Bench", { exact: true }).click();
    if (i === 137) await page.locator(".stop").click();
    await page.screenshot({
      path: dir + "/" + String(i).padStart(3, "0") + ".jpg",
      quality: 90,
    });
    await page.waitForTimeout(Math.max(1, 125 - Date.now() + t));
  }
} finally {
  await browser.close();
}
