import { BrowserController, C } from "../web/src/data/browser/controller.ts";
import { writeFileSync } from "node:fs";
function record(blocked) {
  let seconds = 0;
  const c = new BrowserController(() =>
    new Date(Date.UTC(2025, 0, 1, 0, 0, seconds)).toISOString().slice(0, -1),
  );
  c.start();
  for (let tick = 0; tick < 100 && c.state === "RUNNING"; tick++) {
    if (blocked && tick === 20) c.scenario = "blocked";
    seconds += C.loop;
    c.tick();
  }
  if (!blocked) c.stop();
  return [...c.runs.values()][0];
}
writeFileSync(
  new URL("../web/src/data/browser/samples.json", import.meta.url),
  JSON.stringify(
    { "sim-sample-clean": record(false), "sim-sample-blocked": record(true) },
    null,
    2,
  ) + "\n",
);
