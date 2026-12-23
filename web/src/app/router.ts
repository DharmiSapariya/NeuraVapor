import { useState, useEffect } from "react";
export function useRoute() {
  const [route, routeTo] = useState(location.hash.slice(1));
  const [page, id] = route.replace(/^rig-/, "rig/").split("/");
  useEffect(() => {
    const hash = () => {
      routeTo(location.hash.slice(1));
      scrollTo(0, 0);
    };
    window.addEventListener("hashchange", hash);
    return () => {
      window.removeEventListener("hashchange", hash);
    };
  }, []);
  const bench = !["rig", "parts", "runs", "hall"].includes(page);
  return { page, id, bench };
}
