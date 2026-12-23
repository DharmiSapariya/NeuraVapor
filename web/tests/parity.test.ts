import { commands } from "../src/data/browser/transport.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BrowserController } from "../src/data/browser/controller.ts";

const { cases } = JSON.parse(
  readFileSync(new URL("./fixtures/parity.json", import.meta.url), "utf8"),
);
const close = (a: number | null, b: number | null) =>
  a === null || b === null ? a === b : Math.abs(a - b) <= 0.011;

for (const [name, { steps, out, recordings }] of Object.entries<any>(cases)) {
  test(`parity: ${name}`, async () => {
    let time = 0,
      last = 0,
      probe: number | undefined;
    const c = new BrowserController(() =>
      new Date(Date.UTC(2025, 0, 1) + time * 1000).toISOString().slice(0, -1),
    );
    const { call } = commands(c, () => time - last);
    let i = 0;
    const check = async (ok = true) => {
      const want = out[i],
        got: any = await call("status");
      const at = `${name} snapshot ${i}`;
      assert.equal(ok, want.ok, at);
      for (const k of [
        "state",
        "fault",
        "flow_ok",
        "seq",
        "target",
        "time",
        "sample_age_s",
        "fresh",
        "water",
        "collected_ml",
      ])
        assert.equal(got[k], want[k], `${at} ${k}`);
      for (const k of ["hot", "cold", "flow"])
        assert.ok(
          close(got[k], want[k]),
          `${at} ${k}: ${got[k]} vs ${want[k]}`,
        );
      assert.deepEqual(got.duty, want.duty, `${at} duty`);
      assert.equal(got.sound == null, want.sound == null, at);
      if (got.sound != null)
        assert.ok(
          Number.isInteger(got.sound) && got.sound >= 100 && got.sound <= 120,
        );
      i++;
    };
    for (const [op, arg] of steps) {
      if (op === "tick") {
        for (let n = 0; n < arg; n++) {
          time += 2;
          c.tick(probe);
          if (c.latest.time) last = time;
          await check();
        }
        continue;
      }
      let ok = true;
      try {
        if (op === "probe") probe = arg;
        else if (op === "wait") time += arg;
        else if (op === "target") await call("setpoint", { value: arg });
        else if (op === "scenario") await call("simulation", { scenario: arg });
        else if (op === "collect") await call("collected", { ml: arg });
        else if (op === "reset") await call("collected/reset");
        else await call(op);
      } catch {
        ok = false;
      }
      await check(ok);
    }
    assert.equal(i, out.length);
    assert.equal(c.runs.size, recordings.length);
    const ids = (await call("runs")).reverse();
    for (const [r, id] of ids.entries()) {
      const lines = (await call("runs/" + id + ".csv")).split("\n");
      const expected = recordings[r];
      assert.equal(lines.length, expected.length);
      lines.forEach((line, j) => {
        const row = line.split(",");
        if (j === 0) return assert.deepEqual(row, expected[0]);
        assert.equal(row.length, expected[j].length);
        expected[j].forEach((value, k) => {
          const loc = name + " row " + j + " col " + k;
          if (value === "" || [0, 1, 15].includes(k))
            assert.equal(row[k], value, loc);
          else if ([5, 12].includes(k))
            assert.ok(+row[k] >= 100 && +row[k] <= 120, loc);
          else assert.ok(row[k] !== "" && close(+row[k], +value), loc);
        });
        assert.equal(row[5], row[12]);
      });
    }
  });
}
