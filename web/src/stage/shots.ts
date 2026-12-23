import { Vector3, CatmullRomCurve3, MathUtils } from "three";
import { smooth } from "./physics";
export const shots = [
  [11, 10, 17, 0, 1, 0, 44],
  [11, 12, 16, 0, 1, 0, 40],
  [1.4, 3, 7, 0, 1.6, 2, 42],
  [-5, 3, 7, -3, 1, 1, 44],
  [-2, 3, 6.4, -1, 1, 0, 43],
  [2, 3, 3, 0, 2, -1, 36],
  [5.5, 1, 6, -1.5, 0, 0, 43],
  [0.7, 1, 10, 0, 0, 0, 44],
  [-4, 1, 4, 2, 0.2, 0, 47],
  [-2, 0.6, 4, 1.95, -2.44, 0, 39],
];
export function cameraRail(c: number) {
  const indices = [
    [0, 1],
    [1, 2],
    [3, 4, 5],
    [5, 6, 7],
    [7, 8],
    [8, 9],
    [9, 9],
  ][c];
  const rail = (k: number) =>
    new CatmullRomCurve3(
      indices.map((i) => new Vector3(...shots[i].slice(k, k + 3))),
    );
  const position = rail(0),
    target = rail(3);
  return (cam, p: number) => {
    const f = [
      0.5 * smooth(p, 0.68, 1),
      smooth(p, 0.25, 0.78),
      0.5 * (smooth(p, 0.2, 0.55) + smooth(p, 0.7, 1)),
      0.5 * (smooth(p, 0.23, 0.55) + smooth(p, 0.85, 1)),
      smooth(p, 0.76, 1),
      smooth(p, 0.61, 0.86),
      0,
    ][c];
    const u = f * (indices.length - 1),
      a = indices[Math.floor(u)],
      b = indices[Math.ceil(u)];
    cam.position.copy(position.getPoint(f));
    cam.lookAt(target.getPoint(f));
    const angle =
      MathUtils.lerp(shots[a][6], shots[b][6], u % 1) *
      (c === 0 ? 1 - 0.05 * smooth(p, 0, 0.4) : 1);
    cam.fov =
      (2 *
        Math.atan(Math.tan((angle * Math.PI) / 360) / Math.min(1, cam.aspect)) *
        180) /
      Math.PI;
    cam.updateProjectionMatrix();
    return indices[Math.round(u)];
  };
}
