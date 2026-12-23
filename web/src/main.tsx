import { lazy } from "react";
import { Shell } from "./app/Shell";
import { createRoot } from "react-dom/client";
import "./style.css";
const Hall = lazy(() => import("./views/Hall"));
const Rig = lazy(() => import("./views/Rig"));
const Rain = lazy(() =>
  import("@designcodeio/threeui/components/CondensationBackground").then(
    (m) => ({ default: m.CondensationBackground }),
  ),
);
createRoot(document.getElementById("root")).render(
  <Shell {...{ Hall, Rig, Rain }} />,
);
