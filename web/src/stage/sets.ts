import * as T from "three";
import { batch } from "./batch";
import { assembly } from "../assembly";
import { rackCount } from "../heat";
import { smooth as s } from "./physics";
export function hall(scene: T.Scene, css) {
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(1.18, 3.2, 1.5),
    new T.MeshStandardMaterial(),
    rackCount,
  );
  const cold = new T.Color(css("pane")),
    hot = new T.Color(css("hot")),
    tint = new T.Color();
  const grid = new T.GridHelper(18, 18, css("soft"), css("soft"));
  grid.material.transparent = true;
  grid.material.opacity = 0.22;
  const panels = new T.Scene();
  for (let i = 0; i < rackCount; i++) {
    const x = (i % 9) * 1.28 - 5.12,
      z = i < 9 ? -2 : 2;
    mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(x, 1.6, z));
    for (let j = 0; j < 12; j++) {
      const bar = new T.Mesh(
        new T.BoxGeometry(1, 0.06, 0.04),
        new T.MeshBasicMaterial({ color: css("ink") }),
      );
      bar.position.set(x, 0.19 + j * 0.25, z + 0.76);
      panels.add(bar);
    }
  }
  batch(panels);
  scene.add(mesh, panels, grid);
  const pipes = [-2, 2].map((z, i) => {
    const tube = new T.Mesh(
      new T.CylinderGeometry(0.09, 0.09, 12, 24).rotateZ(Math.PI / 2),
      new T.MeshPhongMaterial({ color: css(i ? "hot" : "cold") }),
    );
    tube.position.set(0, 3.38, z);
    scene.add(tube);
    return tube;
  });
  const morph = new T.LineLoop(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.BufferAttribute(new Float32Array(12), 3),
    ),
    new T.LineBasicMaterial({ color: css("hot") }),
  );
  scene.add(morph);
  morph.frustumCulled = false;
  return (p, drop) => {
    for (let i = 0; i < rackCount; i++)
      mesh.setColorAt(
        i,
        tint
          .copy(cold)
          .lerp(hot, Math.round(s(p, i * 0.014, i * 0.014 + 0.19) * 10) / 10),
      );
    mesh.instanceColor.needsUpdate = true;
    pipes.forEach((o) => {
      o.scale.x = s(p, 0.28, 0.62);
      o.position.x = -6 + 6 * o.scale.x;
    });
    const f = s(p, 0.76, 0.96);
    morph.visible = p > 0.7;
    const v = morph.geometry.attributes.position;
    for (let j = 0; j < 4; j++)
      v.setXYZ(
        j,
        (j < 2 ? -1 : 1) * (0.61 + 0.34 * f),
        1.6 + (j === 0 || j === 3 ? -1 : 1) * (1.6 - 1.28 * f),
        2.81,
      );
    v.needsUpdate = true;
    drop.position.set(0, 3.52 - 1.92 * s(p, 0.42, 0.8), 2.98);
  };
}
export function bench(scene: T.Scene, css, c) {
  const group = new T.Scene();
  assembly(group, css, "", false, 0, []);
  let heater: T.MeshStandardMaterial;
  const halves = [new T.Scene(), new T.Scene()];
  for (const o of [...group.children] as any[]) {
    if (!o.isMesh) continue;
    const old = o.material;
    o.material = new T.MeshStandardMaterial({
      color: old.color,
      roughness: 0.46,
      metalness: 0.1,
    });
    old.dispose();
    if (c === 2 && o.userData.key === "R07" && o.position.z > -0.5) {
      heater = o.material;
      scene.add(o);
    }
    if (c === 3 && ["R08", "R10"].includes(o.userData.key))
      halves[Number(o.userData.key === "R10")].add(o);
  }
  batch(group);
  scene.add(group);
  if (c === 3)
    halves.forEach((g) => {
      batch(g);
      scene.add(g);
    });
  const path = new T.CatmullRomCurve3(
    [
      [-5, 0.62, 2],
      [-3, 0.62, 2],
      [-1.5, 0.62, 2],
      [-1, 0.8, 0],
      [-1, 2, -1],
      [-2.6, 2, -1],
      [-3.4, 3.6, -1],
      [-5, 3.6, -1],
      [-5, 2.8, -1],
      [-6, 3, 1],
      [-5, 0.62, 2],
    ].map((v) => new T.Vector3(...v)),
  );
  const dashes = new T.Line(
    new T.BufferGeometry().setFromPoints(path.getPoints(360)),
    new T.LineDashedMaterial({
      color: css("water"),
      dashSize: 0.18,
      gapSize: 0.15,
      depthTest: false,
    }),
  );
  dashes.computeLineDistances();
  dashes.renderOrder = 3;
  const turbine = new T.Group();
  if (c === 2) {
    scene.add(dashes, turbine);
    turbine.position.set(-2, 0.65, 2.46);
    for (let i = 0; i < 3; i++) {
      const blade = new T.Mesh(
        new T.BoxGeometry(0.63, 0.065, 0.06),
        new T.MeshPhongMaterial({ color: css("pane") }),
      );
      blade.rotation.z = (i * Math.PI) / 3;
      turbine.add(blade);
    }
  }
  const ink = new T.Color(css("ink")),
    hot = new T.Color(css("hot"));
  return (p, blocked, drop) => {
    if (c === 0) {
      drop.position.set(-1.3, 1, 0.22);
      drop.material.emissive.copy(hot).multiplyScalar(0.7 * s(p, 0, 0.55));
      group.traverse((m: any) => {
        if (m.isMesh) {
          m.material.transparent = true;
          m.material.opacity = 1 - 0.86 * s(p, 0.65, 1);
        }
      });
    }
    if (c === 2) {
      const flow = blocked ? 0 : s(p, 0.1, 0.95);
      dashes.geometry.setDrawRange(0, Math.floor(flow * 361));
      dashes.material.scale = 1 + flow * 0.26;
      turbine.rotation.z = blocked ? 0 : s(p, 0.3, 0.98) * Math.PI * 8;
      heater?.color.copy(ink).lerp(hot, blocked ? 0 : s(p, 0.45, 0.72));
      drop.position.copy(
        path.getPoint(blocked ? 0.2 : 0.04 + 0.42 * s(p, 0.08, 0.86)),
      );
      drop.position.z += 0.24;
      drop.material.color.copy(ink).lerp(hot, blocked ? 0 : s(p, 0.54, 0.77));
    }
    if (c === 3) {
      group.visible = p < 0.4;
      halves.forEach((g, i) => {
        g.visible = p < 0.4;
        g.position.x = (i ? 1 : -1) * 1.45 * s(p, 0.07, 0.35);
      });
    }
  };
}
