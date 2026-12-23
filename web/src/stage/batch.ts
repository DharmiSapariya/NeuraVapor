import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
// The story's bench and racks have no individual picking or articulation.
export function batch(scene: T.Scene) {
  scene.updateMatrixWorld();
  const batches = new Map<
    string,
    { material: T.Material; lines: boolean; geometry: T.BufferGeometry[] }
  >();
  scene.traverse((m: any) => {
    if (!m.isMesh && !m.isLineSegments) return;
    const key = m.material.type + m.material.color.getHexString();
    if (!batches.has(key))
      batches.set(key, {
        material: m.material,
        lines: !!m.isLineSegments,
        geometry: [],
      });
    const group = batches.get(key);
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(g.attributes))
      if (k !== "normal" && k !== "position") g.deleteAttribute(k);
    group.geometry.push(g.applyMatrix4(m.matrixWorld));
    m.geometry.dispose();
    if (m.material !== group.material) m.material.dispose();
  });
  for (const o of [...scene.children])
    if (o instanceof T.Mesh || o instanceof T.LineSegments) scene.remove(o);
  for (const { material, lines, geometry } of batches.values()) {
    const merged = mergeGeometries(geometry);
    scene.add(
      lines
        ? new T.LineSegments(merged, material)
        : new T.Mesh(merged, material),
    );
    geometry.forEach((g) => g.dispose());
  }
}
