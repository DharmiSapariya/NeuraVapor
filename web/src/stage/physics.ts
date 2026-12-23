export const radius = 0.145,
  thickness = 0.34,
  pitch = 0.48;
export function smooth(p: number, a: number, b: number) {
  const x = Math.min(1, Math.max(0, (p - a) / (b - a)));
  return x * x * (3 - 2 * x);
}
export function dome(y: number, z: number, p: number) {
  const distance = Math.hypot(y, z) / radius;
  return radius * 0.2 * Math.max(0, 1 - distance * distance) ** 2 * p;
}
export function particle(u: number, row: number, col: number, phase: number) {
  const x = -1.7 + 4 * u,
    curl = Math.max(0, x + 1.36);
  return [
    x,
    row + curl * 0.065 * Math.sin(phase + x * 3),
    col + curl * 0.045 * Math.cos(phase + x * 2),
  ];
}
