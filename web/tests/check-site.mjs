import fs from "node:fs";
import assert from "node:assert/strict";
const paths = fs
  .readdirSync("dist", { recursive: true })
  .filter((p) => /\.(html|css|js)$/.test(p));
assert.ok(paths.includes("index.html"));
const text = paths.map((p) => fs.readFileSync("dist/" + p, "utf8")).join("\n");
assert.match(text, /sim-sample-blocked/);
for (const forbidden of [
  "/api/",
  "X-Token",
  "MD_TOKEN",
  "http://localhost",
  "127.0.0.1",
])
  assert.ok(
    !text.includes(forbidden),
    "Unexpected server reference: " + forbidden,
  );
assert.doesNotMatch(text, /(?:fetch\(|src=|url\()["']?https?:\/\//i);
console.log(
  "Site bundle checked:",
  paths.length,
  "files, browser samples present, no API path, token header or remote asset request",
);
