import Power from "./Power";
import React, { useState, useEffect, useRef, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { Section, fmt } from "./Section";
import { Chart, Duties, Pressure, Raw, Runs } from "./Instruments";
import { fresh } from "./model.ts";
import "./style.css";
const Hall = lazy(() => import("./Hall"));
const Rig = lazy(() => import("./Rig"));
const Rain = lazy(() =>
  import("@designcodeio/threeui/components/CondensationBackground").then(
    (m) => ({ default: m.CondensationBackground }),
  ),
);
export async function api(path, body?) {
  const r = await fetch("/api/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      "X-Token": sessionStorage.token ?? "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(3600),
  });
  if (!r.ok)
    throw Error((await r.json().catch(() => ({}))).error ?? r.statusText);
  return path.endsWith(".csv") ? r.text() : r.json();
}
function App() {
  const [route, routeTo] = useState(location.hash.slice(1)),
    [dark, theme] = useState(localStorage.theme === "dark"),
    [token, T] = useState(sessionStorage.token ?? ""),
    [meta, M] = useState<any>(),
    [sample, A] = useState<any>(),
    [at, B] = useState(0),
    [now, N] = useState(performance.now()),
    [rows, R] = useState([]),
    [polls, Q] = useState([]),
    [msg, E] = useState(""),
    [draft, D] = useState<number>(),
    [table, V] = useState(false),
    [loading, H] = useState(false),
    [retry, U] = useState(0),
    [scenario, scenarioSet] = useState("normal");
  const help = useRef<HTMLDialogElement>(null);
  const [labels, showLabels] = useState(true),
    [dims, showDims] = useState(true),
    [visible, setVisible] = useState(!document.hidden);
  const stop = useRef<HTMLButtonElement>(null);
  const [page, id] = route.replace(/^rig-/, "rig/").split("/");
  useEffect(() => {
    const hash = () => {
        routeTo(location.hash.slice(1));
        scrollTo(0, 0);
      },
      key = (e) => {
        if (
          e.altKey ||
          e.metaKey ||
          e.ctrlKey ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) ||
          help.current?.open
        )
          return;
        switch (e.key.toLowerCase()) {
          case "?":
            help.current?.showModal();
            break;
          case "t":
            V((v) => !v);
            break;
          case "l":
            showLabels((v) => !v);
            break;
          case "d":
            showDims((v) => !v);
            break;
        }
        if (
          e.key.toLowerCase() === "s" &&
          !["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) &&
          !e.ctrlKey &&
          !e.metaKey
        )
          stop.current?.focus();
      };
    const visibility = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("hashchange", hash);
    window.addEventListener("keydown", key);
    let timer = setInterval(() => N(performance.now()), 500);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      clearInterval(timer);
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    if (!token || !visible) return;
    let active = true,
      timer,
      delay = setTimeout(() => {
        if (active) H(true);
      }, 400);
    async function poll() {
      try {
        if (!meta) {
          let m = await api("meta");
          if (active) M(m);
        }
        const a = await api("status");
        if (!active) return;
        A(a);
        B(performance.now());
        Q((q) => [...q.slice(-29), true]);
        R((r) =>
          r.at(-1)?.seq === a.seq && r.at(-1)?.state === a.state
            ? r
            : [...r.slice(-299), a],
        );
      } catch (e) {
        if (active) {
          Q((q) => [...q.slice(-29), false]);
          E(e.message);
        }
      } finally {
        clearTimeout(delay);
        if (active) {
          H(false);
          timer = setTimeout(poll, 1000);
        }
      }
    }
    poll();
    return () => {
      active = false;
      clearTimeout(timer);
      clearTimeout(delay);
    };
  }, [retry, token, !!meta, visible]);
  const good = fresh(sample, Math.max(0, now - at)),
    lost = polls.at(-1) === false || now - at > 5500;
  const s = { ...sample, fresh: good && !lost };
  const label = lost ? "No signal" : !good ? "Stale" : "Simulated";
  async function send(p, b = {}) {
    E(p === "stop" ? "Stopping…" : "Sending…");
    try {
      let a = await api(p, b);
      E(
        p === "stop"
          ? "Stopped"
          : p === "setpoint"
            ? "Setpoint " + a.msg + " °C"
            : p === "simulation"
              ? "Scenario updated"
              : (a.msg ?? "Recorded"),
      );
      U((x) => x + 1);
    } catch (e) {
      E(
        e.message +
          (p === "stop"
            ? ". Cut the 12 V supply if the rig is still running."
            : ""),
      );
    } finally {
      D(undefined);
    }
  }
  const start = (
    <button
      disabled={!s.fresh || s.state !== "IDLE"}
      className="start"
      onClick={() => send("start")}
    >
      Start
    </button>
  );
  const bench = !["rig", "parts", "runs", "hall"].includes(page);
  function forget() {
    sessionStorage.removeItem("token");
    T("");
    A(null);
    M(null);
    R([]);
    Q([]);
    E("");
    H(false);
  }
  return (
    <div className={dark ? "dark app" : "app"}>
      <header>
        <a href="#bench" className="logo">
          NeuraVapour
        </a>
        {token && (
          <nav>
            {["Bench", "Rig", "Runs", "Hall"].map((k, i) => (
              <a
                key={k}
                className={
                  (i === 0 ? bench : page === k.toLowerCase()) ? "here" : ""
                }
                href={"#" + k.toLowerCase()}
              >
                {k}
              </a>
            ))}
          </nav>
        )}
        <div className="spacer" />
        {sample && (
          <div className="meter">
            <small>
              {label} ·{" "}
              {s.sample_age_s == null
                ? "—"
                : fmt(s.sample_age_s + Math.max(now - at, 0) / 1000)}{" "}
              s
            </small>
            <div>
              {polls.map((v, i) => (
                <i key={i} className={v ? "ok" : ""} />
              ))}
            </div>
          </div>
        )}
        <button
          onClick={() => {
            localStorage.theme = dark ? "light" : "dark";
            theme(!dark);
          }}
        >
          {dark ? "Light" : "Dark"}
        </button>
        {token && (
          <>
            {page === "runs" && start}
            <button ref={stop} className="stop" onClick={() => send("stop")}>
              ■　Stop
            </button>
          </>
        )}
      </header>
      {token && page === "hall" && (
        <div className="simBand">Everything on this view is simulated.</div>
      )}
      <dialog ref={help}>
        <h2>Keyboard controls</h2>
        <p>S · Focus Stop</p>
        <p>T · Table view</p>
        <p>L · Drawing labels</p>
        <p>D · Gap dimension</p>
        <p>E · Explode rig</p>
        <p>0 · Reset rig</p>
        <p>Escape · Clear selection or close help</p>
        <button onClick={() => help.current.close()}>Close</button>
      </dialog>
      <main
        className={(labels ? "" : "hideLabels ") + (dims ? "" : "hideDims")}
      >
        {msg && (
          <div role="alert" className="notice">
            {msg} <button onClick={() => E("")}>Dismiss</button>
          </div>
        )}
        {!token ? (
          <form
            className="login"
            onSubmit={(e) => {
              e.preventDefault();
              sessionStorage.token = String(
                new FormData(e.currentTarget).get("token"),
              );
              T(sessionStorage.token);
            }}
          >
            <small>Dewline　 /　 Simulation</small>
            <h1>Membrane distillation bench</h1>
            <p>
              Connect to the local simulator. The default simulation token is{" "}
              <code>test</code>.
            </p>
            <label>
              Access token
              <input type="password" required name="token" autoComplete="off" />
            </label>
            <button className="start">Connect</button>
          </form>
        ) : (
          <>
            {!sample ? (
              <section>
                {loading &&
                  !matchMedia("(prefers-reduced-motion: reduce)").matches && (
                    <Suspense>
                      <Rain />
                    </Suspense>
                  )}
                Waiting for {meta ? "first reading" : "configuration"}…
              </section>
            ) : (
              <>
                <div className="line heading">
                  <h1>
                    {bench
                      ? "Membrane bench"
                      : page === "runs"
                        ? "Run archive"
                        : page === "hall"
                          ? "Cooling hall"
                          : "Rig atlas"}
                  </h1>
                  <span aria-live="polite">
                    Simulator · {s.state} {s.run_id ? " / " + s.run_id : ""}
                  </span>
                </div>
                {lost && (
                  <div role="alert">
                    Cannot reach the rig · Last sample {s.time}
                  </div>
                )}
                {s.state === "FAULT" && (
                  <div role="alert">
                    {s.fault} ·{" "}
                    {s.fault.includes("flow")
                      ? "Check circulation."
                      : s.fault.includes("water")
                        ? "Check the tank level."
                        : s.fault.includes("temperature")
                          ? "Wait for the block to cool."
                          : "Inspect sensor readings."}
                  </div>
                )}
                <Suspense fallback={<section>Loading geometry…</section>}>
                  {page === "runs" ? (
                    <Runs api={api} seq={s.run_id} />
                  ) : page === "hall" ? (
                    <Hall dark={dark} s={s} label={label} />
                  ) : !bench ? (
                    <Rig
                      id={id}
                      dark={dark}
                      solo={page === "parts"}
                      meta={meta}
                    />
                  ) : (
                    <>
                      <div className="layout">
                        <div className={lost ? "offline" : ""}>
                          {table ? (
                            <Raw s={sample} />
                          ) : (
                            <Section s={s} label={label} />
                          )}
                        </div>
                        <section className="controls">
                          <div className="line">
                            <b>Run controls</b>
                            <span>{label}</span>
                          </div>
                          <label>
                            Setpoint · °C
                            <input
                              disabled={!s.fresh}
                              type="range"
                              min="30"
                              max="60"
                              value={draft ?? s.target}
                              onChange={(e) => D(+e.target.value)}
                              onPointerUp={(e) =>
                                send("setpoint", {
                                  value: +e.currentTarget.value,
                                })
                              }
                              onKeyUp={(e) => {
                                if (draft != null)
                                  send("setpoint", { value: draft });
                              }}
                            />
                          </label>
                          <div className="buttons">
                            <button
                              disabled={!s.fresh}
                              onClick={() =>
                                send("setpoint", { value: s.target - 1 })
                              }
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
                              onChange={(e) => D(+e.target.value)}
                              onBlur={() => {
                                if (draft != null)
                                  send("setpoint", { value: draft });
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") e.currentTarget.blur();
                              }}
                            />
                            <button
                              disabled={!s.fresh}
                              onClick={() =>
                                send("setpoint", { value: s.target + 1 })
                              }
                            >
                              +
                            </button>
                            {start}
                            {s.state === "FAULT" && (
                              <button
                                disabled={!s.fresh}
                                onClick={() => send("clear")}
                              >
                                Clear fault
                              </button>
                            )}
                          </div>
                          <small>
                            {!s.fresh
                              ? "Start requires fresh data."
                              : s.state === "IDLE"
                                ? "Ready to start the simulator."
                                : "Start requires the idle state."}
                          </small>
                          <hr />
                          <Duties s={s} meta={meta} />
                          <hr />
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
                            [
                              "Flow ≥ " + meta.limits.flow + " L/min",
                              s.flow,
                              s.flow_ok,
                            ],
                          ].map(([k, v, ok]) => (
                            <div key={k} className="line">
                              {k}
                              <b>
                                {v ?? "—"} ·{" "}
                                {v == null || !s.fresh
                                  ? "Unknown"
                                  : ok
                                    ? "Pass"
                                    : "Open"}
                              </b>
                            </div>
                          ))}
                          <details>
                            <summary>State transitions</summary>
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
                                    fill={
                                      s.state === k
                                        ? "var(--ground)"
                                        : "var(--pane)"
                                    }
                                    stroke={
                                      s.state === k
                                        ? "var(--water)"
                                        : "var(--soft)"
                                    }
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
                          </details>
                          <details>
                            <summary>Simulation scenarios</summary>
                            <select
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
                            <p>
                              Restore normal readings before clearing a fault.
                            </p>
                          </details>
                          <button onClick={() => V(!table)}>
                            {table ? "Drawing" : "Table view"}
                          </button>
                        </section>
                      </div>
                      <div className="bottom">
                        <Chart rows={rows} />
                        <Pressure s={s} />
                        <section>
                          <h3>Energy and collection</h3>
                          <Power s={s} />
                          <h3>{fmt(s.collected_ml)} mL · simulated entry</h3>
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              send("collected", {
                                ml: Number(
                                  new FormData(e.currentTarget).get("ml"),
                                ),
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
                        </section>
                      </div>
                    </>
                  )}
                </Suspense>
              </>
            )}
            <footer className="line">
              <button onClick={() => help.current.showModal()}>
                Keyboard help (?)
              </button>
              <small>Dewline　 /　 Simulation only · API v2</small>
              <button onClick={forget}>Forget token</button>
            </footer>
          </>
        )}
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
