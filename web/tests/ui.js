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
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Start");
  await page.waitForFunction(
    () =>
      document.body.innerText.includes("RUNNING") &&
      Array.from(document.querySelectorAll(".controls .line")).some(
        (el) =>
          el.textContent.includes("Flow ≥") && el.textContent.includes("Pass"),
      ),
  );
  await click("−");
  await page.waitForFunction(() =>
    document.body.innerText.includes("Setpoint 54"),
  );
  await click("Dismiss");
  await page.locator("[name=ml]").fill("12");
  await click("Add");
  await page.getByText("Recorded", { exact: false }).first().waitFor();
  await click("Dismiss");
  fs.mkdirSync("../docs/screens", { recursive: true });
  for (let [width, height] of [
    [390, 844],
    [1024, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => scrollTo(0, 0));
    for (let mode of ["Light", "Dark"]) {
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        throw Error("overflow");
      await page.screenshot({
        path: "../docs/screens/" + width + mode + ".png",
        fullPage: true,
      });
      await click(mode === "Light" ? "Dark" : "Light");
    }
  }
  await click("Walk the process");
  await click("Next");
  await click("End walk");
  const download = page.waitForEvent("download");
  await click("Save PNG");
  console.log((await download).suggestedFilename());
  await page.locator(".stop").click();
  await page.getByText("Stopped", { exact: false }).first().waitFor();
  await click("Dismiss");
  await page.getByText("Rig", { exact: true }).click();
  await page.locator("canvas").waitFor();
  await page.getByLabel("Part", { exact: true }).selectOption("R11");
  await page.waitForTimeout(450);
  await page.screenshot({ path: "../docs/screens/rig.png" });
  await page.getByText("Runs", { exact: true }).click();
  await page.getByLabel("Run", { exact: true }).selectOption({ index: 1 });
  await page.locator("#section").waitFor();
  await click("Play");
  await page.getByText("Bench", { exact: true }).click();
  await page.getByText("Simulation scenarios").click();
  const mode = async (k) => {
    await page.getByLabel("Scenario", { exact: true }).selectOption(k);
    await page.waitForTimeout(500);
    await click("Dismiss");
  };
  const shot = async (k) => {
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({
      path: "../docs/screens/" + k + ".png",
      fullPage: true,
    });
  };
  await mode("missing");
  await page
    .locator(".temps")
    .getByText("No cold probe", { exact: true })
    .waitFor();
  await shot("missing");
  await mode("normal");
  await page.getByText("Cold probe", { exact: true }).waitFor();
  await click("Start");
  await page.waitForTimeout(600);
  await click("Dismiss");
  await mode("failure");
  await page
    .getByText("Clear fault", { exact: true })
    .waitFor({ timeout: 11000 });
  await shot("failure");
  await mode("normal");
  await click("Clear fault");
  await page.waitForTimeout(600);
  await click("Dismiss");
  await click("Start");
  await page.waitForTimeout(600);
  await click("Dismiss");
  await mode("blocked");
  await page
    .getByText("Clear fault", { exact: true })
    .waitFor({ timeout: 20000 });
  await shot("blocked");
  await mode("normal");
  await click("Clear fault");
  await page.waitForTimeout(600);
  await click("Dismiss");
  await page.route("**/api/status", (r) => r.abort());
  await page.getByText(/Cannot reach the rig/).waitFor();
  await shot("lost");
  if (!(await page.locator(".stop").isEnabled()))
    throw Error("Stop unavailable");
  console.log("UI checks complete", errors);
  if (errors.length) process.exitCode = 1;
} finally {
  await browser.close();
}
