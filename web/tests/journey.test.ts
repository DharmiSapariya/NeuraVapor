import test from "node:test";
import assert from "node:assert/strict";
import {
  radius,
  thickness,
  pitch,
  dome,
  particle,
} from "../src/stage/physics.ts";
test("Full water displacement stays inside the near fifth of each opening", () => {
  for (let y = -32; y <= 32; y++)
    for (let z = -32; z <= 32; z++) {
      const dy = (y * pitch) / 64,
        dz = (z * pitch) / 64,
        x = dome(dy, dz, 1);
      assert.ok(x >= 0 && x <= radius / 5 && x < thickness);
      if (Math.hypot(dy, dz) >= radius) assert.equal(x, 0);
    }
});
test("Reversing vapour paths through all pore centres never intersects solid PTFE", () => {
  for (const [rows, cols] of [
    [12, 8],
    [8, 5],
  ])
    for (let i = 0; i < rows * cols; i++) {
      const y = ((i % rows) - (rows - 1) / 2) * pitch,
        z = (Math.floor(i / rows) - (cols - 1) / 2) * pitch;
      for (let j = 100; j >= 0; j--) {
        const [x, a, b] = particle(j / 100, y, z, i);
        if (x <= -1.7 + thickness) assert.ok(Math.hypot(a - y, b - z) < radius);
      }
    }
});
