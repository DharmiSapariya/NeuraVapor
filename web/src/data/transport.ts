export interface Transport {
  kind: "server" | "browser";
  call(path: string, body?: unknown): Promise<any>;
}
