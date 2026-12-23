import { seed } from "../../model.ts";
export type Scenario =
  | "normal"
  | "missing"
  | "failure"
  | "low"
  | "overheat"
  | "blocked";
export type State = "IDLE" | "RUNNING" | "FAULT";
type Out = "pump" | "peltier" | "heater" | "fan";

export const C = {
  pins: { pump: 18, peltier: 13, heater: 12, fan: 19, flow: 17 },
  pwm: 1000,
  loop: 2,
  target: 55,
  min: 30,
  max: 60,
  trip: 65,
  water: 200,
  factor: 7.5,
  minFlow: 0.2,
  grace: 10,
  noFlowStrikes: 3,
  sensorStrikes: 3,
  duty: { pump: 0.8, peltier: 0.3, fan: 1, heater: 0.6 },
} as const;

export const HEADER =
  "time,state,hot_C,cold_C,flow_Lmin,sound,water,target,heater_duty," +
  "peltier_duty,pump_duty,fan_duty,noise,collected_ml,seq,fault,flow_ok";

const round2 = (n: number) => Math.round(n * 100) / 100;

export class BrowserController {
  state: State = "IDLE";
  fault = "";
  target: number = C.target;
  seq = 0;
  scenario: Scenario = "normal";
  flowOk = false;
  duty: Record<Out, number> = { pump: 0, peltier: 0, heater: 0, fan: 0 };
  latest: Record<string, any> = {};
  runId: string | null = null;
  collected: number | null = null;
  runs = new Map<string, string[]>();
  private temp = 25;
  private clock = 0;
  private startedAt = 0;
  private sampled = false;
  private noFlow = 0;
  private sensorFail = 0;
  private counter = 0;
  private random = seed("NeuraVapor");
  private stamp: () => string;

  onRecord?: () => void;
  constructor(stamp?: () => string) {
    const epoch = Date.now();
    this.stamp =
      stamp ??
      (() => new Date(epoch + this.clock * 1000).toISOString().slice(0, -1));
  }

  private allOff() {
    this.flowOk = false;
    this.duty = { pump: 0, peltier: 0, heater: 0, fan: 0 };
  }

  private record(final = false) {
    if (!this.runId) return;
    const d = this.latest,
      u = this.duty;
    const row = [
      this.stamp(),
      this.state,
      d.hot,
      d.cold,
      d.flow,
      d.sound,
      d.water,
      this.target,
      u.heater,
      u.peltier,
      u.pump,
      u.fan,
      d.sound,
      this.collected,
      this.seq,
      this.fault,
      this.flowOk ? 1 : 0,
    ];
    this.runs.get(this.runId)!.push(row.map((v) => v ?? "").join(","));
    if (final) this.runId = null;
    this.onRecord?.();
  }

  private trip(reason: string) {
    this.allOff();
    this.state = "FAULT";
    this.fault = reason;
    this.record(true);
  }

  start() {
    if (this.state === "FAULT") throw new Error("clear the fault first");
    if (this.state !== "RUNNING") {
      do {
        const n = String(++this.counter).padStart(6, "0");
        const t = this.stamp();
        this.runId =
          `sim-${t.slice(0, 10).replaceAll("-", "")}-` +
          `${t.slice(11, 19).replaceAll(":", "")}-${n}`;
      } while (this.runs.has(this.runId));
      this.runs.set(this.runId, [HEADER]);
      this.collected = null;
      this.state = "RUNNING";
      this.startedAt = this.clock;
      this.noFlow = this.sensorFail = 0;
      this.flowOk = false;
      this.duty.pump = C.duty.pump;
      this.duty.fan = C.duty.fan;
    }
    return "running";
  }

  stop() {
    this.allOff();
    if (this.state === "RUNNING") this.state = "IDLE";
    this.record(true);
    return "stopped";
  }

  clear() {
    if (this.state === "FAULT") {
      this.state = "IDLE";
      this.fault = "";
    }
    return "cleared";
  }

  setTarget(v: unknown) {
    if (typeof v !== "number" || !Number.isFinite(v))
      throw new Error('send {"value": number}');
    this.target = Math.max(C.min, Math.min(C.max, v));
    return this.target;
  }

  collect(ml: unknown, reset = false) {
    if (!reset && (typeof ml !== "number" || !(ml >= 0 && ml <= 1000)))
      throw new Error("Enter 0 to 1000 ml");
    if (!this.runId) throw new Error("Start a run first");
    this.collected = reset ? null : (this.collected ?? 0) + (ml as number);
    this.record();
    return this.collected;
  }

  tick(probeOverride?: number) {
    this.seq++;
    this.clock += C.loop;
    const lmin = this.scenario === "blocked" ? 0 : 2.5 * this.duty.pump;
    const flow = Math.trunc(lmin * C.factor * C.loop) / C.loop / C.factor;
    this.temp += this.duty.heater * 1.5 - 0.03 * (this.temp - 25);
    if (this.scenario === "failure") return this.failed();

    const hot =
      probeOverride ?? (this.scenario === "overheat" ? 68 : this.temp);
    const cold = this.scenario === "missing" ? null : 22;
    if (
      hot >= C.trip &&
      hot <= 100 &&
      (hot !== 85 || this.sampled) &&
      this.state !== "FAULT"
    ) {
      this.latest = { hot, time: this.stamp().slice(0, 19) };
      this.trip(`over-temperature (${hot.toFixed(1)} C)`);
    }
    const water = this.scenario === "low" ? 50 : 800;
    const sound = 100 + Math.floor(this.random() * 21);
    const temps = cold === null ? [hot] : [hot, cold];
    if (temps.some((t) => !(t >= 0 && t <= 100) || t === 85))
      return this.failed();

    this.sensorFail = 0;
    this.sampled = true;
    this.latest = {
      time: this.stamp().slice(0, 19),
      hot: round2(hot),
      cold,
      flow: round2(flow),
      water,
      sound,
    };

    if (this.state === "RUNNING") {
      if (water < C.water) this.trip(`water level low (${water})`);
      else {
        if (flow >= C.minFlow) {
          this.flowOk = true;
          this.noFlow = 0;
        } else {
          this.flowOk = false;
          if (
            this.clock - this.startedAt > C.grace &&
            ++this.noFlow >= C.noFlowStrikes
          )
            this.trip("no flow detected");
        }
        if ((this.state as State) === "RUNNING") {
          this.duty.peltier = this.flowOk ? C.duty.peltier : 0;
          this.duty.heater =
            this.flowOk && hot < this.target ? C.duty.heater : 0;
        }
      }
    }
    if ((this.state as State) === "RUNNING") this.record();
  }

  private failed() {
    this.flowOk = false;
    this.duty.heater = 0;
    this.duty.peltier = 0;
    this.latest = {};
    this.sensorFail++;
    this.record();
    if (this.state === "RUNNING" && this.sensorFail >= C.sensorStrikes)
      this.trip("sensor read failed");
  }

  snapshot(ageSeconds: number | null) {
    const age = this.sampled ? ageSeconds : null;
    return {
      hot: null,
      cold: null,
      water: null,
      sound: null,
      flow: null,
      time: null,
      ...this.latest,
      api_version: 2,
      source: "sim",
      seq: this.seq,
      sample_age_s: age,
      fresh: age !== null && age <= 2 * C.loop && !this.sensorFail,
      run_id: this.runId,
      calibrated: {
        hot: false,
        cold: false,
        water: false,
        sound: false,
        flow: false,
      },
      collected_ml: this.collected,
      state: this.state,
      fault: this.fault,
      target: this.target,
      flow_ok: this.flowOk,
      duty: { ...this.duty },
      limits: [C.min, C.max],
      max_hot: C.trip,
    };
  }
}
