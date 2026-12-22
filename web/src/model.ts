export function pressure(t: number) {
  return Number.isFinite(t) && t >= 1 && t <= 100
    ? 0.133322 * 10 ** (8.07131 - 1730.63 / (233.426 + t))
    : null;
}
export function delta(s) {
  const a = pressure(s.hot),
    b = pressure(s.cold);
  return a == null || b == null ? null : a - b;
}
export function emission(s) {
  return s.fresh && s.state === "RUNNING" && s.flow_ok
    ? 180 * Math.min(1, Math.max(0, (delta(s) ?? 0) / 17.54))
    : 0;
}
export function seed(id) {
  let n = 1;
  for (const c of String(id)) n = (31 * n + c.charCodeAt(0)) >>> 0;
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function pore(i) {
  return 127 + 18 * (i % 12);
}
export function fresh(s, elapsed) {
  return !!s?.fresh && elapsed < 4000 && s.sample_age_s + elapsed / 1000 <= 4;
}
export function parse(csv, id) {
  const [head, ...rows] = csv.trim().split(/\r?\n/);
  const keys = head.split(",");
  return rows.map((row) => {
    let v = row.split(","),
      get = (k) => v[keys.indexOf(k)],
      num = (k) => (get(k) && Number.isFinite(+get(k)) ? +get(k) : null);
    return {
      run_id: id,
      state: get("state"),
      time: get("time"),
      fresh: true,
      hot: num("hot_C"),
      cold: num("cold_C"),
      target: num("target"),
      flow: num("flow_Lmin"),
      flow_ok: num("flow_ok") === 1,
      water: num("water"),
      sound: num("sound"),
      collected_ml: num("collected_ml"),
      duty: Object.fromEntries(
        ["pump", "fan", "peltier", "heater"].map((k) => [k, num(k + "_duty")]),
      ),
    };
  });
}
export function waterMix(hot) {
  return Math.min(1, Math.max(0, (hot - 20) / 40));
}
export function watts(duty, measurements) {
  return ["heater", "pump", "fan", "peltier"].map((k) => {
    const m = measurements[k];
    return m &&
      Number.isFinite(m.volts) &&
      Number.isFinite(m.amps) &&
      Number.isFinite(duty?.[k])
      ? m.volts * m.amps * duty[k]
      : null;
  });
}
export function energy(rows, measurements) {
  let total = 0,
    heater = 0;
  if (rows.length < 2 || !(rows.at(-1).collected_ml > 0)) return [null, null];
  for (let i = 1; i < rows.length; i++) {
    let dt =
      (Date.parse(rows[i].time) - Date.parse(rows[i - 1].time)) / 3600000;
    const p = watts(rows[i - 1].duty, measurements);
    if (!Number.isFinite(dt) || dt < 0 || dt > 5 / 3600 || p.includes(null))
      return [null, null];
    total += dt * p.reduce((a, b) => a + b, 0);
    heater += dt * p[0];
  }
  return [total, heater].map((n) => (n * 1000) / rows.at(-1).collected_ml);
}
export function tracer(i, t) {
  const x = -1.76 + t * 4.52;
  const y =
    -2.035 +
    (i % 12) * 0.37 +
    (x > -0.8 ? 0.09 * Math.sin((x + 0.8) * 4 + i) * Math.min(1, x + 0.8) : 0);
  return [x, y];
}
export function drops(run, seconds, rate) {
  const rand = seed(run),
    sites = Array.from({ length: 12 }, (_, i) => ({
      y: pore(i),
      offset: rand(),
    }));
  if (!(rate > 0)) return [];
  return sites.flatMap(({ y, offset }) => {
    const arrivals = Math.floor(
      (Math.max(0, seconds - 1.5) * rate) / 12 + offset,
    );
    if (!arrivals) return [];
    const mass = arrivals % 10,
      r = 4.5 * Math.cbrt(mass / 10);
    const elapsed = ((arrivals % 10) * 12) / rate;
    return [
      { y, r },
      ...(arrivals >= 10 && y + 100 * elapsed ** 2 < 339
        ? [{ y: y + 100 * elapsed ** 2, r: 4.5 }]
        : []),
    ];
  });
}
