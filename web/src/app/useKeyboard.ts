import { useEffect, useRef, useState } from "react";
export function useKeyboard() {
  const [table, setTable] = useState(false);
  const [labels, showLabels] = useState(true),
    [dims, showDims] = useState(true);
  const help = useRef<HTMLDialogElement>(null);
  const stop = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const key = (e) => {
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) ||
        help.current?.open
      )
        return;
      switch (e.key.toLowerCase()) {
        case "?":
          help.current?.showModal();
          break;
        case "t":
          setTable((v) => !v);
          break;
        case "l":
          showLabels((v) => !v);
          break;
        case "d":
          showDims((v) => !v);
          break;
      }
      if (
        e.key.toLowerCase() === "s" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) &&
        !e.ctrlKey &&
        !e.metaKey
      )
        stop.current?.focus();
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
    };
  }, []);
  return { table, setTable, labels, dims, help, stop };
}
export type Keyboard = ReturnType<typeof useKeyboard>;
