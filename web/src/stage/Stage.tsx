import { quality } from "../quality";
import * as T from "three";
import { useEffect, useRef, useState } from "react";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { acquire, release, onLoss } from "./renderer";
import { cameraRail } from "./shots";
import { hall, bench } from "./sets";
import { membrane, narrator } from "./drop";
import { smooth } from "./physics";
export default function Stage({
  chapter: c,
  blocked,
  warm,
  dark,
  poster,
  root,
}) {
  const host = useRef<HTMLDivElement>(null),
    [failed, fail] = useState(false),
    invalidate = useRef(() => {}),
    settings = useRef({ blocked, warm });
  useEffect(() => {
    settings.current = { blocked, warm };
    invalidate.current();
  }, [blocked, warm]);
  useEffect(() => {
    if (failed) return;
    const el = host.current,
      article = root.current.querySelectorAll("article")[c],
      css = (k) =>
        getComputedStyle(el)
          .getPropertyValue("--" + k)
          .trim();
    let gl: T.WebGLRenderer;
    try {
      gl = acquire();
    } catch {
      fail(true);
      return;
    }
    const canvas = gl.domElement;
    el.append(canvas);
    canvas.setAttribute("role", "img");
    canvas.setAttribute(
      "aria-label",
      article.querySelector("h1,h2").textContent + " · schematic illustration",
    );
    onLoss(canvas, () => fail(true));
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(44, 1, 0.05, 150),
      move = cameraRail(c);
    const sun = new T.DirectionalLight("white", 2);
    sun.position.set(3, 8, 6);
    scene.add(sun, new T.HemisphereLight("white", css("soft"), 1.8));
    const { drop, stretch } = narrator(scene, css, c < 2);
    const racks = c === 1 ? hall(scene, css) : null;
    const rig = [0, 2, 3].includes(c) ? bench(scene, css, c) : null;
    const gap =
      c >= 3 && c <= 6 ? membrane(scene, css, innerWidth < 600) : null;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)"),
      debug = el.querySelector("output");
    const controls = debug ? new OrbitControls(cam, canvas) : null;
    let frame = 0,
      last = 0,
      p = 0,
      goal = 0,
      first = true,
      orbit = false,
      shot = 0;
    function paint() {
      gl.render(scene, cam);
      canvas.dataset.calls = String(gl.info.render.calls);
      canvas.dataset.shot = String(shot);
      if (debug)
        debug.value =
          "S" +
          shot +
          " · " +
          cam.position
            .toArray()
            .map((v) => v.toFixed(2))
            .join(" / ") +
          " · " +
          cam.fov.toFixed(1) +
          "°";
    }
    controls?.addEventListener("start", () => {
      orbit = true;
    });
    controls?.addEventListener("change", () => {
      if (orbit) paint();
    });
    function draw(now: number) {
      frame = 0;
      if (document.hidden || orbit) return;
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      p =
        first || reduced.matches || Math.abs(goal - p) < 0.0005
          ? goal
          : p + (goal - p) * (1 - Math.exp(-dt / 0.12));
      first = false;
      shot = move(cam, p);
      const { blocked, warm } = settings.current;
      racks?.(p, drop);
      rig?.(p, blocked, drop);
      gap?.(c === 6 ? 5 : c, c === 6 ? 1 : p, warm, drop, stretch);
      canvas.style.opacity = String(
        c === 6
          ? 1 - smooth(p, 0, 0.15)
          : c === 3 && p > 0.32 && p < 0.48
            ? Math.abs(p - 0.4) / 0.08
            : 1,
      );
      if (c === 6 && p >= 0.15) canvas.style.visibility = "hidden";
      else canvas.style.visibility = "";
      article.style.setProperty(
        "--draw",
        String(reduced.matches ? 1 : smooth(p, 0.24, 0.55)),
      );
      article.style.setProperty(
        "--mark",
        String(reduced.matches ? 1 : smooth(p, 0.5, 0.65)),
      );
      if (c !== 6 || p < 0.15) paint();
      else canvas.dataset.calls = "0";
      canvas.dataset.progress = p.toFixed(4);
      if (goal !== p) wake();
    }
    function wake() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function scroll() {
      orbit = false;
      const bounds = article.getBoundingClientRect(),
        mid = innerWidth <= 800 ? innerHeight * 0.55 + 64 : innerHeight * 0.5;
      goal = reduced.matches
        ? [0, 0.3, 0.53, 0.68, 0.68, 0.64, 1][c]
        : T.MathUtils.clamp(
            c === 0
              ? scrollY / Math.max(1, bounds.bottom + scrollY - mid)
              : (mid - bounds.top) / bounds.height,
            0,
            1,
          );
      if (first || p !== goal) wake();
    }
    invalidate.current = wake;
    const tier = quality();
    const resize = new ResizeObserver(() => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      cam.aspect = w / h;
      gl.setPixelRatio(Math.min(tier.ratio(), Math.sqrt(1800000 / (w * h))));
      gl.setSize(w, h);
      wake();
      scroll();
    });
    resize.observe(el);
    addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("visibilitychange", wake);
    reduced.addEventListener("change", scroll);
    return () => {
      invalidate.current = () => {};
      cancelAnimationFrame(frame);
      resize.disconnect();
      controls?.dispose();
      removeEventListener("scroll", scroll);
      document.removeEventListener("visibilitychange", wake);
      reduced.removeEventListener("change", scroll);
      scene.traverse((o: any) => {
        if (o.isInstancedMesh) o.dispose();
        o.geometry?.dispose();
        o.material?.dispose();
      });
      release(gl);
    };
  }, [c, dark, failed]);
  return failed ? (
    poster
  ) : (
    <div className="viewport" ref={host}>
      {location.search.includes("shots=1") && <output />}
    </div>
  );
}
