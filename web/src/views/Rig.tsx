import { quality } from "../quality";
import { assembly } from "../assembly";
import React, { useRef, useEffect, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import parts from "../../../data/parts.json";
import nets from "../../../data/nets.json";
import { range } from "../Section";
const ids = Object.keys(parts);
export default function Rig({ id = "", solo, dark, meta }) {
  const ref = useRef<HTMLDivElement>(null),
    [gap, G] = useState(0),
    [layers, L] = useState(["Signal", "Power", "Protection"]),
    [lost, F] = useState(false),
    [reset, Z] = useState(0);
  const part = parts[id] ?? {
    name: "Whole assembly",
    role: "Select a part in the drawing or the register.",
    check: "Dimensions pending",
    warning: "A measured installation",
  };
  useEffect(() => {
    const clear = (e) => {
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector("dialog[open]") ||
        ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)
      )
        return;
      if (e.key.toLowerCase() === "e") G((n) => (n ? 0 : 1.5));
      if (e.key === "0") {
        G(0);
        Z((n) => n + 1);
      }
      if (e.key === "Escape") location.hash = "rig";
    };
    window.addEventListener("keydown", clear);
    return () => window.removeEventListener("keydown", clear);
  }, []);
  const select = (k) => (location.hash = (solo ? "parts/" : "rig/") + k);
  useEffect(() => {
    if (lost) return;
    const el = ref.current,
      scene = new T.Scene(),
      cam = new T.OrthographicCamera(-9, 9, 6, -6, 0.1, 150);
    let gl: T.WebGLRenderer;
    try {
      gl = new T.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      F(true);
      return;
    }
    const tier = quality();
    const canvas = gl.domElement;
    el.append(canvas);
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Schematic rig. Selected " + part.name);
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      F(true);
    });
    const controls = new OrbitControls(cam, canvas);
    cam.position.set(13, 14, 13);
    controls.target.set(0, 1, 0);
    controls.update();
    const css = (k) =>
      getComputedStyle(el)
        .getPropertyValue("--" + k)
        .trim();
    assembly(scene, css, id, solo, gap, layers);
    if (solo && scene.children.length) {
      const b = new T.Box3().setFromObject(scene),
        center = b.getCenter(new T.Vector3());
      cam.position.add(center.clone().sub(controls.target));
      controls.target.copy(center);
      cam.zoom = Math.min(
        8,
        10 / Math.max(1, b.getSize(new T.Vector3()).length()),
      );
      controls.update();
    }
    const draw = () => gl.render(scene, cam);
    controls.addEventListener("change", draw);
    const resize = new ResizeObserver(() => {
      let w = el.clientWidth,
        h = el.clientHeight;
      let wide = Math.max(9, (6 * w) / h);
      cam.left = -wide;
      cam.right = wide;
      cam.top = (wide * h) / w;
      cam.bottom = -cam.top;
      cam.updateProjectionMatrix();
      gl.setPixelRatio(tier.ratio());
      gl.setSize(w, h);
      draw();
    });
    resize.observe(el);
    const ray = new T.Raycaster();
    ray.params.Line.threshold = 0.08;
    let down = [0, 0];
    canvas.onpointerdown = (e) => {
      down = [e.clientX, e.clientY];
    };
    canvas.onpointerup = (e) => {
      if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
      ray.setFromCamera(
        new T.Vector2(
          (e.offsetX / canvas.clientWidth) * 2 - 1,
          1 - (e.offsetY / canvas.clientHeight) * 2,
        ),
        cam,
      );
      const hit = ray.intersectObjects(scene.children, false)[0];
      if (hit) select(hit.object.userData.key);
    };
    return () => {
      resize.disconnect();
      controls.dispose();
      scene.traverse((o: any) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      gl.dispose();
      canvas.remove();
    };
  }, [gap, layers, id, lost, dark, reset, solo]);
  return (
    <>
      <div className="layout">
        <section>
          <h2>{solo ? "Part study" : "Rig assembly"}</h2>
          <small>Layout not to scale · drag to orbit, scroll to zoom</small>
          {lost ? (
            <>
              <p>
                3D unavailable. Part list and wiring references remain
                available.
              </p>
              <button onClick={() => F(false)}>Retry</button>
            </>
          ) : (
            <div className="rig" ref={ref} />
          )}
          <label>
            Explode assembly
            <input
              type="range"
              value={gap}
              min={0}
              max={2}
              step={0.1}
              onChange={(e) => G(+e.target.value)}
            />
          </label>
          <div className="buttons">
            <button
              onClick={() => {
                G(0);
                Z(reset + 1);
              }}
            >
              Reset view
            </button>
            {["Signal", "Power", "Protection"].map((k) => (
              <button
                key={k}
                aria-pressed={layers.includes(k)}
                onClick={() =>
                  L(
                    layers.includes(k)
                      ? layers.filter((v) => v !== k)
                      : [...layers, k],
                  )
                }
              >
                {k}
              </button>
            ))}
          </div>
          <p>Illustrative paths only. Dashed protections are unverified.</p>
        </section>
        <section>
          <h2>Part inspector</h2>
          <select
            aria-label="Part"
            value={id}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">Whole assembly</option>
            {ids.map((k) => (
              <option key={k} value={k}>
                {k} · {parts[k].name}
              </option>
            ))}
          </select>
          <h3>{part.name}</h3>
          <p>{part.role}</p>
          <b>Check</b>
          <p>{part.check}</p>
          <b>Do not confuse with</b>
          <p>{part.warning}</p>
          <p>Measured dimensions · pending</p>
          <details open={id === "R11"}>
            <summary>40-pin header · physical order</summary>
            <div className="pins">
              {[
                "3V3",
                "5V",
                2,
                "5V",
                3,
                "GND",
                4,
                14,
                "GND",
                15,
                17,
                18,
                27,
                "GND",
                22,
                23,
                "3V3",
                24,
                10,
                "GND",
                9,
                25,
                11,
                8,
                "GND",
                7,
                0,
                1,
                5,
                "GND",
                6,
                12,
                13,
                "GND",
                19,
                16,
                26,
                20,
                "GND",
                21,
              ].map((p, i) => {
                let name = Object.keys(meta?.pins ?? {}).find(
                  (k) => meta.pins[k] === p,
                );
                return (
                  <span key={i} className={name ? "used" : ""}>
                    {i + 1} · {typeof p === "number" ? "GPIO " + p : p} {name}
                  </span>
                );
              })}
            </div>
          </details>
          <h3>BCM pins · config</h3>
          {Object.entries(meta?.pins ?? {}).map(([k, v]) => (
            <div className="line" key={k}>
              {k}
              <b>GPIO {String(v)}</b>
            </div>
          ))}
        </section>
      </div>
      <section>
        <h2>Net list · design reference</h2>
        <button onClick={() => print()}>Print net list</button>
        <table>
          <thead>
            <tr>
              {["Net", "From", "To", "Layer", "Pattern", "Verify"].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {nets
              .filter((r) => layers.includes(r[3]))
              .map((r) => (
                <tr key={r[0]}>
                  {r.map((c, j) => (
                    <td key={j}>{c}</td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
