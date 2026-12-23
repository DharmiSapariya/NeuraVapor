import { lazy } from "react";
import { Shell } from "./app/Shell";
import { createRoot } from "react-dom/client";
import "./style.css";
import "./styles/tokens.css";
const Hall = lazy(() => import("./views/Hall"));
const Rig = lazy(() => import("./views/Rig"));
createRoot(document.getElementById("root")).render(
  <Shell {...{ Hall, Rig }} />,
);
