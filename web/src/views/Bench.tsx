import { useState } from "react";
import { Section, fmt } from "../Section";
import Power from "../Power";
import { Chart, Duties, Pressure, Raw } from "../Instruments";
import { Start } from "../app/Header";
import type { Telemetry } from "../data/useTelemetry";
import type { Keyboard } from "../app/useKeyboard";
export function Bench({
  telemetry,
  keys,
  scenario,
  scenarioSet,
}: {
  telemetry: Telemetry;
  keys: Keyboard;
  scenario: string;
  scenarioSet: (v: string) => void;
}) {
  const {
    sample: s,
    raw: sample,
    link,
    label,
    meta,
    rows,
    draft,
    setDraft,
    send,
  } = telemetry;
  const [tab, change] = useState(0);
  const lost = link === "lost";
  const { table, setTable } = keys;
  return (
    <>
      <div className="layout work">
        <div className={"status " + (s.state === "FAULT" ? "trip" : "")}>
          {!s.fresh
            ? "Waiting for fresh readings."
            : s.state === "FAULT"
              ? s.fault
              : s.state === "RUNNING"
                ? s.flow_ok
                  ? "Running. Flow confirmed."
                  : "Running, waiting for flow. Heater and Peltier are off."
                : "Idle. Heater and Peltier are off."}
        </div>
        <div className={lost ? "offline" : ""}>
          {table ? <Raw s={sample} /> : <Section s={s} label={label} />}
        </div>
        <section className="controls">
          <div className="target">
            <div className="line">
              <b>Run controls</b>

            </div>
            <label>
              Setpoint · °C
              <input
                disabled={!s.fresh}
                type="range"
                min="30"
                max="60"
                value={draft ?? s.target}
                onChange={(e) => setDraft(+e.target.value)}
                onPointerUp={(e) =>
                  send("setpoint", {
                    value: +e.currentTarget.value,
                  })
                }
                onKeyUp={(e) => {
                  if (draft != null) send("setpoint", { value: draft });
                }}
              />
            </label>
            <div className="buttons">
              <button
                aria-label="Decrease setpoint"
                disabled={!s.fresh}
                onClick={() => send("setpoint", { value: s.target - 1 })}
              >
                −
              </button>
              <input
                aria-label="Numeric setpoint"
                type="number"
                min="30"
                max="60"
                disabled={!s.fresh}
                value={draft ?? s.target}
                onChange={(e) => setDraft(+e.target.value)}
                onBlur={() => {
                  if (draft != null) send("setpoint", { value: draft });
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
              />
              <button
                aria-label="Increase setpoint"
                disabled={!s.fresh}
                onClick={() => send("setpoint", { value: s.target + 1 })}
              >
                +
              </button>
              <Start telemetry={telemetry} />
              {s.state === "FAULT" && (
                <button disabled={!s.fresh} onClick={() => send("clear")}>
                  Clear fault
                </button>
              )}
            </div>
            <small>
              {!s.fresh
                ? "Start requires fresh data."
                : s.state === "IDLE"
                  ? telemetry.source.ready
                  : "Start requires the idle state."}
            </small>
          </div>
          <hr />
          <div>
            <label htmlFor="scenario">Fault scenario</label>
            <select
              id="scenario"
              aria-label="Scenario"
              value={scenario}
              onChange={(e) => {
                scenarioSet(e.target.value);
                send("simulation", {
                  scenario: e.target.value,
                });
              }}
            >
              {Object.entries({
                normal: "Normal",
                blocked: "Blocked flow",
                missing: "No cold probe",
                low: "Low water",
                failure: "Sensor failure",
                overheat: "Over-temperature",
              }).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <p>Restore normal readings before clearing a fault.</p>
          </div>
          <button onClick={() => setTable(!table)}>
            {table ? "Drawing" : "Table view"}
          </button>
        </section>
      </div>
      <div className="bottom">
        <Chart rows={rows} />
        <Pressure s={s} />
        <section className="interlocks">
          <b>Interlocks · controller readings</b>
          <div className="line">
            Sensor sample<b>{s.fresh ? "Fresh" : "Open"}</b>
          </div>
          {[
            [
              "Hot below " + meta.limits.hot + " °C",
              s.hot,
              s.hot < meta.limits.hot,
            ],
            [
              "Water ≥ " + meta.limits.water,
              s.water,
              s.water >= meta.limits.water,
            ],
            ["Flow ≥ " + meta.limits.flow + " L/min", s.flow, s.flow_ok],
          ].map(([k, v, ok]) => (
            <div key={k} className="line">
              {k}
              <b>
                {v ?? "—"} ·{" "}
                {v == null || !s.fresh ? "Unknown" : ok ? "Pass" : "Open"}
              </b>
            </div>
          ))}
        </section>
        <section className="more">
          <div className="buttons">
            {["Duties", "State diagram", "Energy and collection", "Table"].map(
              (label, i) => (
                <button
                  key={label}
                  aria-pressed={tab === i}
                  onClick={() => change(i)}
                >
                  {label}
                </button>
              ),
            )}
          </div>
          {
            [
              <Duties s={s} meta={meta} />,
              <div>
                <b>State transitions</b>
                <svg
                  viewBox="0 0 310 135"
                  role="img"
                  aria-label="State transitions"
                >
                  <path
                    stroke="var(--soft)"
                    fill="none"
                    d="M89 18H208l-6 -4m6 4l-6 4M208 37H89l6 -4m-6 4l6 4M48 48L119 95l-8 -1m8 1l-2 -8M262 48L192 95l8 -1m-8 1l2 -8M104 118H24V48l-4 8m4 -8l4 8"
                  />
                  {[
                    ["IDLE", 48, 27],
                    ["RUNNING", 262, 27],
                    ["FAULT", 155, 113],
                  ].map(([k, x, y]: any) => (
                    <g key={k}>
                      <rect
                        x={x - 41}
                        y={y - 18}
                        width={82}
                        height={36}
                        fill={s.state === k ? "var(--ground)" : "var(--pane)"}
                        stroke={s.state === k ? "var(--water)" : "var(--soft)"}
                        strokeWidth={s.state === k ? 3 : 1}
                      />
                      <text x={x} y={y + 5} textAnchor="middle">
                        {k}
                      </text>
                    </g>
                  ))}
                  <text x="130" y="14">
                    Start
                  </text>
                  <text x="130" y="54">
                    Stop
                  </text>
                  <text x="32" y="110">
                    Clear
                  </text>
                  <text x="202" y="67">
                    Trip
                  </text>
                </svg>
                {meta.transitions.map(([a, b, c]) => (
                  <p key={a + b}>
                    {a} → {b} → {c}
                  </p>
                ))}
              </div>,
              <section>
                <h3>Energy and collection</h3>
                <Power s={s} />
                <h3>
                  {fmt(s.collected_ml)} mL · {telemetry.source.entry}
                </h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    send("collected", {
                      ml: Number(new FormData(e.currentTarget).get("ml")),
                    });
                    e.currentTarget.reset();
                  }}
                  className="buttons"
                >
                  <input
                    aria-label="Millilitres"
                    name="ml"
                    type="number"
                    min="0"
                    max="1000"
                    required
                    step="any"
                    placeholder="mL"
                  />
                  <button disabled={!s.run_id}>Add</button>
                  <button
                    type="button"
                    disabled={!s.run_id}
                    onClick={() => send("collected/reset")}
                  >
                    Reset
                  </button>
                </form>
              </section>,
              <Raw s={sample} />,
            ][tab]
          }
        </section>
      </div>
    </>
  );
}
