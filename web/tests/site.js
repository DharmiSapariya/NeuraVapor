import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const base = process.env.SITE_URL || "http://127.0.0.1:4190/";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("request", (r) => {
    const url = new URL(r.url());
    if (url.origin !== new URL(base).origin || url.pathname.startsWith("/api/"))
      errors.push(r.url());
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const view = async (name) => {
    await page.getByRole("link", { name, exact: true }).click();
    await page
      .locator(
        {
          Rig: ".rig canvas",
          Hall: ".hallFloor canvas",
          Runs: 'select[aria-label="Run"]',
          Bench: ".cutCanvas canvas, #section",
        }[name],
      )
      .waitFor();
    const box = await page.locator(".stop").boundingBox();
    assert.ok(box && box.y >= 0 && box.y + box.height <= 844, name);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name + " overflow",
    );
    console.log(name, "Stop visible at 390 × 844");
  };
  const start = Date.now();
  await page.goto(base + "#bench");
  await view("Bench");
  assert.equal(await page.locator("[name=token]").count(), 0);
  const speed = page.getByLabel("Simulation speed");
  await speed.selectOption("10");
  await click("Start");
  console.log("Start", await page.locator(".status").innerText());
  await page.waitForFunction(() =>
    [...document.querySelectorAll(".interlocks .line")].some(
      (el) =>
        el.textContent.includes("Flow ≥") && el.textContent.includes("Pass"),
    ),
  );
  await click("Dismiss");
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: "../docs/frontend/preview/test-bench.png" });

  await page.getByLabel("Scenario", { exact: true }).selectOption("blocked");
  await page
    .getByText(/no flow detected/)
    .first()
    .waitFor();
  await page.locator(".stop").click();
  await page
    .getByText(/no flow detected/)
    .first()
    .waitFor();
  await page.reload();
  await page.getByRole("button", { name: "Start", exact: true }).waitFor();
  assert.ok(
    await page.getByRole("button", { name: "Start", exact: true }).isEnabled(),
  );
  assert.equal(await speed.inputValue(), "1");
  await view("Runs");
  const run = page.getByLabel("Run", { exact: true });
  await run
    .locator('option[value="sim-sample-clean"]')
    .waitFor({ state: "attached" });
  assert.equal(
    (await run.locator("option").allTextContents()).filter((t) =>
      t.includes("Sample, simulated"),
    ).length,
    2,
  );
  assert.equal(await run.locator("option").count(), 4);
  await run.selectOption("sim-sample-blocked");
  await page.getByText(/Ends in FAULT/).waitFor();
  await page
    .getByLabel("Compare", { exact: true })
    .selectOption("sim-sample-clean");
  await page.getByText(/Comparison · Sample/).waitFor();
  const download = page.waitForEvent("download");
  await click("CSV");
  const csv = fs.readFileSync(await (await download).path(), "utf8");
  assert.match(csv, /no flow detected/);
  await page.screenshot({ path: "../docs/frontend/preview/test-runs.png" });
  console.log(
    "Blocked trip, reload, saved run, both samples, comparison and CSV OK",
  );
  await view("Rig");
  await view("Hall");
  await view("Bench");
  await page.setViewportSize({ width: 1440, height: 900 });
  await speed.selectOption("4");
  await click("Start");
  console.log("Start", await page.locator(".status").innerText());
  await click("Dismiss");
  await page.waitForTimeout(1200);
  await page.screenshot({ path: "../docs/frontend/preview/test-desktop.png" });
  await page.locator(".stop").click();
  await page.waitForTimeout(Math.max(0, 61000 - (Date.now() - start)));
  assert.deepEqual(errors, []);
  console.log(
    "At least 60 seconds observed. No external, /api/ or page errors.",
  );
} finally {
  await browser.close();
}
