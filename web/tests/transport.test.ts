import { test } from "node:test";
import assert from "node:assert/strict";
import { BrowserController } from "../src/data/browser/controller.ts";
import { commands, runner } from "../src/data/browser/transport.ts";
import fixture from "./fixtures/parity.json" with { type: "json" };

test("metadata equals Flask /api/meta", async () => {
  assert.deepEqual(
    await commands(new BrowserController(), () => 0).call("meta"),
    fixture.meta,
  );
});
test("invalid inputs, missing runs and latched fault", async () => {
  const c = new BrowserController(),
    { call } = commands(c, () => 0);
  for (const [path, body] of [
    ["simulation", { scenario: "unknown" }],
    ["setpoint", { value: NaN }],
    ["setpoint", { value: "55" }],
    ["collected", { ml: 1 }],
    ["runs/../bad.csv", null],
  ] as const)
    await assert.rejects(call(path, body));
  await call("start");
  for (const ml of [-1, 1001, null, "2", NaN])
    await assert.rejects(call("collected", { ml }));
  await call("simulation", { scenario: "low" });
  c.tick();
  await assert.rejects(call("start"), /clear the fault first/);
  await call("stop");
  assert.equal((await call("status")).state, "FAULT");
  await call("clear");
  assert.equal((await call("status")).state, "IDLE");
});
test("one timer, fixed model steps, no hidden catch-up", async () => {
  let now = 0,
    hidden = false,
    next = 0;
  const tasks = new Map<number, { step: () => void; ms: number }>();
  const c = new BrowserController();
  const t = runner(c, {
    now: () => now,
    hidden: () => hidden,
    schedule(step, ms) {
      tasks.set(++next, { step, ms });
      return next;
    },
    cancel(id) {
      tasks.delete(id);
    },
  });
  await t.call("start");
  for (const speed of [1, 4, 10] as const) {
    t.setSpeed(speed);
    assert.equal(tasks.size, 1);
    const job = tasks.get(next)!;
    tasks.delete(next);
    assert.equal(job.ms, 2000 / speed);
    now += job.ms;
    job.step();
  }
  assert.equal(c.seq, 4);
  assert.equal(c.latest.hot, 26.77);
  hidden = true;
  t.visibility();
  assert.equal(tasks.size, 0);
  now += 120000;
  hidden = false;
  t.visibility();
  assert.equal(c.seq, 5);
  assert.equal(tasks.size, 1);
  t.dispose();
  assert.equal(tasks.size, 0);
});
import { storeRuns } from "../src/data/browser/storage.ts";
import { parse } from "../src/model.ts";
test("two recorded samples, last five personal runs survive reload", async () => {
  const storage = new Map();
  const getStorage = () => ({
    getItem: (k) => storage.get(k),
    setItem: (k, v) => storage.set(k, v),
  });
  const c = new BrowserController();
  storeRuns(c, getStorage);
  const { call } = commands(c, () => 0);
  assert.equal((await call("runs")).length, 2);
  for (const [name, state] of [
    ["clean", "IDLE"],
    ["blocked", "FAULT"],
  ]) {
    const rows = parse(await call("runs/sim-sample-" + name + ".csv"), name);
    assert.equal(rows.at(-1).state, state);
    if (name === "blocked")
      assert.equal(rows.find((r) => !r.flow_ok).duty.heater, 0);
  }
  for (let n = 0; n < 7; n++) {
    c.start();
    c.tick();
    c.stop();
  }
  const fresh = new BrowserController();
  storeRuns(fresh, getStorage);
  assert.equal(c.runs.size, 9);
  assert.equal(fresh.runs.size, 7);
  assert.deepEqual([...fresh.runs].slice(-5), [...c.runs].slice(-5));
  assert.equal(fresh.state, "IDLE");
});
test("blocked storage still allows local operation", () => {
  const c = new BrowserController();
  const blocked = storeRuns(c, () => {
    throw Error("disabled");
  });
  c.start();
  c.tick();
  c.stop();
  assert.ok(blocked());
  assert.equal(c.runs.size, 3);
});
