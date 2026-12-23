import { browserTransport } from "./browser";
import { api as serverCall } from "./server";
import type { Transport } from "./transport";
export const site = import.meta.env.VITE_TRANSPORT === "browser";
export const simulator = site ? browserTransport() : null;
export const transport: Transport = site
  ? simulator
  : { kind: "server", call: serverCall };
export const api = transport.call;
