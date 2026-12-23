export type LinkState = "live" | "stale" | "lost";

export function sourceCopy(source: unknown, link: LinkState) {
  const simulated = source === "sim";
  const name = simulated
    ? "Simulated"
    : source === "live"
      ? "Live"
      : "Unknown source";
  return {
    label: link === "lost" ? "No signal" : link === "stale" ? "Stale" : name,
    heading: simulated ? "Simulator" : name,
    footer: simulated ? "Simulation only" : name,
    ready: simulated ? "Ready to start the simulator." : "Ready to start.",
    entry: simulated ? "simulated entry" : "manual entry",
  };
}
