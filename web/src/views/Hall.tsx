import { acquire, release, onLoss } from "../stage/renderer";
import { quality } from "../quality";
import React, { useState, useRef, useEffect } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { assembly } from "../assembly";
import { heat, recovery } from "../heat";
import { range, fmt } from "../Section";
const assumptions = import.meta.glob("../../../data/recovery.json", {
  eager: true,
  import: "default",
});
function Floor({ inset, dark, load, stopped, cooling, reset, temperatures }) {
  const ref = useRef<HTMLDivElement>(null),
    [lost, F] = useState(false);
  const update = useRef<any>(null);
  useEffect(() => {
    if (lost) return;
    const el = ref.current,
      css = (k) =>
        getComputedStyle(el)
          .getPropertyValue("--" + k)
          .trim();
    let gl: T.WebGLRenderer;
    try {
      gl = acquire();
    } catch {
      F(true);
      return;
    }
    const tier = quality();
    const canvas = gl.domElement;
    el.append(canvas);
    canvas.setAttribute("role", "img");
    canvas.setAttribute(
      "aria-label",
      "Two rows of nine racks connected to a distribution cabinet and a three-fan cooler. Bench at front right.",
    );
    onLoss(canvas, (e) => {
      e.preventDefault();
      F(true);
    });
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(39, 1, 0.1, 100),
      ctrl = new OrbitControls(cam, canvas);
    ctrl.touches.ONE = null;
    canvas.style.touchAction = "pan-y";
    ctrl.enableZoom = false;
    canvas.onclick = () => {
      ctrl.enableZoom = true;
    };
    canvas.onpointerleave = () => {
      ctrl.enableZoom = false;
    };
    cam.position.set(6, 10, 14);
    ctrl.target.set(0, 0.7, 0);
    ctrl.maxPolarAngle = 1.5;
    ctrl.update();
    const ink = css("ink"),
      soft = css("soft"),
      plane = new T.GridHelper(12, 20, soft, soft);
    plane.material.opacity = 0.27;
    plane.material.transparent = true;
    scene.add(plane);
    function box(x, y, z, w, h, d, t = "pane") {
      const g = new T.BoxGeometry(w, h, d),
        m = new T.Mesh(g, new T.MeshBasicMaterial({ color: css(t) }));
      m.position.set(x, y, z);
      m.add(
        new T.LineSegments(
          new T.EdgesGeometry(g),
          new T.LineBasicMaterial({ color: ink }),
        ),
      );
      scene.add(m);
      return m;
    }
    function line(points, t = "ink", dash = false) {
      const g = new T.BufferGeometry().setFromPoints(
        points.map((p) => new T.Vector3(...p)),
      );
      const obj = new T.Line(
        g,
        dash
          ? new T.LineDashedMaterial({
              color: css(t),
              dashSize: 0.18,
              gapSize: 0.1,
            })
          : new T.LineBasicMaterial({ color: css(t) }),
      );
      obj.computeLineDistances();
      scene.add(obj);
      return obj;
    }
    line([
      [-6, 0, -4.8],
      [6, 0, -4.8],
      [6, 0, 4.8],
      [-6, 0, 4.8],
      [-6, 0, -4.8],
    ]);
    function tag(text, x, y, z, w) {
      let c = document.createElement("canvas");
      c.width = 512;
      c.height = 96;
      let ctx = c.getContext("2d");
      ctx.fillStyle = css("pane");
      ctx.fillRect(0, 0, 512, 96);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5;
      ctx.strokeRect(0, 0, 512, 96);
      ctx.fillStyle = ink;
      ctx.textAlign = "center";
      ctx.font = "bold 49px sans-serif";
      ctx.fillText(text, 256, 65, 490);
      let map = new T.CanvasTexture(c);
      map.colorSpace = T.SRGBColorSpace;
      let sp = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false }));
      sp.renderOrder = 6;
      sp.scale.set(w, (w * 96) / 512, 1);
      sp.position.set(x, y, z);
      scene.add(sp);
      return sp;
    }
    const geo = new T.BoxGeometry(0.65, 2, 1.1),
      racks = new T.InstancedMesh(geo, new T.MeshBasicMaterial(), 18),
      edges = [];
    const coords = new T.EdgesGeometry(geo).getAttribute("position");
    for (let i = 0; i < 18; i++) {
      const x = -4.6 + (i % 9) * 0.72,
        z = i < 9 ? -1.6 : 1.6;
      racks.setMatrixAt(i, new T.Matrix4().makeTranslation(x, 1, z));
      for (let k = 0; k < coords.count; k++)
        edges.push(x + coords.getX(k), 1 + coords.getY(k), z + coords.getZ(k));
      for (let j = 0; j < 5; j++)
        edges.push(
          x - 0.22,
          1.78 - j * 0.11,
          z - Math.sign(z) * 0.552,
          x + 0.22,
          1.78 - j * 0.11,
          z - Math.sign(z) * 0.552,
        );
      edges.push(
        x - 0.22,
        1.8,
        z + Math.sign(z) * 0.552,
        x + 0.22,
        1.1,
        z + Math.sign(z) * 0.552,
      );
    }
    const wire = new T.BufferGeometry();
    wire.setAttribute("position", new T.Float32BufferAttribute(edges, 3));
    scene.add(
      racks,
      new T.LineSegments(wire, new T.LineBasicMaterial({ color: ink })),
    );
    tag("A  /  9 racks", -3, 2.65, -1.6, 2.6);
    tag("B  /  9 racks", -3, 2.65, 1.6, 2.6);
    box(3.4, 1, 0, 1.65, 2, 1.25);
    tag("CDU", 3.4, 2.55, 0, 1.65);
    line(
      [
        [2.85, 1.77, 0.64],
        [3.95, 1.16, 0.64],
        [3.95, 1.77, 0.64],
        [2.85, 1.16, 0.64],
        [2.85, 1.77, 0.64],
      ],
      "hot",
    );
    line(
      range(33).map((i) => [
        3.4 + 0.35 * Math.cos((i * Math.PI) / 16),
        0.61 + 0.35 * Math.sin((i * Math.PI) / 16),
        0.65,
      ]),
      "water",
    );
    line(
      [
        [3.25, 0.4, 0.66],
        [3.67, 0.61, 0.66],
        [3.25, 0.82, 0.66],
        [3.25, 0.4, 0.66],
      ],
      "water",
    );
    const coil = box(3.25, 0.62, -3.45, 3.85, 1.24, 1.4, "ground");
    tag("Dry cooler", 3.25, 2, -3.45, 2.55);
    for (let j = 0; j < 20; j++)
      line(
        [
          [1.45 + j * 0.19, 0.12, -2.74],
          [1.45 + j * 0.19, 1.1, -2.74],
        ],
        "soft",
      );
    for (let x of [2, 3.25, 4.5]) {
      line(
        range(49).map((i) => [
          x + 0.54 * Math.cos((i * Math.PI) / 24),
          1.26,
          -3.45 + 0.54 * Math.sin((i * Math.PI) / 24),
        ]),
      );
      for (let a of range(6))
        line([
          [x, 1.27, -3.45],
          [
            x + 0.49 * Math.cos(a * 1.047),
            1.27,
            -3.45 + 0.49 * Math.sin(a * 1.047),
          ],
        ]);
    }
    const flows = [];
    function pipe(points, t, dashed) {
      line(points, t, dashed);
      const v = points.map((p) => new T.Vector3(...p));
      for (let i = 1; i < v.length; i++) {
        const dir = v[i].clone().sub(v[i - 1]),
          l = dir.length();
        if (l < 0.25) continue;
        const arr = new T.ArrowHelper(
          dir.normalize(),
          v[i - 1].clone().lerp(v[i], 0.4),
          0.32,
          css(t),
          0.22,
          0.17,
        );
        scene.add(arr);
      }
      const path = new T.CurvePath<T.Vector3>();
      v.slice(1).forEach((b, i) => path.add(new T.LineCurve3(v[i], b)));
      const obj = new T.Points(
        new T.BufferGeometry().setAttribute(
          "position",
          new T.BufferAttribute(new Float32Array(12 * 3), 3),
        ),
        new T.PointsMaterial({ color: css(t), size: 0.066 }),
      );
      scene.add(obj);
      flows.push({ obj, path });
    }
    for (const z of [-1, 1]) {
      pipe(
        [
          [3, 0.35, 0],
          [2.3, 0.35, z * 2.55],
          [-4.65, 0.35, z * 2.55],
          [-4.65, 0.35, z * 2.1],
        ],
        "cold",
        false,
      );
      pipe(
        [
          [-4.65, 2.03, z * 1.62],
          [1.5, 2.03, z * 1.62],
          [2.92, 1.58, 0],
        ],
        "hot",
        true,
      );
    }
    pipe(
      [
        [3.6, 1.6, -0.6],
        [4.65, 1.6, -1.25],
        [4.65, 1.1, -2.8],
      ],
      "hot",
      true,
    );
    pipe(
      [
        [2.25, 0.4, -2.8],
        [2.25, 0.4, -1.2],
        [3.45, 0.4, -0.6],
      ],
      "cold",
      false,
    );
    const labels = [
      [-2, 0.64, 2.55],
      [-1, 2.5, 1.62],
      [4.65, 1.94, -1.3],
      [2.25, 0.75, -1.68],
    ].map(([x, y, z]) => tag("", x, y, z, 2.35));
    const bench = new T.Group();
    assembly(bench, css);
    bench.scale.setScalar(0.06);
    bench.position.set(3.8, 0.8, 3.2);
    scene.add(bench);
    box(3.8, 0.37, 3.2, 1, 0.75, 0.68);
    line([
      [3.8, 1, 3.2],
      [4.4, 1.8, 3.2],
      [5, 1.8, 3.2],
    ]);
    tag("Bench  ↘", 5, 2, 3.2, 1.95);
    const detail = new T.Scene(),
      lens = new T.OrthographicCamera(-9, 9, 5.4, -5.4, 0.1, 100);
    lens.position.set(12, 13, 16);
    lens.lookAt(0, 1, 0);
    assembly(detail, css);
    gl.setSize(600, 360);
    gl.render(detail, lens);
    inset.current?.getContext("2d").drawImage(canvas, 0, 0, 600, 360);
    detail.traverse((o: any) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    const draw = () => gl.render(scene, cam);
    ctrl.addEventListener("change", draw);
    const resize = new ResizeObserver(() => {
      cam.aspect = el.clientWidth / el.clientHeight;
      cam.fov = cam.aspect < 1.25 ? 58 : 39;
      cam.updateProjectionMatrix();
      gl.setPixelRatio(tier.ratio());
      gl.setSize(el.clientWidth, el.clientHeight);
      draw();
    });
    resize.observe(el);
    let frame = 0;
    update.current = (kw, stop, percent, values) => {
      labels.forEach((sprite, i) => {
        sprite.visible = !stop && values[i] != null;
        if (!sprite.visible) return;
        const texture = sprite.material.map,
          ctx = (texture.image as HTMLCanvasElement).getContext("2d");
        ctx.fillStyle = css("pane");
        ctx.fillRect(0, 0, 512, 96);
        ctx.strokeRect(0, 0, 512, 96);
        ctx.fillStyle = ink;
        ctx.fillText(
          ["Supply", "Return", "Inlet", "Outlet"][i] +
            " " +
            fmt(values[i]) +
            " °C",
          256,
          65,
          490,
        );
        texture.needsUpdate = true;
      });
      cancelAnimationFrame(frame);
      let shade = new T.Color(css("ground")).lerp(
        new T.Color(css("hot")),
        (Math.ceil(kw / 2) - 1) / 9,
      );
      for (let i = 0; i < 18; i++) racks.setColorAt(i, shade);
      racks.instanceColor.needsUpdate = true;
      coil.material.color
        .set(css("pane"))
        .lerp(new T.Color(css("cold")), percent / 100);
      function render(time) {
        if (tier.slow(time)) gl.setPixelRatio(tier.ratio());
        for (const { obj, path } of flows) {
          obj.visible = !stop;
          if (stop) continue;
          const p = obj.geometry.attributes.position;
          for (let j = 0; j < 12; j++) {
            const v = path.getPoint((j / 12 + time / 9500) % 1);
            p.setXYZ(j, v.x, v.y, v.z);
          }
          p.needsUpdate = true;
          obj.frustumCulled = false;
        }
        draw();
        if (!stop && !matchMedia("(prefers-reduced-motion: reduce)").matches)
          frame = requestAnimationFrame(render);
      }
      render(0);
    };
    return () => {
      update.current = null;
      cancelAnimationFrame(frame);
      resize.disconnect();
      ctrl.dispose();
      scene.traverse((o: any) => {
        o.geometry?.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      });
      release(gl);
      canvas.remove();
    };
  }, [dark, lost, reset]);
  useEffect(
    () => update.current?.(load, stopped, cooling, temperatures),
    [load, stopped, cooling, reset, dark, lost, ...temperatures],
  );
  return lost ? (
    <>
      <p>
        3D unavailable · 18 racks in two rows → CDU → dry cooler → CDU → racks.
      </p>
      <button onClick={() => F(false)}>Retry 3D</button>
    </>
  ) : (
    <div ref={ref} className="hallFloor" />
  );
}
export default function Hall({ dark, s, label, off = false }) {
  const inset = useRef<HTMLCanvasElement>(null);
  const [load, L] = useState(8),
    [percent, P] = useState(75),
    [air, A] = useState(22),
    [stop, S] = useState(off),
    [minute, M] = useState(20),
    [reset, Z] = useState(0);
  const { samples, input, flow } = heat(load, percent, air, stop),
    now = samples[minute];
  const alternative = heat(load, percent, air, !stop).samples;
  const high =
    Math.ceil(
      Math.max(...[...samples, ...alternative].map((x) => x.temp)) / 10,
    ) *
      10 +
    5;
  const y = (t) => 133 - ((t - 10) / (high - 10)) * 120;
  const run: any = Object.values(assumptions)[0];
  const estimate = recovery(run, input, 0.5);
  return (
    <div className="hallGrid">
      <div>
        <section>
          <div className="line">
            <b>H–01　Liquid cooling circuit</b>
            <button onClick={() => Z(reset + 1)}>Reset view</button>
          </div>
          <Floor
            temperatures={now.points}
            inset={inset}
            load={load}
            cooling={percent}
            stopped={stop}
            dark={dark}
            reset={reset}
          />
          <div className="line">
            <b className="cold">→ Supply</b>
            <b className="hot">⇢ Return</b>
            <small>600 mm grid · invented layout</small>
          </div>
          <small>
            Slats mark rack fronts. Diagonals mark rears. Rack fill shows load
            in ten steps. Drag to orbit.
          </small>
          {!stop && (
            <details>
              <summary>Pipe temperatures in text</summary>
              <div className="points">
                {[
                  "Rack supply",
                  "Rack return",
                  "Cooler inlet",
                  "Cooler outlet",
                ].map((k, i) => (
                  <div key={k}>
                    <small>{k}</small>
                    <h2>{fmt(now.points[i])} °C</h2>
                  </div>
                ))}
              </div>
            </details>
          )}
        </section>
        <section className="inset">
          <a href="#rig">
            <canvas
              width="600"
              height="360"
              ref={inset}
              aria-label="Magnified schematic of the simulated rig"
            />
          </a>
          <div>
            <b>Bench inset · {label}</b>
            <p>
              Block {fmt(s.hot)} °C　Cold {fmt(s.cold)} °C
            </p>
            <small>
              Separate simulator. Assumed footprint 840 × 480 mm. Physical
              dimensions pending.
            </small>
            <p>
              <a href="#rig">Inspect assembly →</a>
            </p>
          </div>
        </section>
      </div>
      <div>
        <section>
          <b>Simulated heat load</b>
          <h2>{input} kW</h2>
          <small>18 racks · {flow} kg/s loop flow</small>
          <div className="buttons">
            <button aria-pressed={!stop} onClick={() => S(false)}>
              Circulating
            </button>
            <button aria-pressed={stop} onClick={() => S(true)}>
              Pump stopped
            </button>
          </div>
          {[
            [load, L, "Rack load", 1, 20, "kW"],
            [percent, P, "Cooling", 0, 100, "%"],
            [air, A, "Ambient air", 15, 35, "°C"],
          ].map(([v, f, k, min, max, u]: any) => (
            <label key={k}>
              {k}　{v} {u}
              <input
                aria-label={k}
                type="range"
                min={min}
                max={max}
                value={v}
                onChange={(e) => f(+e.target.value)}
              />
            </label>
          ))}
          <hr />
          <small>Loop temperature</small>
          <strong className="big">{fmt(now.temp)} °C</strong>
          <small>
            Solid · Pump {stop ? "off" : "on"}　 Dashed · Pump{" "}
            {stop ? "on" : "off"}
          </small>
          <svg
            viewBox="0 0 320 164"
            aria-label="Simulated temperature over sixty minutes"
            role="img"
          >
            {[10, (high + 10) / 2, high].map((t) => (
              <g key={t}>
                <text y={y(t) + 5} x="0">
                  {t}
                </text>
                <path d={"M39 " + y(t) + "H311"} stroke="var(--rule)" />
              </g>
            ))}
            <polyline
              points={alternative
                .map((a) => [40 + a.minute * 4.45, y(a.temp)].join(","))
                .join(" ")}
              fill="none"
              stroke="var(--cold)"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            <polyline
              points={samples
                .map((a) => [40 + a.minute * 4.45, y(a.temp)].join(","))
                .join(" ")}
              fill="none"
              stroke="var(--hot)"
              strokeWidth="2"
            />
            <circle
              cx={40 + minute * 4.45}
              cy={y(now.temp)}
              r="5"
              fill="var(--ink)"
            />
            <text x="40" y="156">
              0
            </text>
            <text x="256" y="156">
              60 min
            </text>
          </svg>
          <label>
            Elapsed time　{minute} min
            <input
              aria-label="Elapsed time"
              type="range"
              min="0"
              max="60"
              value={minute}
              onChange={(e) => M(+e.target.value)}
            />
          </label>
          <p>Heat rejected　{fmt(now.rejected)} kW</p>
          {stop && <p>No flow. Pipe temperatures unavailable.</p>}
          {now.temp >= 95 && (
            <p role="alert">
              Outside the liquid model’s useful range. Phase changes are
              excluded.
            </p>
          )}
          <details>
            <summary>Model assumptions</summary>
            <p>
              2,000 kg water at 30 °C initially. Heat capacity 4.18 kJ/kg·K.
              Flow 12 kg/s. Full cooling conductance 15 kW/K. Exchanger approach
              2 K. All rack power becomes heat. All values assumed.
            </p>
          </details>
        </section>
        <section>
          <b>Water recovery</b>
          <p>
            {estimate == null
              ? "No measured yield yet, so there is nothing to scale up."
              : "Estimated · " +
                run.ml +
                " mL ÷ " +
                run.hours +
                " h × " +
                input +
                " kW × 50% assumed capture ÷ " +
                run.watts +
                " W = " +
                fmt(estimate, 3) +
                " L/h"}
          </p>
        </section>
      </div>
    </div>
  );
}
