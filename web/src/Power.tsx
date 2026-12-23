import React from "react";
import { energy, watts } from "./model";
import data from "../../data/power.json";
export default function Power({ s, rows = [] }) {
  const p = watts(s.duty, data),
    total = p.includes(null) ? null : p.reduce((a, b) => a + b, 0),
    [all, heat] = energy(rows, data);
  const fmt = (n) => (n == null ? "—" : n.toFixed(2));
  if (total == null) return <p>No measured currents yet.</p>;
  return (
    <>
      <b>Electrical power · {fmt(total)} W</b>
      {total != null && (
        <div style={{ display: "flex", height: 10 }}>
          {p.map((v, i) => (
            <span
              key={i}
              style={{
                width: (100 * v) / (total || 1) + "%",
                background: [
                  "var(--hot)",
                  "var(--water)",
                  "var(--soft)",
                  "var(--cold)",
                ][i],
              }}
            />
          ))}
        </div>
      )}
      <div className="line">
        {["Heater", "Pump", "Fan", "Peltier"].map((k, i) => (
          <small key={k}>
            {k} {fmt(p[i])} W
          </small>
        ))}
      </div>
      <p>
        All loads　{fmt(all)} Wh/L
        <br />
        Heater only　{fmt(heat)} Wh/L
      </p>
      <small>
        Upper bound from heater power, not a prediction ·{" "}
        {fmt(p[0] == null ? null : (p[0] * 3600) / 2370)} mL/h
      </small>
      <p>
        <small>
          {total == null
            ? "Needs measured voltage and current for each load."
            : "Estimated from duty and full-load readings."}{" "}
          Energy per litre requires a run with volume and uninterrupted samples.
        </small>
      </p>
    </>
  );
}
