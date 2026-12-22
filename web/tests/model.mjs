import test from "node:test";
import assert from "node:assert/strict";
import { pressure, emission, seed, pore, parse, fresh } from "../src/model.ts";
let s = {
  state: "RUNNING",
  fresh: true,
  hot: 55,
  cold: 22,
  flow_ok: true,
  sample_age_s: 0,
};
test("Antoine", () => {
  for (const [t, p] of [
    [20, 2.33],
    [22, 2.635],
    [35, 5.609],
    [55, 15.702],
    [60, 19.87],
  ])
    assert.ok(Math.abs(pressure(t) - p) < 0.01);
  assert.equal(pressure(null), null);
});
for (const [k, v] of [
  ["state", "IDLE"],
  ["state", "FAULT"],
  ["fresh", false],
  ["flow_ok", false],
  ["cold", null],
])
  test(k + " " + v, () => {
    assert.ok(emission(s) > 0);
    assert.equal(emission({ ...s, [k]: v }), 0);
  });
test("seeded pores", () => {
  let a = seed("r"),
    b = seed("r");
  for (let i = 0; i < 1200; i++) {
    assert.equal(a(), b());
    assert.equal((pore(i) - 127) % 18, 0);
  }
});
test("expiry", () => {
  assert.ok(fresh(s, 3000));
  assert.ok(!fresh(s, 4001));
});
test("legacy replay", () => {
  let c = "time,state,hot_C,cold_C\n12,IDLE,25,";
  assert.deepEqual(parse(c, "x"), parse(c, "x"));
  assert.equal(parse(c, "x")[0].duty.fan, null);
});
