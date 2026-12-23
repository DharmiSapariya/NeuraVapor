export async function api(path, body?) {
  const r = await fetch("/api/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      "X-Token": sessionStorage.token ?? "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(3600),
  });
  if (!r.ok)
    throw Error((await r.json().catch(() => ({}))).error ?? r.statusText);
  return path.endsWith(".csv") ? r.text() : r.json();
}
