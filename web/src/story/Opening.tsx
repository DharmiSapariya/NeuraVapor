import { useLayoutEffect, useRef } from "react";
import "./opening.css";

// Only the initial visit to the story gets an entrance. Returning from the
// simulator or opening a deep link should take the visitor straight there.
let eligible = import.meta.env.VITE_TRANSPORT === "browser" && !location.hash;

export function Opening() {
  const layer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = layer.current;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (!eligible) return;
    eligible = false;
    if (scrollY || motion.matches || location.hash) return;
    const logo = el.parentElement.querySelector<HTMLElement>("header .logo");
    const rect = logo.getBoundingClientRect();
    const width = parseFloat(getComputedStyle(logo, "::before").width);
    if (!width) return;
    el.style.setProperty("--landing-x", rect.left + width / 2 + "px");
    el.style.setProperty("--landing-y", rect.top + rect.height / 2 + "px");
    el.style.setProperty("--landing-scale", String(width / 96));
    el.classList.add("playing");
    const events = new AbortController();
    const finish = () => {
      el.classList.remove("playing");
      events.abort();
    };
    const options = { signal: events.signal, passive: true };
    for (const event of [
      "pointerdown",
      "keydown",
      "wheel",
      "scroll",
      "pagehide",
    ]) {
      window.addEventListener(event, finish, options);
    }
    motion.addEventListener("change", finish, options);
    el.addEventListener(
      "animationend",
      (e) => {
        if (e.animationName === "dockMark") finish();
      },
      options,
    );
    const fallback = window.setTimeout(finish, 1700);
    return () => {
      clearTimeout(fallback);
      finish();
    };
  }, []);
  return (
    <div className="opening" ref={layer} aria-hidden="true">
      <svg viewBox="0 0 48 56">
        <path
          className="heatCap"
          d="M24 1C19 9 7 19 4 30C13 19 24 30 33 13L24 1Z"
        />
        <path
          className="pool"
          d="M36 17C28 35 10 22 3 36C4 47 13 55 24 55C36 55 45 46 45 34C45 28 41 22 36 17Z"
        />
      </svg>
    </div>
  );
}
