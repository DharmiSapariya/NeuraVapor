import React, { useState } from "react";
import { pressure } from "./model.ts";
import { fmt, range } from "./Section";
export function Chart({ rows, other = [], playhead = -1 }) {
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
      <svg
        className="timeChart"
        viewBox={playhead < 0 ? "0 0 560 165" : "0 0 560 269"}
        fill="none"
      >
        {playhead >= 0 && (
          <>
            {" "}
            {Object.keys(rows[playhead].duty).map((k, j) => (
              <g key={k}>
                <text x="0" y={187 + j * 24}>
                  {k}
                </text>
                {rows.map((s, i) => {
                  const w = (510 * elapsed(rows, i)) / max;
                  return (
                    s.duty[k] != null && (
                      <rect
                        key={i}
                        x={36 + w}
                        width={
                          i === rows.length - 1
                            ? 1
                            : (Math.min(
                                4,
                                elapsed(rows, i + 1) - elapsed(rows, i),
                              ) *
                                510) /
                              max
                        }
                        y={176 + j * 24}
                        height="13"
                        fill="var(--water)"
                        opacity={s.duty[k]}
                      />
                    )
                  );
                })}
              </g>
            ))}
            <path
              d={"M" + (36 + (elapsed(rows, playhead) * 510) / max) + " 0v264"}
              stroke="var(--ink)"
              strokeWidth="1.6"
            />
          </>
        )}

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
