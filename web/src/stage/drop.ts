import * as T from "three";
import { seed, delta, waterMix } from "../model";
import { smooth as s, particle, radius, pitch, thickness } from "./physics";
export function narrator(scene: T.Scene, css, hot: boolean) {
  const stretch = { value: 0 };
  const material = new T.MeshPhongMaterial({
    color: css(hot ? "hot" : "water"),
    shininess: 90,
    specular: "white",
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.stretch = stretch;
    shader.vertexShader =
      "uniform float stretch;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n transformed.y*=1.+stretch; transformed.xz*=inversesqrt(1.+stretch);",
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "outgoingLight+=vec3(.64)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);\n#include <opaque_fragment>",
    );
  };
  const drop = new T.Mesh(new T.SphereGeometry(0.32, 40, 28), material);
  scene.add(drop);
  return { drop, stretch };
}
export function membrane(scene: T.Scene, css, phone: boolean) {
  const rows = phone ? 8 : 12,
    cols = phone ? 5 : 8,
    n = rows * cols,
    count = phone ? 500 : 1200;
  const group = new T.Group();
  scene.add(group);
  const shape = new T.Shape(),
    a = pitch / 2;
  shape.moveTo(-a, -a);
  shape.lineTo(a, -a);
  shape.lineTo(a, a);
  shape.lineTo(-a, a);
  shape.closePath();
  const hole = new T.Path();
  hole.absarc(0, 0, radius, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const pores = new T.InstancedMesh(
    new T.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: false,
      curveSegments: 14,
    }).rotateY(Math.PI / 2),
    new T.MeshStandardMaterial({ color: css("pane"), side: T.DoubleSide }),
    n,
  );
  const centres = Array.from({ length: n }, (_, i) => [
    ((i % rows) - (rows - 1) / 2) * pitch,
    (Math.floor(i / rows) - (cols - 1) / 2) * pitch,
  ]);
  centres.forEach(([y, z], i) =>
    pores.setMatrixAt(i, new T.Matrix4().makeTranslation(-1.7, y, z)),
  );
  group.add(pores);
  const phase = { value: 0 },
    bulge = { value: 0 };
  const water = new T.MeshStandardMaterial({
    color: css("water"),
    roughness: 0.18,
    side: T.DoubleSide,
  });
  water.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { phase, bulge });
    shader.vertexShader =
      "uniform float phase,bulge;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 vec2 offset=mod(position.yz+vec2(0.,${cols % 2 ? a : "0.0"}),${pitch})-vec2(${a});
 float d=max(0.,1.-dot(offset,offset)/${radius * radius});
 transformed.x+=bulge*${radius * 0.2}*d*d-.004*(2.+sin(position.y*4.+phase)+sin(position.z*6.-phase));`,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "outgoingLight+=vec3(.36)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);\n#include <opaque_fragment>",
    );
  };
  const plane = new T.Mesh(
    new T.PlaneGeometry(
      cols * pitch,
      rows * pitch,
      cols * 20,
      rows * 20,
    ).rotateY(Math.PI / 2),
    water,
  );
  plane.position.x = -1.7;
  group.add(plane);
  function block(x, y, w, h, d, key) {
    const m = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshStandardMaterial({ color: css(key), roughness: 0.32 }),
    );
    m.position.set(x, y, 0);
    group.add(m);
    return m;
  }
  const pool = block(-2.7, 0, 1.97, rows * pitch, cols * pitch, "water");
  const plate = block(2.45, 0, 0.3, 6, 4, "cold");
  block(1.85, -3, 1.55, 0.2, 4, "soft");
  block(1.16, -2.83, 0.14, 0.32, 4, "soft");
  const rng = seed("dewline"),
    data = Array.from({ length: count }, (_, i) => [
      rng(),
      rng() * 6.28,
      ...centres[i % n],
    ]);
  const points = new T.BufferGeometry(),
    pos = new T.BufferAttribute(new Float32Array(count * 3), 3);
  points.setAttribute("position", pos);
  const cloud = new T.Points(
    points,
    new T.PointsMaterial({ size: 0.055, color: css("water") }),
  );
  cloud.frustumCulled = false;
  group.add(cloud);
  const beads = new T.InstancedMesh(
    new T.SphereGeometry(1, 16, 12),
    new T.MeshPhongMaterial({
      color: css("water"),
      shininess: 90,
      specular: "white",
    }),
    64,
  );
  const sites = Array.from({ length: 64 }, (_, i) => [
    rng() * 4.9 - 2.2,
    rng() * 3.4 - 1.7,
    0.045 + rng() * 0.12,
    rng() * 0.2,
  ]);
  const dummy = new T.Object3D();
  group.add(beads);
  beads.frustumCulled = false;
  const ring = new T.Mesh(
    new T.RingGeometry(0.93, 1, 60),
    new T.MeshBasicMaterial({
      color: css("water"),
      transparent: true,
      side: T.DoubleSide,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(1.91, -2.885, 0);
  group.add(ring);
  const cold = new T.Color(css("cold")),
    hot = new T.Color(css("hot"));
  return (c, p, warm, drop, stretch) => {
    group.visible = c !== 3 || p >= 0.4;
    const m = c === 3 ? s(p, 0.66, 0.88) : 1,
      landing = c === 5 ? s(p, 0.6, 0.85) : 0;
    const rate = Math.min(
      1,
      Math.max(0, delta({ hot: warm, cold: 22 }) / 17.54),
    );
    phase.value = p * 9;
    bulge.value = c === 3 ? s(p, 0.55, 0.72) : 1;
    pool.material.color.copy(water.color.copy(cold).lerp(hot, waterMix(warm)));
    plate.visible = c !== 3 || p > 0.94;
    pores.visible = pool.visible = plane.visible = c !== 5;
    const emergence = c === 3 ? s(p, 0.755, 1) : 1;
    const density =
      c === 4
        ? 0.025 + (rate - 0.025) * s(p, 0, 0.3)
        : c === 5
          ? 1 - s(p, 0, 0.62)
          : emergence;
    cloud.material.color
      .copy(cold)
      .lerp(hot, waterMix(warm) * 0.45)
      .lerp(new T.Color("white"), 0.68);
    cloud.visible = emergence > 0;
    for (let i = 0; i < count; i++) {
      const [u, angle, y, z] = data[i];
      const progress =
        c === 3
          ? emergence * (0.12 + 0.4 * u)
          : c === 4
            ? T.MathUtils.lerp(
                (u + rate * p * 2) % 1,
                0.97 + u * 0.025,
                s(p, 0.8, 1),
              )
            : Math.min(0.998, 0.955 + u * 0.04 + p * 0.16);
      const [x, py, pz] = particle(progress, y, z, angle + p * 6);
      const burst = c === 3 && i < Math.floor(count * 0.16);
      if (burst) {
        const release = s(p, 0.77, 0.98);
        const cy = 0.24,
          cz = ((cols - 1) * pitch) / 2;
        pos.setXYZ(
          i,
          -1.7 + release * (0.48 + u * 0.85),
          cy + Math.sin(angle) * 0.09 * u,
          cz + Math.cos(angle) * 0.09 * u,
        );
      } else pos.setXYZ(i, x, py, pz);
    }
    pos.needsUpdate = true;
    points.setDrawRange(0, Math.round(count * density));
    beads.visible = c === 5;
    if (beads.visible) {
      sites.forEach(([y, z, r, delay], i) => {
        const gather = s(p, 0.25 + delay, 0.5 + delay * 0.45),
          merge = i % 3 !== 0,
          near = Math.abs(z) < 0.42 && y < 1.25;
        const swallowed = near ? s(1.32 - y, 0, 4) * 0.25 + 0.59 : 2;
        const size =
          r *
          s(p, delay, 0.29 + delay) *
          (1 - s(p, swallowed, swallowed + 0.04)) *
          (merge ? 1 - gather : 1 + 0.45 * gather);
        const target = sites[i - (i % 3)];
        dummy.position.set(
          2.27,
          T.MathUtils.lerp(y, target[0], gather),
          T.MathUtils.lerp(z, target[1], gather),
        );
        dummy.scale.set(size * 0.78, size, size);
        dummy.updateMatrix();
        beads.setMatrixAt(i, dummy.matrix);
      });
      beads.instanceMatrix.needsUpdate = true;
    }
    drop.visible = (c === 3 && p >= 0.4 && m < 1) || (c === 5 && p > 0.37);
    if (c === 3) {
      drop.position.set(
        -1.98 + 0.24 * m,
        0.24,
        (cols * pitch) / 2 + 0.14 - 0.25 * m,
      );
      drop.scale.setScalar((1 - m) * 0.95);
      stretch.value = 0.4 * m;
    }
    if (c === 5) {
      drop.position.set(
        2.23 - 0.32 * s(p, 0.4, 0.61),
        1.32 - 3.94 * landing,
        0,
      );
      drop.scale.setScalar(s(p, 0.37, 0.6) * (1 + 0.24 * landing));
      stretch.value =
        0.52 * Math.sin(Math.PI * landing) - 0.34 * s(p, 0.83, 0.88);
    }
    ring.visible = c === 5 && p > 0.84 && p < 0.99;
    ring.scale.setScalar(0.59 * s(p, 0.84, 0.98));
    ring.material.opacity = 1 - s(p, 0.87, 0.99);
  };
}
