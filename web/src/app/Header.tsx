import { site } from "../data/client";
import { fmt } from "../Section";
import type { Telemetry } from "../data/useTelemetry";
import type { Keyboard } from "./useKeyboard";
import type { useRoute } from "./router";
export function Start({ telemetry }: { telemetry: Telemetry }) {
  const { sample: s, send } = telemetry;
  return (
    <button
      disabled={!s.fresh || s.state !== "IDLE"}
      className="start"
      onClick={() => send("start")}
    >
      Start
    </button>
  );
}
export function Header({
  telemetry,
  keys,
  route,
  dark,
  theme,
}: {
  telemetry: Telemetry;
  keys: Keyboard;
  route: ReturnType<typeof useRoute>;
  dark: boolean;
  theme: (v: boolean) => void;
}) {
  const { connected, raw: sample, label, age, polls, send } = telemetry;
  const { stop } = keys;
  const { bench, page } = route;
  return (
    <header>
      <a href="#bench" className="logo">
        NeuraVapour
      </a>
      {connected && (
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
            {label}{" "}
            {site && (
              <select
                className="simSpeed"
                aria-label="Simulation speed"
                value={telemetry.speed}
                onChange={(e) =>
                  telemetry.setSpeed(Number(e.target.value) as 1 | 4 | 10)
                }
              >
                {[1, 4, 10].map((v) => (
                  <option key={v} value={v}>
                    {v}×
                  </option>
                ))}
              </select>
            )}{" "}
            · {fmt(age)} s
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
          try {
            localStorage.theme = dark ? "light" : "dark";
          } catch {
            /* Theme remains available in memory */
          }
          theme(!dark);
        }}
      >
        {dark ? "Light" : "Dark"}
      </button>
      {connected && (
        <>
          {page === "runs" && <Start telemetry={telemetry} />}
          <button ref={stop} className="stop" onClick={() => send("stop")}>
            ■　Stop
          </button>
        </>
      )}
    </header>
  );
}
