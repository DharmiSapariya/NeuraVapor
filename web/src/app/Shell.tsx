import { Story, About } from "../story/Story";
import { useEffect, useState, Suspense } from "react";
import { Runs } from "../views/Runs";
import { Bench } from "../views/Bench";
import { useTelemetry } from "../data/useTelemetry";
import { api, site } from "../data/client";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { useRoute } from "./router";
import { useKeyboard } from "./useKeyboard";
export function Shell({ Hall, Rig }) {
  const route = useRoute(),
    keys = useKeyboard(),
    telemetry = useTelemetry();
  const { page, id, bench } = route;
  const { labels, dims, help } = keys;
  const {
    sample: s,
    raw: sample,
    connected,
    setToken,
    msg,
    setMessage,

    meta,
    label,
    link,
    forget,
  } = telemetry;
  const lost = link === "lost";
  const [dark, theme] = useState(() => {
      try {
        return localStorage.theme === "dark";
      } catch {
        return false;
      }
    }),
    [scenario, scenarioSet] = useState("normal");
  useEffect(() => {
    if (
      site &&
      page === "bench" &&
      route.query.get("scenario") === "blocked" &&
      s?.state === "IDLE"
    ) {
      scenarioSet("blocked");
      telemetry.send("simulation", { scenario: "blocked" });
    }
  }, [route.route, !!sample]);
  if (site && !page && (!sample || s.state === "IDLE"))
    return (
      <div className={dark ? "dark app" : "app"}>
        <Story dark={dark} theme={theme} />
      </div>
    );
  return (
    <div className={dark ? "dark app" : "app"}>
      <Header {...{ telemetry, route, keys, dark, theme }} />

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
        {telemetry.storageBlocked && (
          <p role="status">
            Browser storage unavailable. Runs will last only until this tab
            reloads.
          </p>
        )}
        {msg && (
          <div role="alert" className="notice">
            {msg} <button onClick={() => setMessage("")}>Dismiss</button>
          </div>
        )}
        {!site && !connected ? (
          <form
            className="login"
            onSubmit={(e) => {
              e.preventDefault();
              sessionStorage.token = String(
                new FormData(e.currentTarget).get("token"),
              );
              setToken(sessionStorage.token);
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
              <section role="status">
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
                          : page === "about"
                            ? "About NeuraVapor"
                            : "Rig atlas"}
                  </h1>
                  <span aria-live="polite">
                    {telemetry.source.heading} · {s.state}{" "}
                    {s.run_id ? " / " + s.run_id : ""}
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
                <Suspense
                  fallback={<section role="status">Loading geometry…</section>}
                >
                  {page === "about" ? (
                    <About />
                  ) : page === "runs" ? (
                    <Runs
                      key={route.route}
                      clean={site && route.query.get("sample") === "clean"}
                      api={api}
                      seq={s.run_id}
                    />
                  ) : page === "hall" ? (
                    <Hall
                      key={route.route}
                      off={route.query.get("pump") === "off"}
                      dark={dark}
                      s={s}
                      label={label}
                    />
                  ) : !bench ? (
                    <Rig
                      id={id}
                      dark={dark}
                      solo={page === "parts"}
                      meta={meta}
                    />
                  ) : (
                    <Bench {...{ telemetry, keys, scenario, scenarioSet }} />
                  )}
                </Suspense>
              </>
            )}
            <Footer
              source={telemetry.source.footer}
              help={help}
              forget={forget}
            />
          </>
        )}
      </main>
    </div>
  );
}
