import { BrowserController, HEADER } from "./controller.ts";
import samples from "./samples.json" with { type: "json" };
const key = "neuravapor.runs.v1";
const validId = /^sim-\d{8}-\d{6}-\d{6}$/;
export function storeRuns(
  c: BrowserController,
  storage = () => window.localStorage,
) {
  let unavailable = false;
  for (const [id, rows] of Object.entries(samples)) c.runs.set(id, rows);
  try {
    const saved = JSON.parse(storage().getItem(key) ?? "[]");
    for (const [id, rows] of saved.slice(-5)) {
      if (
        validId.test(id) &&
        Array.isArray(rows) &&
        rows[0] === HEADER &&
        rows.every((row) => typeof row === "string")
      )
        c.runs.set(id, rows);
    }
  } catch {
    unavailable = true;
  }
  c.onRecord = () => {
    try {
      const recent = [...c.runs].filter(([id]) => validId.test(id)).slice(-5);
      storage().setItem(key, JSON.stringify(recent));
      unavailable = false;
    } catch {
      unavailable = true;
    }
  };
  return () => unavailable;
}
