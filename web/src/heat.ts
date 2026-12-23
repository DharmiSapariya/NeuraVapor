// Scenario constants are assumptions, in SI units except heat in kW.
export const rackCount=18, defaultLoad=8;
export function heat(
  load: number,
  cooling: number,
  ambient: number,
  stopped: boolean,
) {
  const racks = rackCount,
    cp = 4.18,
    mass = 2000,
    flow = stopped ? 0 : 12;
  const input = racks * load,
    ua = stopped ? 0 : cooling * 0.15;
  const samples = Array.from({ length: 61 }, (_, minute) => {
    const elapsed = minute * 60,
      rise = (input * elapsed) / (mass * cp);
    const temp =
      minute === 0
        ? 30
        : ua === 0
          ? 30 + rise
          : ambient +
            input / ua +
            (30 - ambient - input / ua) *
              Math.exp((-ua * elapsed) / (mass * cp));
    const rejected = ua * (temp - ambient);
    return {
      minute,
      temp,
      rejected,
      points: flow
        ? [
            temp,
            temp + input / (flow * cp),
            temp + input / (flow * cp) - 2,
            temp + (input - rejected) / (flow * cp) - 2,
          ]
        : [null, null, null, null],
    };
  });
  return { samples, input, flow };
}
export function recovery(run, kw, capture) {
  if (
    run?.source !== "live" ||
    !(
      run.ml > 0 &&
      run.hours > 0 &&
      run.watts > 0 &&
      kw > 0 &&
      capture > 0 &&
      capture <= 1
    )
  )
    return null;
  return ((run.ml / run.hours) * kw * capture) / run.watts;
}
