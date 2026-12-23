import { Opening } from "./Opening";
import { Experiments } from "./Experiments";
import filmPoster from "./film.jpg";
import film from "../../../docs/frontend/preview/journey.mp4";
import { CenterUnderline } from "../fancy/underline-center";
import "pullcord/pullcord.css";
const PullCord = lazy(() =>
  import("pullcord").then((m) => ({ default: m.PullCord })),
);
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import diagram from "../../../assets/working-principle.svg";
import { heat, rackCount, defaultLoad } from "../heat";
import { pressure } from "../model";
const Stage = lazy(() => import("../stage/Stage"));
const names = [
  "Bench assembly",
  "Cooling hall",
  "Circulation",
  "PTFE membrane",
  "Vapour gap",
  "Condensation",
  "Experiments",
];
const difference = (v: number) => pressure(v) - pressure(22);
const poster = (
  <picture className="still">
    <source media="(orientation:portrait)" srcSet="/story/portrait.webp" />
    <img
      src="/story/wide.webp"
      alt="Three-quarter view of the simulated circulation loop and membrane assembly"
    />
  </picture>
);
const principle = (
  <img
    className="poster"
    src={diagram}
    alt="Warm loop, membrane and cold collector"
  />
);
export function About() {
  return (
    <article className="about">
      <h2>Water recovery from waste heat</h2>
      <p>
        NeuraVapor explores air-gap membrane distillation. We model the heat
        from a server hall with a small resistor. Water circulates over the
        block, vapour crosses a water-repellent membrane and a cooled plate
        collects the drops.
      </p>
      <figure className="methodFigure">
        <a href={diagram} aria-label="Open the full-size process diagram">
          {principle}
        </a>
        <figcaption>
          Warm water recirculates. Only vapour crosses the membrane in this
          model. <a href={diagram}>View full diagram ↗</a>
        </figcaption>
      </figure>
      <h2>What we built</h2>
      <p>
        A browser simulator connects a thermal model to a controller with flow,
        level and temperature interlocks. Explore the{" "}
        <a href="#rig">parts and wiring</a> or{" "}
        <a href="#runs?sample=clean">replay a sample</a>.
      </p>
      <h2>What remains open</h2>
      <p>
        We have no measured yield, energy per litre or water quality results. A
        pressure difference describes the driving force. It cannot tell us how
        much water reaches the collector.
      </p>
      <h2>Experiment plan</h2>
      <ol>
        <li>
          Verify the seals and calibrate both temperature probes and the flow
          sensor.
        </li>
        <li>
          Run three trials at each of five warm-side temperatures from 35 to 55
          °C. Keep the cold side and flow fixed. Include an unheated trial to
          account for condensation from room air.
        </li>
        <li>
          Weigh the condensate over a fixed interval. Record electrical energy
          for every load, including cooling, repeat each trial and report the
          spread.
        </li>
      </ol>
      <h2>Film walkthrough</h2>
      <video
        className="journeyFilm"
        aria-label="Silent tour of the seven stops"
        controls
        preload="none"
        playsInline
        poster={filmPoster}
        src={film}
      />
      <details>
        <summary>Read the film description</summary>
        <p>
          The bench gives way to a server hall. A pump sends warm water through
          a tube. At the membrane the view moves inside a pore. Vapour crosses
          the air gap and condenses on the cool surface. The tour ends with
          three experiments to try in the simulator.
        </p>
      </details>
      <h2>Credits and licences</h2>
      <p>Designed and built with love by Dharmi ♥</p>
      <a href="https://github.com/DharmiSapariya/NeuraVapor">
        Source code and licence ↗
      </a>{" "}
      ·{" "}
      <a href="https://github.com/DharmiSapariya/NeuraVapor/blob/main/THIRD_PARTY.md">
        Third-party credits ↗
      </a>
    </article>
  );
}
export function Story({ dark, theme }) {
  const toggle = () => {
    theme(!dark);
    try {
      localStorage.theme = dark ? "light" : "dark";
    } catch {}
  };
  const cinema = useRef<HTMLDialogElement>(null);
  const [watch, setWatch] = useState(false);
  const [chapter, set] = useState(0),
    [blocked, block] = useState(false),
    [warm, temp] = useState(55);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const nodes = Array.from(root.current.querySelectorAll("article"));
    const update = () => {
      let active = 0;
      nodes.forEach((n, i) => {
        if (
          n.getBoundingClientRect().top <=
          (innerWidth <= 800 ? innerHeight * 0.55 + 64 : innerHeight * 0.5)
        )
          active = i;
      });
      set(active);
      if (active !== 2) block(false);
    };
    update();
    addEventListener("resize", update);
    addEventListener("scroll", update, { passive: true });
    return () => {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, []);
  function go(i) {
    const target = root.current.querySelectorAll("article")[i];
    target.focus({ preventScroll: true });
    target.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  const link = (url, text) => (
    <a className="jump" href={"#" + url}>
      <CenterUnderline>{text} ↗</CenterUnderline>
    </a>
  );
  const points = Array.from({ length: 36 }, (_, i) => [
    10 + 8 * i,
    112 - 5 * difference(i + 25),
  ]);
  const chapters = [
    <>
      <h1>Water recovery from waste heat</h1>
      <p>
        Could heat from a server cooling loop drive membrane distillation? I
        modelled the loop with a resistor, a pump and a cooled plate.
      </p>
      <div className="buttons">
        <button className="primary" onClick={() => go(1)}>
          Follow one drop ↓
        </button>
        <button
          className="playFilm"
          onClick={() => {
            setWatch(true);
            cinema.current.showModal();
          }}
        >
          ▷ Watch the film
        </button>
      </div>
      <small>Browser simulation · Water yield has not been measured.</small>
    </>,
    <>
      <h2>Server heat load</h2>
      <p>
        The model starts with {rackCount} racks at {defaultLoad} kW each. Their
        combined heat load is
        <span className="big hot">
          {heat(defaultLoad, 75, 22, false).input} kW
        </span>
        A resistor represents the heat source at bench scale.
      </p>
      {link("hall?pump=off", "Try stopping the hall pump")}
    </>,
    <>
      <h2>Flow before heating</h2>
      <p>
        The pump circulates water through the heated block. A flow sensor
        reports back to the controller.{" "}
        <b>
          Heating and cooling only switch on when the water is confirmed moving.
        </b>
      </p>
      <button aria-pressed={blocked} onClick={() => block(!blocked)}>
        Block the tube · {blocked ? "On" : "Off"}
      </button>
      <p aria-live="polite">
        {blocked
          ? "Flow stopped. The controller disables heating."
          : "Water is circulating."}
      </p>
      {link("rig", "See each part")}
    </>,
    <>
      <h2>The PTFE membrane</h2>
      <p>
        In the model, the water-repellent PTFE membrane keeps liquid out of its
        pores. Water vapour diffuses through them while dissolved salts remain
        in the warm loop.
      </p>
      <small>Pores shown at enlarged scale. Water quality is untested.</small>
      {link("bench", "Look inside with the cut view")}
    </>,
    <>
      <h2>Vapour pressure across the gap</h2>
      <p>
        With the cold side at 22 °C, warming the other side from 35 to 55 °C
        raises the pressure difference from {difference(35).toFixed(2)} to{" "}
        {difference(55).toFixed(2)} kPa. That is a factor of{" "}
        {(difference(55) / difference(35)).toFixed(1)}.
      </p>
      <label>
        Warm side · {warm} °C　<b>{difference(warm).toFixed(2)} kPa</b>
        <input
          type="range"
          min="25"
          max="60"
          value={warm}
          onChange={(e) => temp(+e.target.value)}
        />
      </label>
      <svg
        className="pullPlot"
        viewBox="0 0 300 136"
        role="img"
        aria-label="Modelled pressure difference increases with temperature"
      >
        <polyline
          points={points.map((p) => p.join(",")).join(" ")}
          pathLength="1"
          stroke="var(--ink)"
          strokeWidth="2"
          fill="none"
        />
        {[35, 55, warm].map((t, i) => (
          <circle
            key={i}
            cx={points[t - 25][0]}
            cy={points[t - 25][1]}
            r={i === 2 ? 6 : 3}
            fill={i === 2 ? "var(--water)" : i ? "var(--hot)" : "var(--cold)"}
          />
        ))}
        <text x="5" y="133">
          25 °C
        </text>
        <text x="252" y="133">
          60 °C
        </text>
      </svg>
      <small>Modelled. Particle count is not water collected.</small>
      {link("bench", "Explore the pressure curve")}
    </>,
    <>
      <h2>Condensation</h2>
      <p>
        Vapour condenses on the cooled plate. In a physical test, we would weigh
        the collector before and after each run to estimate the recovery rate.
      </p>
      <div className="truth">
        {[
          ["Simulated", "Sensors, pump, heater and faults"],
          ["Modelled", "Pressure, tracers and hall heat balance"],
          ["Still to measure", "Yield, energy per litre, flow and leaks"],
        ].map(([a, b]) => (
          <div key={a}>
            <b>{a}</b>
            <br />
            {b}
          </div>
        ))}
      </div>
      {link("about", "Read the experiment plan")}
    </>,
    <>
      <h2>Test the controls</h2>
      <Experiments />
    </>,
  ];
  return (
    <div className="story" data-chapter={chapter} ref={root}>
      <Opening />
      <header>
        <a className="skip" href="#bench">
          Skip the story
        </a>
        <a className="logo" href="#" onClick={() => go(0)}>
          NeuraVapor
        </a>
        <div className="spacer" />
        <button
          className="cord"
          onClick={toggle}
          aria-label="Toggle theme"
          aria-pressed={dark}
          title={dark ? "Switch to daylight" : "Switch to dark mode"}
        >
          {dark ? "☀" : "◐"}
        </button>
        <a className="primary" href="#bench">
          <CenterUnderline>Open the bench ↗</CenterUnderline>
        </a>
      </header>
      {!matchMedia("(prefers-reduced-motion: reduce)").matches &&
        innerWidth >= 600 && (
          <Suspense>
            <PullCord
              onPull={toggle}
              pulled={dark}
              ariaLabel="Pull to change theme"
              noEntrance
            />
          </Suspense>
        )}
      <div className={"plate " + (chapter % 2 ? "reverse" : "")}>
        <div className="scientific">
          <div className="caption">
            Fig. 0{chapter + 1}　{names[chapter]}
          </div>
          <Suspense fallback={poster}>
            <Stage {...{ chapter, blocked, warm, dark, poster, root }} />
          </Suspense>
          <small>
            {chapter === 3
              ? "Pores enlarged many times. Not to scale."
              : chapter === 6
                ? "Choose an experiment"
                : "Scroll to follow the drop"}
          </small>
        </div>
      </div>
      {chapters.map((body, i) => (
        <article tabIndex={-1} key={i} data-active={chapter === i}>
          <div className="copy">
            <div className="eyebrow">
              {i ? "0" + i + "　 /　06" : "Air-gap membrane distillation"}
            </div>
            {body}
          </div>
        </article>
      ))}
      <section className="notebook" aria-labelledby="field-title">
        <small>Methodology　 /　 Air-gap membrane distillation</small>
        <h2 id="field-title">How to test the model</h2>
        <p>
          Two measurements matter here. How much water came from the warm loop,
          and how much energy did collection require?
        </p>
        {[
          [
            "Why leave an air gap?",
            "The gap keeps the cold plate away from the warm membrane. It slows heat loss by conduction, but vapour has farther to travel. Comparing two gap widths at the same inlet temperatures would reveal that trade-off.",
          ],
          [
            "What does the pressure curve tell us?",
            "Raise the warm-side temperature while the cold side stays at 22 °C. The saturation pressure difference increases. To turn that difference into a flow rate we would also need the membrane area, pore geometry and resistance of the air gap.",
          ],
          [
            "Could the water have come from the room?",
            "Yes. Run the cold plate for the same amount of time with the heater off. Weigh the collector before and after both trials. The unheated trial provides a baseline for condensation from the surrounding air.",
          ],
          [
            "What would a litre cost?",
            "Divide the electrical energy used by the pump, heater and cooling system by the litres collected. Report recovered heat separately. On the bench a resistor supplies that heat. In a server hall the available temperature depends on the cooling loop.",
          ],
          [
            "Is the collected water drinkable?",
            "Water quality is untested. The simulation cannot detect membrane leaks or contaminants. A physical prototype would need independent water quality testing.",
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
        <a href="#about">Read the experiment plan ↗</a>
      </section>
      <footer className="endLab">
        <div className="signature">
          <strong>NeuraVapor</strong>
          <p>
            Air-gap membrane distillation
            <br />A browser simulation of waste heat recovery
          </p>
        </div>
        <nav aria-label="Laboratory">
          <b>Laboratory</b>
          <a href="#bench">Bench</a>
          <a href="#rig">Rig atlas</a>
          <a href="#hall">Cooling hall</a>
        </nav>
        <nav aria-label="Research">
          <b>Research</b>
          <a href="#runs">Run archive</a>
          <a href="#about">Methodology</a>
          <a href="https://github.com/DharmiSapariya/NeuraVapor">GitHub ↗</a>
        </nav>
        <div className="colophon">
          <span>Designed and built with love by Dharmi ♥</span>
          <button onClick={() => go(0)}>Back to top ↑</button>
        </div>
      </footer>
      <dialog ref={cinema} className="cinema" onClose={() => setWatch(false)}>
        <form method="dialog">
          One drop · A silent film<button>Close ×</button>
        </form>
        {watch && (
          <video
            className="journeyFilm"
            controls
            playsInline
            preload="none"
            poster={filmPoster}
            src={film}
            aria-label="The complete droplet journey"
          />
        )}
        <a href="#about">Film description and experiment notes ↗</a>
      </dialog>
      <div className="steps" role="navigation" aria-label="Journey chapters">
        {names.map((n, i) => (
          <button
            key={n}
            title={n}
            aria-label={n}
            aria-current={chapter === i ? "step" : undefined}
            onClick={() => go(i)}
          />
        ))}
      </div>
    </div>
  );
}
