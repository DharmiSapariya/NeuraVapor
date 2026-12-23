import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
const [phase, dist = "dist"] = process.argv.slice(2);
const root = "../docs/frontend",
  dir = root + "/" + phase;
fs.mkdirSync(dir, { recursive: true });
const fixtures = JSON.parse(fs.readFileSync(root + "/simulation.json"));
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let sample;
  await page.route("**/*", (r) => {
    const name = new URL(r.request().url()).pathname;
    if (name.startsWith("/api/"))
      return r.fulfill({
        json:
          name === "/api/status"
            ? sample
            : name === "/api/meta"
              ? fixtures.meta
              : [],
      });
    return r.fulfill({
      path: path.join(dist, name === "/" ? "index.html" : name),
    });
  });
  await page.addInitScript(() => {
    sessionStorage.token = "test";
    performance.now = () => 1000;
  });
  for (const state of ["idle", "running"]) {
    sample = fixtures[state];
    await page.goto("http://localhost/#bench");
    await page.reload();
    await page.locator("#section").waitFor();
    for (const view of ["bench", "rig", "hall", "runs"]) {
      await page.getByRole("link", { name: view, exact: false }).last().click();
      await page
        .locator(
          {
            bench: "#section",
            rig: ".rig canvas",
            hall: ".hallFloor canvas",
            runs: 'select[aria-label="Run"]',
          }[view],
        )
        .waitFor();
      for (const width of [390, 1440]) {
        await page.setViewportSize({
          width,
          height: width === 390 ? 844 : 900,
        });
        for (const mode of ["light", "dark"]) {
          if (
            (await page.locator(".app.dark").count()) !==
            Number(mode === "dark")
          )
            await page
              .getByRole("button", { name: mode, exact: false })
              .first()
              .click();
          await page.evaluate(async () => {
            await document.fonts.ready;
            scrollTo(0, 0);
          });
          await page.waitForTimeout(260);
          const file = [view, width, mode, state].join("-") + ".png";
          await page.screenshot({ path: dir + "/" + file, fullPage: true });
          console.log(file);
        }
      }
    }
  }
  if (errors.length) throw Error(errors.join("\n"));
} finally {
  await browser.close();
}
