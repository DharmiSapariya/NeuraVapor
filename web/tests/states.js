import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const base = process.env.SITE_URL || "http://127.0.0.1:4193/";
  const issues = [];
  p.on("pageerror", (e) => issues.push(e.message));
  p.setDefaultTimeout(14000);
  const capture = async (name) => {
    await p.evaluate(() => scrollTo(0, 0));
    await p.waitForTimeout(320);
    await p.screenshot({ path: "../docs/redesign/" + name + ".jpg" });
    console.log(name);
  };
  const choose = async (s) => {
    await p.locator('select[aria-label="Scenario"]').selectOption(s);
    await p.waitForTimeout(750);
  };
  await p.goto(base);
  await p.getByRole("button", { name: "Follow one drop" }).click();
  await p.waitForSelector('[data-chapter="1"]');
  await p.locator(".steps button").nth(2).click();
  await p.waitForSelector('[data-chapter="2"]');
  await p.waitForTimeout(900);
  await p.getByRole("button", { name: "Block the tube" }).click();
  await p.getByText("Flow stopped. The controller disables heating.").waitFor();
  for (const [i, s] of [3, 4, 5, 6].entries()) {
    await p.locator(".steps button").nth(s).click();
    await p.waitForSelector('[data-chapter="' + s + '"]');
    await p.waitForTimeout(1100);
    if (s === 4) await p.getByLabel(/Warm side/).press("ArrowRight");
  }
  await p.goto(base + "#bench");
  await p.locator(".cutCanvas canvas").waitFor();
  await p.getByLabel("Simulation speed").selectOption("10");
  await p.locator(".start").click();
  await p.getByText("Running. Flow confirmed.").waitFor();
  await capture("running");
  await choose("blocked");
  await p.locator(".trip").waitFor();
  await capture("blocked");
  await choose("normal");
  await p.getByRole("button", { name: "Clear fault" }).click();
  await p.locator(".start:enabled").waitFor();
  await capture("cleared");
  await choose("missing");
  await p
    .locator(".temps")
    .getByText(/No cold probe/)
    .waitFor();
  await capture("missing");
  await p.keyboard.press("Tab");
  await p.locator(".stop").focus();
  await p.keyboard.press("Enter");
  for (const s of ["low", "failure", "overheat"]) {
    await p.reload();
    await p.locator(".start:enabled").waitFor();
    await p.getByLabel("Simulation speed").selectOption("10");
    await p.locator(".start").click();
    await choose(s);
    await p.locator(".trip").waitFor();
    await capture(s);
  }
  await p.goto(base + "#bench");
  await p.keyboard.press("s");
  assert(
    await p.locator(".stop").evaluate((e) => e === document.activeElement),
  );
  await p.keyboard.press("?");
  await p.waitForSelector("dialog[open]");
  await p.keyboard.press("Escape");
  await p.keyboard.press("t");
  await p.keyboard.press("t");
  const button = (name) => p.getByRole("button", { name, exact: true }).click();
  await button("Walk the process");
  await p.waitForSelector("#section");
  await button("Trails");
  await button("End walk");
  await button("3D cutaway");
  await p.waitForSelector(".cutCanvas canvas");
  for (const route of ["rig/R06", "parts/R06", "rig-R06"]) {
    await p.goto(base + "#" + route);
    await p.waitForSelector(".inspect");
    assert.equal(
      await p.getByLabel("Part", { exact: true }).inputValue(),
      "R06",
    );
    await p.keyboard.press("Escape");
    await p.waitForSelector(".inspect", { state: "hidden" });
  }
  await p.goto(base + "#rig");
  for (const name of ["Signal", "Power", "Protection", "Reset view"])
    await button(name);
  await p.goto(base + "#hall?pump=off");
  await button("Circulating");
  for (const label of ["Cooling", "Ambient air", "Rack load", "Elapsed time"])
    await p.getByLabel(label, { exact: true }).press("ArrowRight");
  await button("Pump stopped");
  await button("Reset view");
  await p.goto(base + "#runs?sample=clean");
  await button("Play");
  await button("Pause");
  await p.getByLabel("Speed", { exact: true }).selectOption("10");
  await p.getByLabel("Sample", { exact: true }).press("ArrowRight");
  console.log("keyboard, drawing, rig, parts, hall, replay");
  await p.addInitScript(() => {
    const f = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...args) {
      return args[0].startsWith("webgl") ? null : f.apply(this, args);
    };
  });
  await p.goto(base + "?fallback=1");
  await p.waitForSelector(".scientific img");
  await p.locator("header .primary").click();
  await p.waitForSelector("#section");
  await capture("fallback");
  await p.goto(base + "?fallback=1#rig");
  await p.getByText(/3D unavailable/).waitFor();
  await p.goto(base + "?fallback=1#hall");
  await p.getByRole("button", { name: "Retry 3D" }).waitFor();
  assert.deepEqual(issues, []);
} finally {
  await b.close();
}
