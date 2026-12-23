import { WebGLRenderer } from "three";
let shared: WebGLRenderer;
export function acquire() {
  if (!shared || shared.getContext().isContextLost())
    shared = new WebGLRenderer({ antialias: true, alpha: true });
  shared.resetState();
  const c = shared.domElement;
  c.removeAttribute("style");
  c.removeAttribute("aria-label");
  c.removeAttribute("role");
  shared.setPixelRatio(1);
  return shared;
}
export function release(gl: WebGLRenderer) {
  gl.renderLists.dispose();
  const c = gl.domElement;
  c.onclick = c.onpointerleave = c.onpointerdown = c.onpointerup = null;
  loss?.abort();
  c.remove();
}

let loss: AbortController;
export function onLoss(canvas: HTMLCanvasElement, listener: EventListener) {
  loss?.abort();
  loss = new AbortController();
  canvas.addEventListener("webglcontextlost", listener, {
    signal: loss.signal,
  });
}
