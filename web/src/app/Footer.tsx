import type { Keyboard } from "./useKeyboard";
export function Footer({
  help,
  forget,
}: {
  help: Keyboard["help"];
  forget: () => void;
}) {
  return (
    <footer className="line">
      <button onClick={() => help.current.showModal()}>
        Keyboard help (?)
      </button>
      <small>Dewline　 /　 Simulation only · API v2</small>
      <button onClick={forget}>Forget token</button>
    </footer>
  );
}
