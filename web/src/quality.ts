export function quality() {
  let dpr = Math.min(
    1.75,
    devicePixelRatio,
    navigator.hardwareConcurrency <= 4 ? 1.25 : 1.75,
  );
  let times: number[] = [],
    last = 0,
    start = 0;
  return {
    ratio: () => dpr,
    slow: (t: number) => {
      if (t <= last || t - last > 500) {
        times = [];
        start = t;
      } else times.push(t - last);
      last = t;
      if (dpr <= 1 || t - start < 3000 || times.length < 12) return false;
      const median = times.sort((a, b) => a - b)[Math.floor(times.length / 2)];
      times = [];
      start = t;
      if (median <= 24) return false;
      dpr = Math.max(1, dpr - 0.25);
      return true;
    },
  };
}
