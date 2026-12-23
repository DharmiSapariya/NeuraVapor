import hall from "./hall.webp";
import bench from "./bench.webp";
import runs from "./runs.webp";
import { useEffect, useRef } from "react";
const frames = [hall, bench, runs];
const scenarios = [
  [
    "hall?pump=off",
    "Stop the hall pump",
    "Compare loop temperatures with and without circulation after 20 minutes.",
    "Open cooling hall",
  ],
  [
    "bench?scenario=blocked",
    "Block the bench loop",
    "Start the bench with a blocked line and watch the flow interlock respond.",
    "Test the interlock",
  ],
  [
    "runs?sample=clean",
    "Replay a run",
    "Trace the block temperature against the setpoint in a saved simulation.",
    "Open replay",
  ],
];
export function Experiments() {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) =>
          e.target.classList.toggle("inView", e.isIntersecting),
        ),
      { threshold: 0.4 },
    );
    for (const child of list.current.children) observer.observe(child);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="experiments" ref={list}>
      {scenarios.map(([url, title, question, action], i) => (
        <a className="experiment" key={url} href={"#" + url}>
          <div>
            <h3>{title}</h3>
            <p>{question}</p>
            <b>
              {action} <span>↗</span>
            </b>
          </div>
          <div className="labDrawing" aria-hidden="true">
            <img loading="lazy" alt="" src={frames[i]} />
          </div>
        </a>
      ))}
    </div>
  );
}
