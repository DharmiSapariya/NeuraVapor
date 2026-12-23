import test from "node:test";
import assert from "node:assert/strict";
import { sourceCopy } from "../src/data/source.ts";

test("Simulated readings retain the original labels", () => {
  const copy = sourceCopy("sim", "live");
  assert.equal(copy.label, "Simulated");
  assert.equal(copy.footer, "Simulation only");
});
test("Live readings have no simulation labels", () => {
  const copy = sourceCopy("live", "live");
  assert.equal(copy.label, "Live");
  assert.doesNotMatch(JSON.stringify(copy), /simulat/i);
});
test("Connection warnings override the source tag", () => {
  for (const source of ["sim", "live", undefined]) {
    assert.equal(sourceCopy(source, "stale").label, "Stale");
    assert.equal(sourceCopy(source, "lost").label, "No signal");
  }
});
test("Missing and unexpected sources stay explicit", () => {
  for (const source of [undefined, null, "other"]) {
    const copy = sourceCopy(source, "live");
    assert.equal(copy.label, "Unknown source");
    assert.doesNotMatch(JSON.stringify(copy), /simulat/i);
  }
});
