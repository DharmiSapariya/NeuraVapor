import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import * as T from "three";
const range = (n) => Array.from({ length: n }, (_, i) => i);
export function assembly(
  scene,
  css,
  id = "",
  solo = false,
  gap = 0,
  layers = ["Signal", "Power", "Protection"],
) {
  function shape(k, g, x, y, z, tone = "pane", rot = 0) {
    if (solo && id && id !== "R20" && k !== id) return;
    const mesh = new T.Mesh(
      g,
      new T.MeshBasicMaterial({ color: css(k === id ? "water" : tone) }),
    );
    mesh.userData.key = k;
    mesh.position.set(
      x,
      y + (k === "R01" ? 0 : gap * (0.4 + (Number(k.slice(1)) % 4) * 0.28)),
      z,
    );
    mesh.rotation.z = rot;
    if (k === id) {
      const edge = new T.EdgesGeometry(g, 24);
      mesh.add(
        new LineSegments2(
          new LineSegmentsGeometry().fromEdgesGeometry(edge),
          new LineMaterial({ color: css("ink"), linewidth: 2.6 }),
        ),
      );
      edge.dispose();
    } else
      mesh.add(
        new T.LineSegments(
          new T.EdgesGeometry(g, 24),
          new T.LineBasicMaterial({ color: css("ink") }),
        ),
      );
    scene.add(mesh);
  }
  function box(k, x, y, z, w, h, d, t = "pane") {
    shape(k, new T.BoxGeometry(w, h, d), x, y, z, t);
  }
  function cyl(k, x, y, z, r, h, t = "pane", a = 0) {
    shape(k, new T.CylinderGeometry(r, r, h, 32), x, y, z, t, a);
  }
  function path(k, p, colour, dashed = false) {
    const targets = {
      R17: [11, 0, p.at(-1)[0] === -2 ? 6 : p.at(-1)[0] === -4 ? 4 : 12],
      R18: [15, 0, 12],
      R19: [11, 0, 12],
      R16: [7, 7, 7],
    };

    if (solo && id && id !== "R20" && k !== id) return;
    let pts = p.map(
      ([x, y, z], index) =>
        new T.Vector3(
          x,
          y +
            gap *
              (0.4 + ((targets[k]?.[index] || Number(k.slice(1))) % 4) * 0.28),
          z,
        ),
    );
    let curve = new T.CatmullRomCurve3(pts);
    if (k === "R05") {
      shape(
        k,
        new T.TubeGeometry(
          new T.CatmullRomCurve3(p.map((a) => new T.Vector3(...a))),
          60,
          0.09,
          8,
        ),
        0,
        0,
        0,
        "water",
      );
      return;
    }
    let line = new T.Line(
      new T.BufferGeometry().setFromPoints(curve.getPoints(80)),
      new T.LineDashedMaterial({
        color: css(colour),
        dashSize: dashed ? 0.17 : 0.6,
        gapSize: dashed ? 0.12 : 0.03,
      }),
    );
    line.computeLineDistances();
    line.userData.key = k;
    scene.add(line);
  }
  box("R01", 0, -0.14, 0, 14, 0.28, 8, "ground");
  cyl("R02", -5, 1.38, -1, 1.24, 2.76);
  cyl("R02", -5, 2.78, -1, 1.28, 0.12, "soft");
  box("R03", -4.5, 2.58, -0.6, 0.3, 1.25, 0.14, "water");
  cyl("R04", -4, 0.62, 2, 0.54, 1.52, "soft", Math.PI / 2);
  path(
    "R05",
    [
      [-5, 2.8, -1],
      [-6, 3, 1],
      [-5, 0.62, 2],
      [-3, 0.62, 2],
      [-1.5, 0.62, 2],
      [-1, 0.8, 0],
      [-1, 2, -1],
    ],
    "water",
  );
  path(
    "R05",
    [
      [-2.6, 2, -1],
      [-3.4, 3.6, -1],
      [-5, 3.6, -1],
      [-5, 2.8, -1],
    ],
    "water",
  );
  cyl("R06", -2, 0.65, 2, 0.4, 0.86, "water", Math.PI / 2);
  box("R07", -1.32, 0.64, -1, 2.32, 1.24, 1.5);
  box("R07", -1.32, 0.7, -0.2, 1.6, 0.55, 0.25, "hot");
  for (let j of [-1, 1]) {
    const k = j < 0 ? "R08" : "R10";
    cyl(k, j * 1.44, 2, -1, 0.73, 2.53, j < 0 ? "hot" : "cold", Math.PI / 2);
    for (let n of range(9))
      box(k, j * (0.5 + n * 0.23), 2, -0.26, 0.025, n % 3 ? 0.17 : 0.31, 0.028);
  }
  cyl("R09", 0, 2, -1, 0.95, 0.28, "pane", Math.PI / 2);
  box("R10", 2.9, 2, -1, 0.32, 1.9, 1.9);
  for (let n of range(10)) box("R10", 3.56, 1.16 + n * 0.18, -1, 1, 0.064, 1.8);
  cyl("R10", 4.26, 2, -1, 0.97, 0.4, "soft", Math.PI / 2);
  box("R11", 3, 0.24, 2, 2.5, 0.23, 1.42, "water");
  range(40).forEach((i) =>
    box(
      "R11",
      1.9 + (i % 20) * 0.114,
      0.49,
      1.38 + Math.floor(i / 20) * 0.15,
      0.045,
      0.32,
      0.045,
      "ink",
    ),
  );
  for (let x of [0.2, 5.5]) {
    box("R12", x, 0.2, 2, 1.46, 0.22, 1.5, "cold");
    box("R12", x, 0.58, 2, 1, 0.65, 0.55, "soft");
  }
  box("R13", 3, 0.3, 3.3, 1.26, 0.26, 0.66, "water");
  cyl("R14", 5.7, 0.44, 3.3, 0.32, 0.8);
  for (let x of [-1, 1]) box("R15", x, 0.5, -3, 1.6, 1, 1.3, "soft");
  if (layers.includes("Protection")) {
    path(
      "R16",
      [
        [-2, 0.72, 0],
        [-1.4, 1, 0],
        [-0.6, 0.72, 0],
      ],
      "fault",
      true,
    );
    path(
      "R19",
      [
        [3, 0.4, 1.3],
        [4, 1, 1],
        [5, 0.3, 2],
      ],
      "caution",
      true,
    );
  }
  if (layers.includes("Signal"))
    for (let x of [0.2, 5.5, -2, -4])
      path(
        "R17",
        [
          [3, 0.6, 1.4],
          [x, 0.8, 1],
          [x, 0.62, 2],
        ],
        "cold",
        true,
      );
  if (layers.includes("Power"))
    for (let x of [0.2, 5.5])
      path(
        "R18",
        [
          [1, 1, -3],
          [5, 0.5, -2],
          [x, 0.45, 2],
        ],
        "hot",
      );

  if (id && !solo && id !== "R20")
    for (const o of scene.children) {
      if (o.userData.key !== id)
        o.traverse((a) => {
          if (a.material) {
            a.material.transparent = true;
            a.material.opacity = 0.3;
          }
        });
    }
}
