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
export function Runs({ api, seq, clean = false }) {
  const [list, L] = useState([]),
    [rows, R] = useState([]),
    [other, O] = useState([]),
    [i, I] = useState(0),
    [speed, S] = useState(1),
    [play, P] = useState(false),
    [error, E] = useState(""),
    [id, D] = useState(clean ? "sim-sample-clean" : ""),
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
  const [summaries, save] = useState<Record<string, string>>({});
  useEffect(() => {
    let active = true;
    for (const key of list.slice(0, 12))
      if (key.startsWith("sim-"))
        api("runs/" + key + ".csv")
          .then((data) => {
            if (!active) return;
            const a = parse(data, key);
            if (!a.length) return;
            const seconds = Math.round(
              (Date.parse(a.at(-1).time) - Date.parse(a[0].time)) / 1000,
            );
            const peak = a.reduce(
              (max, row) => Math.max(max, row.hot ?? -Infinity),
              -Infinity,
            );
            save((prev) => ({
              ...prev,
              [key]:
                seconds +
                " s · " +
                (Number.isFinite(peak)
                  ? peak.toFixed(1) + " °C"
                  : "No hot probe") +
                " · " +
                (a.at(-1).fault || a.at(-1).state),
            }));
          })
          .catch(() => {});
    return () => {
      active = false;
    };
  }, [list]);
  const options = list.map((v) => (
    <option key={v} value={v}>
      {runLabel(v)}
    </option>
  ));
  return (
    <div className="archive">
      <aside>
        {list.map((k) => (
          <button
            key={k}
            aria-pressed={k === id}
            onClick={() => {
              D(k);
              B("");
            }}
          >
            {runLabel(k)}
            <small>{summaries[k]}</small>
          </button>
        ))}
      </aside>
      <div>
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
        </section>
        {rows[i] && (
          <div className="replay">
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
              <section>
                {" "}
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
                    {rows[i].time} · {rows[i].state} · Ends in{" "}
                    {rows.at(-1).state}
                  </>
                )}
              </section>
              {second && <small>Comparison · {runLabel(second)}</small>}
              <Chart rows={rows} other={other} playhead={i} />
            </div>
            <div>
              <section>
                <Power s={rows[i]} rows={rows.slice(0, i + 1)} />
              </section>
              <Raw s={rows[i]} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
