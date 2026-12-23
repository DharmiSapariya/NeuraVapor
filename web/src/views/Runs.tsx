import Power from "../Power";
import { useEffect, useState } from "react";
import { parse } from "../model";
import { Section } from "../Section";
import { Chart, Raw } from "../Instruments";
function runLabel(id: string) {
  return id === "sim-sample-clean"
    ? "Sample, simulated · Clean run"
    : id === "sim-sample-blocked"
      ? "Sample, simulated · Blocked flow"
      : id;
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
  const options = list.map((v) => (
    <option key={v} value={v}>
      {runLabel(v)}
    </option>
  ));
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
                id.startsWith("sim-sample-")
                  ? "Replay · Sample, simulated"
                  : id.startsWith("sim-")
                    ? "Replay · Simulated"
                    : "Replay · Legacy"
              }
            />
            {second && <small>Comparison · {runLabel(second)}</small>}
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
