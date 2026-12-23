import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { heat, recovery } from "../src/heat.ts";
import {
  energy,
  watts,
  waterMix,
  emission,
  tracer,
  drops,
} from "../src/model.ts";
test("H07 initial condition and thermal balance", () => {
  const base = heat(8, 75, 22, false);
  assert.equal(base.input, 144);
  assert.equal(base.samples[0].temp, 30);
  assert.ok(base.samples[60].temp > 30);
  assert.ok(base.samples[60].temp < heat(8, 50, 22, false).samples[60].temp);
  for (const s of base.samples) {
    const [a, b, c, d] = s.points;
    assert.ok(Math.abs((b - a) * 12 * 4.18 - base.input) < 1e-8);
    assert.ok(Math.abs((c - d) * 12 * 4.18 - s.rejected) < 1e-8);
  }
});
test("H03 no flow", () => {
  const sample = heat(10, 80, 20, true).samples[20];
  assert.equal(sample.rejected, 0);
  assert.equal(sample.temp, 30 + (180 * 1200) / (2000 * 4.18));
  assert.ok(sample.points.every((x) => x === null));
});
test("H08 reject simulated and missing yield", () => {
  assert.equal(recovery(null, 200, 0.5), null);
  const run = { ml: 10, watts: 10, hours: 2, source: "sim" };
  assert.equal(recovery(run, 200, 0.5), null);
  assert.equal(recovery({ ...run, source: "live" }, 200, 0.5), 50);
});
test("I09 integrate all four loads and reject missing inputs", () => {
  const duty = { heater: 0.6, fan: 1, pump: 0.8, peltier: 0.3 },
    m = Object.fromEntries(
      Object.keys(duty).map((k) => [k, { volts: 10, amps: 1 }]),
    );
  assert.deepEqual(watts(duty, m), [6, 8, 10, 3]);
  const rows = [0, 2].map((v) => ({
    duty,
    collected_ml: 1,
    time: new Date(v * 1000).toISOString(),
  }));
  const [all, h] = energy(rows, m);
  assert.equal(all, 15);
  assert.ok(Math.abs(h - 10 / 3) < 1e-9);
  assert.deepEqual(energy(rows, {}), [null, null]);
});
test("S07 S08 full rate and pore clearance", () => {
  assert.equal(
    emission({
      fresh: true,
      flow_ok: true,
      state: "RUNNING",
      hot: 60,
      cold: 20,
    }),
    180,
  );
  let crossed = 0;
  for (let i = 0; i < 10000; i++) {
    const [x, y] = tracer(i, (i % 997) / 997);
    if (x >= -1.335 && x <= -0.905) {
      crossed++;
      assert.ok(Math.abs(y - (-2.035 + (i % 12) * 0.37)) < 0.06);
    }
  }
  assert.ok(crossed > 800);
});
test("S10 deterministic drops", () => {
  const replay = () =>
    Array.from({ length: 600 }, (_, i) => drops("run", i / 30, 92));
  const a = replay();
  assert.ok(a.at(-1).length > 0);
  assert.deepEqual(a, replay());
});
test("S13 water mix endpoints", () => {
  assert.equal(waterMix(20), 0);
  assert.equal(waterMix(60), 1);
});
test("S16 Hall has no command imports", () => {
  assert.doesNotMatch(
    readFileSync("src/views/Hall.tsx", "utf8"),
    /fetch\(|\bsend\(|\/api\/|from [\x27"]\.\/main/,
  );
});
