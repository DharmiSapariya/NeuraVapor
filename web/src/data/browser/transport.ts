import { BrowserController, C } from "./controller.ts";
import type { Transport } from "../transport.ts";
import transitions from "../../../../data/transitions.json" with { type: "json" };

const scenarios = [
  "normal",
  "missing",
  "failure",
  "low",
  "overheat",
  "blocked",
];
export function commands(c: BrowserController, age: () => number): Transport {
  return {
    kind: "browser",
    async call(path, body: any) {
      switch (path) {
        case "meta":
          return {
            pins: { ...C.pins },
            limits: { flow: C.minFlow, water: C.water, hot: C.trip },
            duty: { ...C.duty },
            pwm: C.pwm,
            transitions,
          };
        case "status":
          return c.snapshot(age());
        case "start":
          return { ok: true, msg: c.start() };
        case "stop":
          return { ok: true, msg: c.stop() };
        case "clear":
          return { ok: true, msg: c.clear() };
        case "setpoint":
          return { ok: true, msg: c.setTarget(body?.value) };
        case "simulation":
          if (!scenarios.includes(body?.scenario))
            throw Error("Unknown scenario");
          c.scenario = body.scenario;
          return { ok: true };
        case "collected":
          return { ok: true, collected_ml: c.collect(body?.ml) };
        case "collected/reset":
          return { ok: true, collected_ml: c.collect(null, true) };
        case "runs":
          return [...c.runs.keys()].reverse();
      }
      const match = /^runs\/(sim-[\w-]+)\.csv$/.exec(path);
      const rows = match && c.runs.get(match[1]);
      if (rows) return rows.join("\n");
      throw Error("Unknown run");
    },
  };
}

export type Speed = 1 | 4 | 10;
export function runner(
  c: BrowserController,
  env = {
    now: () => performance.now(),
    hidden: () => document.hidden,
    schedule: (step: () => void, ms: number) => window.setTimeout(step, ms),
    cancel: (id: number) => window.clearTimeout(id),
  },
) {
  let speed: Speed = 1,
    last = env.now(),
    timer: number,
    paused = false;
  const listeners = new Set<() => void>();
  const age = () => Math.round((env.now() - last) * speed) / 1000;
  const step = () => {
    if (!env.hidden()) {
      c.tick();
      if (c.latest.time) last = env.now();
      for (const notify of listeners) notify();
    }
    timer = env.schedule(step, (C.loop * 1000) / speed);
  };
  function visibility() {
    if (env.hidden()) {
      env.cancel(timer);
      paused = true;
    } else if (paused) {
      paused = false;
      step();
    }
  }
  step();
  return {
    ...commands(c, age),
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    visibility,
    setSpeed(value: Speed) {
      if (![1, 4, 10].includes(value)) throw Error("Unknown speed");
      const elapsed = age();
      speed = value;
      last = env.now() - (elapsed * 1000) / speed;
      env.cancel(timer);
      if (!paused)
        timer = env.schedule(
          step,
          (Math.max(0, C.loop - elapsed) * 1000) / speed,
        );
    },
    dispose() {
      env.cancel(timer);
      listeners.clear();
    },
  };
}
