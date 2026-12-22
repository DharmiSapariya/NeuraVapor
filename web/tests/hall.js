import { chromium } from "playwright-core";
import fs from "node:fs";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(5500);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e);
    console.log(e.message);
  });
  page.on("request", (r) => {
    if (
      !r.url().startsWith("http://127.0.0.1:8000/") &&
      !r.url().startsWith("data:")
    )
      errors.push(r.url());
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("http://127.0.0.1:8000/");
  await page.locator("[name=token]").fill("test");
  await click("Connect");
  await page.locator("#section").waitFor();
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  async function shot(n) {
    await page.waitForTimeout(600);
    await page.evaluate(() => scrollTo(0, 0));
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
    )
      throw Error("overflow");
    await page.screenshot({
      path: "../docs/screens/" + n + ".png",
      fullPage: true,
    });
  }
  await page.setViewportSize({ width: 1440, height: 950 });
  await click("3D cutaway");
  await page.locator(".cutCanvas canvas").waitFor();
  await page.getByLabel("Cut depth", { exact: true }).fill("5");
  await shot("cutaway");
  const calls = Number(
    await page.locator(".cutCanvas canvas").getAttribute("data-calls"),
  );
  console.log("Cutaway draw calls", calls);
  if (!calls || calls >= 40) throw Error("Cutaway draw budget");
  await page.locator("h1").first().click();
  await page.keyboard.press("?");
  await page.getByRole("dialog").waitFor();
  await click("Close");
  await click("Section drawing");
  let commands = [];
  page.on("request", (r) => {
    if (r.method() === "POST") commands.push(r.url());
  });
  await page.getByText("Hall", { exact: true }).click();
  await page.locator(".hallFloor canvas").waitFor();
  await shot("hall");
  await page.getByLabel("Rack load", { exact: true }).fill("13");
  await page.getByText("234 kW", { exact: true }).waitFor();
  await click("Pump stopped");
  await page.getByText(/No flow. Pipe/).waitFor();
  await click("Dark");
  await shot("stopped");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot("hall-mobile");
  await click("Circulating");
  if (commands.length) throw Error("Hall made commands");
  await page.getByText("Rig", { exact: true }).click();
  await page.locator(".rig canvas").waitFor();
  await page.keyboard.press("e");
  await page.keyboard.press("0");
  for (let n = 1; n <= 20; n++) {
    const id = "R" + String(n).padStart(2, "0");
    await page.getByLabel("Part", { exact: true }).selectOption(id);
    await page.waitForFunction((k) => location.hash.endsWith(k), id);
  }
  await page.keyboard.press("Escape");
  console.log("Browser errors", errors);
  if (errors.length) process.exitCode = 1;
} finally {
  await browser.close();
}
