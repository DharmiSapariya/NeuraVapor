import { waterMix, pressure, drops } from "./model";
const Cut = React.lazy(() => import("./Cut"));
import dims from "../../data/rig.dimensions.json";
import React, { useState } from "react";
import { emission, seed, pore, delta } from "./model.ts";
export const range = (n) => Array.from({ length: n }, (_, i) => i);
export const fmt = (n, d = 1) => (Number.isFinite(n) ? n.toFixed(d) : "—");
const walk = [
  [
    "M07",
    "Heat input",
    "The resistor heats the block. Duty describes the command, not measured watts.",
  ],
  [
    "M08",
    "Block and probe",
    "The hot probe reads the block. The membrane surface can be cooler.",
  ],
  [
    "M04",
    "Warm loop",
    "The pump circulates feed water. Flow must be confirmed before heating.",
  ],
  [
    "M12",
    "Membrane",
    "Liquid stays at the pore entrance. Vapour can cross the gap.",
  ],
  [
    "M13",
    "Vapour",
    "The pressure difference drives transfer. The dots model that difference.",
  ],
  [
    "M18",
    "Condensation",
    "Vapour cools at the plate. Droplets illustrate collection.",
  ],
  [
    "M23",
    "Energy balance",
    "The heater supplies energy and the cold stage removes it. Losses reduce the amount collected.",
  ],
];
async function exportSVG() {
  const el = document.querySelector("#section") as SVGSVGElement;
  const copy = el.cloneNode(true) as SVGSVGElement;
  const nodes = el.querySelectorAll("*");
  copy.querySelectorAll("*").forEach((e, i) => {
    let s = getComputedStyle(nodes[i]);
    for (const p of [
      "fill",
      "stroke",
      "color",
      "font-size",
      "font-family",
      "stroke-width",
      "opacity",
      "background-color",
    ]) {
      let v = s.getPropertyValue(p);
      if (v.includes("url(")) continue;
      (e as SVGElement).style.setProperty(p, v);
    }
  });
  copy.setAttribute("width", "800");
  copy.setAttribute("height", "440");
  copy.querySelectorAll("animate").forEach((e) => e.remove());
  let img = new Image();
  img.src =
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(new XMLSerializer().serializeToString(copy));
  await img.decode();
  let c = document.createElement("canvas");
  c.width = 1600;
  c.height = 880;
  c.getContext("2d").drawImage(img, 0, 0, 1600, 880);
  let a = document.createElement("a");
  a.href = c.toDataURL();
  a.download = "Dewline-section.png";
  a.click();
}
export function Section({ s, label, replay = false }) {
  const [cut, C] = useState(!replay);
  const [step, go] = useState(-1),
    [trail, trails] = useState(false),
    [pause, freeze] = useState(false);
  const r = seed(s.run_id),
    rate = emission(s),
    motion =
      !pause &&
      !replay &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const id = walk[step]?.[0],
    mark = (x) => (id === x ? "focus" : "");
  const now = Date.parse(s.time) || 0;
  const start = s.run_id?.match(/^sim-(....)(..)(..)-(..)(..)(..)/);
  const seconds = start
    ? Math.max(
        0,
        (now -
          new Date(
            +start[1],
            +start[2] - 1,
            +start[3],
            +start[4],
            +start[5],
            +start[6],
          ).getTime()) /
          1000,
      )
    : 0;
  return (
    <section className="sheet">
      <div className="line">
        <b>A–A　 Membrane section</b>
        <small>{label} · Uncalibrated</small>
      </div>
      <div className="temps">
        {["hot", "cold"].map((k, i) => (
          <div key={k} className={k}>
            <small>
              {i
                ? s.cold == null
                  ? "No cold probe"
                  : "Cold probe"
                : "Hot block"}
            </small>
            <strong>
              {fmt(s[k])}°<small>C</small>
            </strong>
          </div>
        ))}
      </div>
      {cut ? (
        <React.Suspense fallback={<p>Loading cutaway…</p>}>
          <Cut
            s={s}
            label={label}
            trail={trail}
            pause={pause}
            onClose={() => C(false)}
          />
        </React.Suspense>
      ) : (
        <svg
          id="section"
          viewBox="0 0 800 440"
          role="img"
          aria-label={
            "Membrane section. " +
            label +
            " " +
            s.state +
            " hot " +
            fmt(s.hot) +
            " cold " +
            fmt(s.cold) +
            " degrees. " +
            (rate ? "Modelled vapour crossing" : "No tracers")
          }
          stroke="currentColor"
          fill="none"
          strokeWidth="1.5"
        >
          <defs>
            <pattern
              id="grid"
              width="25"
              height="25"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M25 0H0V25"
                stroke="var(--soft)"
                opacity=".18"
                strokeWidth=".8"
              />
            </pattern>
            <pattern
              id="cut"
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
            >
              <path d="M0 7L7 0" stroke="var(--soft)" strokeWidth=".9" />
            </pattern>
          </defs>
          <rect width="800" height="440" fill="var(--pane)" />
          <rect width="800" height="440" fill="url(#grid)" />
          <g className={mark("M23")}>
            <rect
              x="54"
              y="90"
              width="686"
              height="275"
              strokeDasharray="9 4 2 4"
            />
          </g>
          <g className={mark("M04")}>
            <path fill="url(#cut)" d="M137 105H335V117H152V338H335V350H137Z" />
            <path
              d="M152 123H335V338H152Z"
              stroke="var(--water)"
              fill={
                s.hot == null
                  ? "none"
                  : "color-mix(in srgb-linear, var(--hot) " +
                    waterMix(s.hot) * 100 +
                    "%,var(--cold))"
              }
            />
            {s.hot == null && (
              <text x="189" y="222">
                No reading
              </text>
            )}
            {range(5).map((i) => (
              <path
                key={i}
                stroke="var(--pane)"
                d={"M" + (175 + i * 30) + " 301v-150m-5 8l5 -8 5 8"}
                opacity={s.flow_ok && s.fresh ? 1 : 0}
              />
            ))}
            <text x="188" y="39">
              Warm loop
            </text>
            <path d="M225 48V119" />
          </g>
          <g className={mark("M08")}>
            <rect x="107" y="140" width="30" height="176" fill="url(#cut)" />
            <path d="M120 183V60H36" />
            <circle cx="120" cy="183" r="5" fill="var(--hot)" />
            <text x="35" y="49">
              Block
            </text>
          </g>
          <g className={mark("M07")} stroke="var(--hot)">
            <rect x="73" y="153" width="34" height="150" />
            <path d="M90 153v26l-9 8 18 14-18 14 18 14-18 14 18 14-9 8v38M90 303v81H28" />
            <text x="27" y="401">
              Resistor
            </text>
            {s.fresh &&
              s.duty?.heater > 0 &&
              range(3).map((i) => (
                <path
                  key={i}
                  d={"M110 " + (206 + i * 24) + "h52l-7 -5m7 5l-7 5"}
                />
              ))}
          </g>
          <g className={mark("M12")}>
            {range(13).map((i) => (
              <rect
                x="335"
                y={112 + i * 18}
                width="25"
                height="12"
                key={i}
                fill="url(#cut)"
              />
            ))}
            <path d="M347 110L381 70M347 340V381H282" />
            <text x="244" y="400">
              PTFE membrane
            </text>
            <circle cx="412" cy="49" r="38" fill="var(--pane)" />
            <path d="M401 13v25h26V15M401 85V60h26V83" fill="url(#cut)" />
            <path d="M401 38q12 11 0 22" stroke="var(--water)" />
            {range(3).map((i) => (
              <circle key={i} cx={414 + i * 11} cy="49" r="2" />
            ))}
            <text x="463" y="46">
              Liquid held out,
            </text>
            <text x="463" y="65">
              vapour passes
            </text>
          </g>
          <g className={mark("M13")} stroke="var(--water)">
            {range(Math.ceil(rate * 1.5)).map((i) => {
              let t = r() * 1.5,
                y = pore(i),
                x = 315 + ((now / 1000 + t) % 1.5) * 157;
              return (
                <g key={i}>
                  <circle cx={x} cy={y} r="1.8">
                    {motion && (
                      <animate
                        attributeName="cx"
                        from="315"
                        to="550"
                        begin={-t + "s"}
                        dur="1.5s"
                        repeatCount="indefinite"
                      />
                    )}
                  </circle>
                  {trail && (
                    <line x1={x} x2={x - 8} y1={y} y2={y}>
                      {motion &&
                        [0, 8].map((n, j) => (
                          <animate
                            key={j}
                            attributeName={"x" + (j + 1)}
                            from={315 - n}
                            to={550 - n}
                            begin={-t + "s"}
                            dur="1.5s"
                            repeatCount="indefinite"
                          />
                        ))}
                    </line>
                  )}
                </g>
              );
            })}
          </g>
          <g className={mark("M18")} stroke="var(--cold)">
            <rect x="550" y="105" width="17" height="233" fill="url(#cut)" />
            {drops(s.run_id, seconds, rate).map((d, i) => (
              <circle key={i} cx={550 - d.r} cy={d.y} r={d.r} />
            ))}
            <path d="M521 324v24h66v-24M558 167V77L591 36H644" />
            <circle cx="558" cy="167" r="5" />
            <text x="650" y="40">
              Cold plate
            </text>
          </g>
          <path d="M567 146h36v156h-36Z" fill="url(#cut)" />
          {range(11).map((i) => (
            <path key={i} d={"M603 " + (149 + i * 15) + "h36v5h-36"} />
          ))}
          <circle cx="690" cy="225" r="42" />
          <g>
            {motion && s.fresh && s.duty?.fan > 0 && (
              <animateTransform
                attributeName="transform"
                type="rotate"
                from="0 690 225"
                to="360 690 225"
                dur={0.5 / s.duty.fan + "s"}
                repeatCount="indefinite"
              />
            )}
            <circle cx="690" cy="225" r="8" />
            {range(5).map((i) => (
              <path
                key={i}
                transform={"rotate(" + i * 72 + " 690 225)"}
                d="M690 217q-26 -24 0 -30q14 1 5 33Z"
              />
            ))}
          </g>
          <path d="M585 304v80h56M690 267v57" />
          <text x="646" y="389">
            Peltier
          </text>
          <text x="677" y="342">
            Fan
          </text>
          <g className="dimension">
            <path d="M361 354h188m-8 -5l8 5-8 5m-172 0l-8 -5 8 -5" />
            <text x="393" y="378">
              {dims.K13?.gap_mm > 0 ? dims.K13.gap_mm + " mm" : "Vapour gap"}
            </text>
          </g>
          <path d="M0 411H800" />
          <text x="14" y="431">
            A–A　 Schematic · not to scale
          </text>
          <text x="782" y="431" textAnchor="end">
            {label}　{s.time ?? "No sample"}
          </text>
        </svg>
      )}
      <div className="line">
        {delta(s) != null ? (
          <b>
            {fmt(pressure(s.hot), 2)} − {fmt(pressure(s.cold), 2)} = Δp{" "}
            {fmt(delta(s), 2)} kPa
          </b>
        ) : (
          <b>Pressure difference unavailable</b>
        )}
        <span>Modelled · {fmt(rate, 0)} tracers/s</span>
      </div>
      <small>
        Vapour tracers are modelled from temperatures. Droplets are
        illustrative. Yield is unmeasured.
      </small>
      <div className="buttons">
        {!cut && !replay && (
          <button
            onClick={() => {
              go(-1);
              C(true);
            }}
          >
            3D cutaway
          </button>
        )}
        <button
          onClick={() => {
            C(false);
            go(step < 0 ? 0 : -1);
          }}
        >
          {step < 0 ? "Walk the process" : "End walk"}
        </button>
        <button aria-pressed={trail} onClick={() => trails(!trail)}>
          Trails
        </button>
        {!replay && (
          <button onClick={() => freeze(!pause)}>
            {pause ? "Resume" : "Pause"} motion
          </button>
        )}
        {!cut && <button onClick={exportSVG}>Save PNG</button>}
      </div>
      {step >= 0 && (
        <div className="walk">
          <strong>
            {step + 1}/7　{walk[step][1]}
          </strong>
          <p>{walk[step][2]}</p>
          <button disabled={!step} onClick={() => go(step - 1)}>
            Back
          </button>{" "}
          <button onClick={() => go(step === 6 ? -1 : step + 1)}>
            {step === 6 ? "Finish" : "Next"}
          </button>
        </div>
      )}
    </section>
  );
}
