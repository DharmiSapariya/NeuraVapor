import { site } from "../data/client";
import type { Keyboard } from "./useKeyboard";
export function Footer({
  source,
  help,
  forget,
}: {
  source: string;
  help: Keyboard["help"];
  forget: () => void;
}) {
  return (
    <footer className="line">
      <button onClick={() => help.current.showModal()}>
        Keyboard help (?)
      </button>
      <small>Designed and built with love by Dharmi ♥ · {source}</small>
      {!site && <button onClick={forget}>Forget token</button>}
    </footer>
  );
}
