import { acquire, release, onLoss } from "./stage/renderer";
import { quality } from "./quality";
import React, { useRef, useState, useEffect } from "react";
import * as T from "three";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { emission, seed, waterMix, tracer } from "./model";
export default function Cut({ s, pause, label, trail, onClose }) {
  const ref = useRef<HTMLDivElement>(null),
    [depth, D] = useState(7),
    [tilt, Tilt] = useState(14),
    [failed, F] = useState(false);
  const sync = useRef<any>(null);
  useEffect(() => {
    const el = ref.current,
      scene = new T.Scene(),
      cam = new T.OrthographicCamera(-8, 8, 4, -4, 0.1, 80);
    let renderer: T.WebGLRenderer;
    try {
      renderer = acquire();
    } catch {
      F(true);
      return;
    }
    const tier = quality();
    const canvas = renderer.domElement;
    el.append(canvas);
    onLoss(canvas, (e) => {
      e.preventDefault();
      F(true);
    });
    const color = (k) =>
      new T.Color(
        getComputedStyle(el)
          .getPropertyValue("--" + k)
          .trim(),
      );
    const group = new T.Group();
    scene.add(group);
    const edges = new LineMaterial({ color: color("ink"), linewidth: 1.35 }),
      hatched = new T.ShaderMaterial({
        uniforms: {
          ink: { value: color("soft") },
          paper: { value: color("pane") },
          dpr: { value: 1 },
        },
        vertexShader:
          "void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `uniform vec3 ink,paper;uniform float dpr;
 void main(){float x=mod((gl_FragCoord.x+gl_FragCoord.y)/dpr,7.);gl_FragColor=vec4(mix(ink,paper,smoothstep(.8,1.6,x)),1.);
 #include <colorspace_fragment>
 }`,
      });
    const water = new T.MeshBasicMaterial(),
      fluid = new T.Group();
    group.add(fluid);
    const positions = new Map<string, number[]>(),
      lines = [];
    function block(x, y, w, h, t = "pane", cut = true) {
      const g = new T.BoxGeometry(w, h, 1).translate(x, y, 0),
        edge = new T.EdgesGeometry(g);
      lines.push(...edge.getAttribute("position").array);
      const coords = g.getAttribute("position");
      for (const face of g.groups) {
        const key = face.materialIndex === 4 && cut ? "hatch" : t;
        if (!positions.has(key)) positions.set(key, []);
        const a = positions.get(key);
        for (let i = face.start; i < face.start + face.count; i++) {
          const v = g.index.getX(i);
          a.push(coords.getX(v), coords.getY(v), coords.getZ(v));
        }
      }
      edge.dispose();
      g.dispose();
    }
    block(-6.35, 0, 0.6, 3, "hot", false);
    block(-5.67, 0, 0.76, 4);
    block(-5.15, 0, 0.28, 5);
    for (let y of [-2.4, 2.4]) block(-3.15, y, 3.8, 0.2);
    block(-3.18, -0.09, 3.63, 4.38, "liquid", false);
    for (let i = 0; i < 13; i++) block(-1.12, -2.22 + i * 0.37, 0.43, 0.25);
    block(3, 0, 0.38, 5);
    block(3.58, 0, 0.78, 3.6, "cold", false);
    for (let i = 0; i < 11; i++) block(4.55, -1.6 + i * 0.32, 1.14, 0.11);
    block(2.68, -2.65, 1.32, 0.18);
    block(2.08, -2.35, 0.13, 0.52);
    for (const [k, verts] of positions) {
      const geometry = new T.BufferGeometry().setAttribute(
        "position",
        new T.Float32BufferAttribute(verts, 3),
      );
      const material =
        k === "liquid"
          ? water
          : k === "hatch"
            ? hatched
            : new T.MeshBasicMaterial({ color: color(k) });
      (k === "liquid" ? fluid : group).add(new T.Mesh(geometry, material));
    }
    group.add(
      new LineSegments2(new LineSegmentsGeometry().setPositions(lines), edges),
    );
    const fan = new T.Group();
    fan.position.x = 6.14;
    scene.add(fan);
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5,
        b = new T.Mesh(
          new T.BoxGeometry(0.2, 0.82, 0.12),
          new T.MeshBasicMaterial({ color: color("soft") }),
        );
      b.position.set(0.57 * Math.sin(a), 0.57 * Math.cos(a), 0);
      b.rotation.z = -a;
      fan.add(b);
    }
    const path = new T.BufferGeometry(),
      pos = new T.BufferAttribute(new Float32Array(3600), 3);
    path.setAttribute("position", pos);
    const points = new T.Points(
      path,
      new T.PointsMaterial({
        color: color("water"),
        size: 3,
        sizeAttenuation: false,
      }),
    );
    points.frustumCulled = false;
    scene.add(points);
    const stream = new T.LineSegments(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.BufferAttribute(new Float32Array(7200), 3),
      ),
      new T.LineBasicMaterial({ color: color("water") }),
    );
    stream.frustumCulled = false;
    scene.add(stream);
    const draw = () => {
      renderer.render(scene, cam);
      canvas.dataset.calls = String(renderer.info.render.calls);
    };
    cam.position.set(0, 6, 22);
    cam.lookAt(0, 0, 0);
    const adjust = () => {
      const w = el.clientWidth,
        h = el.clientHeight,
        dpr = tier.ratio();
      if (!w || !h) return;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h);
      edges.resolution.set(w, h);
      hatched.uniforms.dpr.value = dpr;
      points.material.size = 3 * dpr;
      cam.right = Math.max(8, (4 * w) / h);
      cam.left = -cam.right;
      cam.top = (cam.right * h) / w;
      cam.bottom = -cam.top;
      cam.updateProjectionMatrix();
      draw();
    };
    const resize = new ResizeObserver(adjust);
    resize.observe(el);
    let frame = 0;
    sync.current = (data, d, a, hold, show) => {
      cancelAnimationFrame(frame);
      group.scale.z = 3 - d * 0.15;
      group.position.z = -1.5 + group.scale.z / 2;
      cam.position.set(
        22 * Math.sin((a * Math.PI) / 180),
        6,
        22 * Math.cos((a * Math.PI) / 180),
      );
      cam.lookAt(0, 0, 0);
      fluid.visible = data.hot != null;
      water.color.copy(color("cold")).lerp(color("hot"), waterMix(data.hot));
      const n = Math.ceil(emission(data) * 1.5),
        rand = seed(data.run_id),
        phase = Array.from({ length: n }, () => rand());
      const spinning = data.fresh ? data.duty?.fan || 0 : 0;
      path.setDrawRange(0, n);
      stream.visible = show;
      stream.geometry.setDrawRange(0, 2 * n);
      const line = stream.geometry.attributes.position;
      function render(ms) {
        if (tier.slow(ms)) adjust();
        for (let i = 0; i < n; i++) {
          const t = (phase[i] + ms / 1500) % 1,
            [x, y] = tracer(i, t);
          pos.setXYZ(i, x, y, 1.53 - 0.15 * d);
          line.setXYZ(i * 2, x, y, 1.53 - 0.15 * d);
          line.setXYZ(i * 2 + 1, x - 0.1, y, 1.53 - 0.15 * d);
        }
        line.needsUpdate = pos.needsUpdate = true;
        fan.rotation.z = -ms * spinning * 0.004 * Math.PI;
        draw();
        if (!hold && (n || spinning)) frame = requestAnimationFrame(render);
      }
      render(hold ? 0 : performance.now());
    };
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      scene.traverse((o: any) => {
        o.geometry?.dispose();
        [o.material].flat().forEach((m) => m?.dispose());
      });
      release(renderer);
      canvas.remove();
      sync.current = null;
    };
  }, [document.querySelector(".app")?.className]);
  useEffect(() => {
    sync.current?.(
      s,
      depth,
      tilt,
      pause || matchMedia("(prefers-reduced-motion: reduce)").matches,
      trail,
    );
  }, [
    s.seq,
    s.state,
    s.fresh,
    depth,
    tilt,
    pause,
    trail,
    s.duty?.fan,
    document.querySelector(".app")?.className,
  ]);
  useEffect(() => {
    if (failed) onClose();
  }, [failed]);
  return (
    <>
      <div
        role="img"
        aria-label={
          "Section through warm loop, PTFE membrane and cooling stack · " +
          label
        }
        className="cutCanvas"
        ref={ref}
      />
      {failed && (
        <p role="alert">WebGL unavailable. Use the section drawing.</p>
      )}
      <div className="line">
        <small>Heater → Water → PTFE → Gap → Plate → Cooler</small>
        <button onClick={onClose}>Drawing</button>
      </div>
      <label>
        Cut depth · {depth}/10
        <input
          aria-label="Cut depth"
          type="range"
          min="0"
          max="10"
          value={depth}
          onChange={(e) => D(+e.target.value)}
        />
      </label>
      <label>
        Tilt · {tilt}°
        <input
          aria-label="Tilt"
          type="range"
          min="0"
          max="20"
          value={tilt}
          onChange={(e) => Tilt(+e.target.value)}
        />
      </label>
      <small>Modelled · schematic proportions · illustrative fan</small>
    </>
  );
}
