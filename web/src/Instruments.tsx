import Power from "./Power";
import React, { useState, useEffect } from "react";
import { pressure, parse } from "./model.ts";
import { fmt, range, Section } from "./Section";
export function Chart({ rows, other = [] }) {
  const elapsed = (a, i) =>
    Math.max(0, (Date.parse(a[i]?.time) - Date.parse(a[0]?.time)) / 1000) || 0;
  const max = Math.max(
    1,
    ...[rows, other].map((a) => elapsed(a, a.length - 1)),
  );
  return (
    <section>
      <div className="line">
        <b>Temperature · °C</b>
        <small>Hot / cold · elapsed seconds</small>
      </div>
      <svg viewBox="0 0 560 165" fill="none">
        {[0, 20, 40, 60].map((t) => (
          <g key={t}>
            <path d={"M36 " + (144 - t * 2) + "h510"} stroke="var(--ground)" />
            <text x="4" y={149 - t * 2}>
              {t}
            </text>
          </g>
        ))}
        {rows.map(
          (v, i) =>
            v.state === "FAULT" &&
            rows[i - 1]?.state !== "FAULT" && (
              <path
                key={i}
                stroke="var(--fault)"
                d={"M" + (36 + (elapsed(rows, i) * 510) / max) + " 4v140"}
              />
            ),
        )}
        <text x="36" y="162">
          0 s
        </text>
        <text x="545" y="162" textAnchor="end">
          {fmt(max)} s
        </text>
        {[rows, other].map((a, j) =>
          ["hot", "cold", "target"].map((k) => {
            let gap = true;
            return (
              <path
                key={j + k}
                strokeWidth="2"
                stroke={k === "target" ? "var(--soft)" : "var(--" + k + ")"}
                strokeDasharray={j ? "2 4" : k === "target" ? "7 5" : ""}
                d={a
                  .map((s, i) => {
                    if (s[k] == null) {
                      gap = true;
                      return "";
                    }
                    const move =
                      gap ||
                      (i &&
                        Date.parse(s.time) - Date.parse(a[i - 1].time) > 4500);
                    gap = false;
                    return (
                      (move ? "M" : "L") +
                      (36 + (elapsed(a, i) * 510) / max) +
                      " " +
                      (144 - s[k] * 2)
                    );
                  })
                  .join(" ")}
              />
            );
          }),
        )}
      </svg>
      <small>
        {rows.length} samples · dashed target{" "}
        {other.length ? "· dotted comparison" : ""}
      </small>
    </section>
  );
}
export function Pressure({ s }) {
  const [t, set] = useState(40);
  return (
    <section>
      <b>Saturation pressure · kPa</b>
      <svg viewBox="0 0 360 175" fill="none">
        {[0, 10, 20, 30].map((v) => (
          <g key={v}>
            <text x="0" y={149 - 4.5 * v}>
              {v}
            </text>
            <path
              d={"M26 " + (145 - 4.5 * v) + "h300"}
              stroke="var(--ground)"
            />
          </g>
        ))}
        <polyline
          points={range(61)
            .map((i) => [26 + 5 * i, 145 - pressure(i + 10) * 4.5].join(","))
            .join(" ")}
          stroke="currentColor"
          strokeWidth="2"
        />
        {[10, 30, 50, 70].map((v) => (
          <text key={v} x={5 * v - 31} y="166">
            {v}°
          </text>
        ))}
        {[s.hot, s.cold].every((v) => v >= 10 && v <= 70) && (
          <path
            stroke="var(--ink)"
            d={
              "M332 " +
              (145 - pressure(s.hot) * 4.5) +
              "h7V" +
              (145 - pressure(s.cold) * 4.5) +
              "h-7"
            }
          />
        )}
        {[s.hot, s.cold, t].map((v, i) => {
          if (pressure(v) == null || v < 10 || v > 70) return null;
          let x = 26 + 5 * (v - 10),
            y = 145 - pressure(v) * 4.5,
            c = ["var(--hot)", "var(--cold)", "currentColor"][i];
          return (
            <g key={i} stroke={c}>
              <path d={"M26 " + y + "H" + x + "V145"} strokeDasharray="3 4" />
              <circle
                cx={x}
                cy={y}
                r="5"
                fill={i === 2 ? "var(--pane)" : c}
                strokeWidth="2"
              />
            </g>
          );
        })}
      </svg>
      <label>
        Model probe　{t} °C · {fmt(pressure(t), 2)} kPa
        <input
          type="range"
          min="10"
          max="70"
          value={t}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
    </section>
  );
}
export function Duties({ s, meta }) {
  return (
    <>
      <b>Commanded duty</b>
      {Object.entries<number>(s.duty ?? {}).map(([k, v]) => (
        <div className="duty" key={k}>
          <span>{k}</span>
          <div>
            <i style={{ width: (v ?? 0) * 100 + "%" }} />
            <em style={{ left: meta?.duty[k] * 100 + "%" }} />
          </div>
          {v == null ? "—" : Math.round(v * 100) + "%"}
        </div>
      ))}
      <small>Vertical mark · configured duty</small>
      <details>
        <summary>Heater waveform · modelled</summary>
        <svg viewBox="0 0 300 45">
          <path
            fill="none"
            stroke="var(--hot)"
            strokeWidth="2"
            d={range(3)
              .map(
                (i) =>
                  "M" +
                  i * 100 +
                  " 38v-30h" +
                  100 * s.duty.heater +
                  "v30H" +
                  (i + 1) * 100,
              )
              .join("")}
          />
        </svg>
        {meta?.pwm} Hz · three periods
      </details>
    </>
  );
}
export function Raw({ s }) {
  return (
    <section>
      <b>Raw sample</b>
      <table>
        <tbody>
          {Object.entries(s).map(([k, v]) => (
            <tr key={k}>
              <th>{k}</th>
              <td>{JSON.stringify(v)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
export function Runs({ api, seq }) {
  const [list, L] = useState([]),
    [rows, R] = useState([]),
    [other, O] = useState([]),
    [i, I] = useState(0),
    [speed, S] = useState(1),
    [play, P] = useState(false),
    [error, E] = useState(""),
    [id, D] = useState(""),
    [second, B] = useState("");
  useEffect(() => {
    api("runs")
      .then(L)
      .catch((e) => E(e.message));
  }, [seq]);
  useEffect(() => {
    let active = true;
    R([]);
    I(0);
    P(false);
    if (id)
      api("runs/" + id + ".csv")
        .then((c) => {
          if (active) R(parse(c, id));
        })
        .catch((e) => E(e.message));
    return () => {
      active = false;
    };
  }, [id]);
  useEffect(() => {
    let active = true;
    O([]);
    if (second)
      api("runs/" + second + ".csv")
        .then((c) => {
          if (active) O(parse(c, second));
        })
        .catch((e) => E(e.message));
    return () => {
      active = false;
    };
  }, [second]);
  useEffect(() => {
    if (!play) return;
    if (i >= rows.length - 1) {
      P(false);
      return;
    }
    let timer = setTimeout(
      () => I(i + 1),
      Math.max(
        16,
        (Date.parse(rows[i + 1].time) - Date.parse(rows[i].time)) / speed,
      ),
    );
    return () => clearTimeout(timer);
  }, [i, play, speed, rows]);
  const options = list.map((v) => <option key={v}>{v}</option>);
  return (
    <>
      <section>
        <h2>Replay · Recorded samples</h2>
        {error}
        <div className="buttons">
          <select
            aria-label="Run"
            value={id}
            onChange={(e) => {
              D(e.target.value);
              B("");
            }}
          >
            <option value="">
              {list.length ? "Choose a run" : "No runs yet"}
            </option>
            {options}
          </select>
          {id && (
            <>
              <button
                onClick={async () => {
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(
                    new Blob([await api("runs/" + id + ".csv")]),
                  );
                  a.download = id + ".csv";
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
                }}
              >
                CSV
              </button>
              <select
                aria-label="Compare"
                value={second}
                onChange={(e) => B(e.target.value)}
              >
                <option value="">Compare with…</option>
                {options.filter(
                  (o) =>
                    String(o.key).startsWith("sim-") &&
                    id.startsWith("sim-") &&
                    o.key !== id,
                )}
              </select>
            </>
          )}
        </div>
        {rows[i] && (
          <>
            <input
              aria-label="Sample"
              type="range"
              min="0"
              max={rows.length - 1}
              value={i}
              onChange={(e) => {
                P(false);
                I(+e.target.value);
              }}
            />
            <button
              onClick={() => {
                if (i === rows.length - 1) I(0);
                P(!play);
              }}
            >
              {play ? "Pause" : "Play"}
            </button>{" "}
            <select
              aria-label="Speed"
              value={speed}
              onChange={(e) => S(+e.target.value)}
            >
              {[1, 10, 60].map((x) => (
                <option key={x} value={x}>
                  {x}×
                </option>
              ))}
            </select>{" "}
            {rows[i].time} · {rows[i].state} · Ends in {rows.at(-1).state}
          </>
        )}
      </section>
      {rows[i] && (
        <div className="layout">
          <div>
            <Section
              s={rows[i]}
              replay
              label={
                id.startsWith("sim-") ? "Replay · Simulated" : "Replay · Legacy"
              }
            />
            <Chart rows={rows.slice(0, i + 1)} other={other} />
          </div>
          <div>
            <section>
              <b>Duty timeline</b>
              {Object.keys(rows[i].duty).map((k) => (
                <div key={k}>
                  {k}
                  <svg viewBox="0 0 300 18">
                    {rows.map(
                      (s, j) =>
                        s.duty[k] != null && (
                          <rect
                            key={j}
                            x={(300 * j) / rows.length}
                            width={300 / rows.length}
                            height={16 * s.duty[k]}
                            fill={j === i ? "var(--hot)" : "var(--water)"}
                          />
                        ),
                    )}
                  </svg>
                </div>
              ))}
            </section>
            <section>
              <Power s={rows[i]} rows={rows.slice(0, i + 1)} />
            </section>
            <Raw s={rows[i]} />
          </div>
        </div>
      )}
    </>
  );
}
