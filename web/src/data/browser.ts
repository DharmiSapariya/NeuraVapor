import { BrowserController } from "./browser/controller.ts";
import { runner } from "./browser/transport.ts";
import { storeRuns } from "./browser/storage.ts";

export function browserTransport() {
  const controller = new BrowserController();
  const storageBlocked = storeRuns(controller);
  const model = runner(controller);
  document.addEventListener("visibilitychange", model.visibility);
  if (import.meta.hot)
    import.meta.hot.dispose(() => {
      document.removeEventListener("visibilitychange", model.visibility);
      model.dispose();
    });
  return { ...model, storageBlocked };
}
