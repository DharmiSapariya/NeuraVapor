import { useState, useEffect } from "react";
import { sourceCopy } from "./source";
import { fresh } from "../model";
import { api, site, simulator } from "./client";
import type { Speed } from "./browser/transport.ts";
export function useTelemetry() {
  const [token, setToken] = useState(() =>
      site ? "" : (sessionStorage.token ?? ""),
    ),
    [meta, setMeta] = useState<any>(),
    [sample, setSample] = useState<any>(),
    [at, setReceivedAt] = useState(0),
    [now, setNow] = useState(performance.now()),
    [rows, setRows] = useState([]),
    [polls, setPolls] = useState([]),
    [msg, setMessage] = useState(""),
    [draft, setDraft] = useState<number>(),
    [loading, setLoading] = useState(false),
    [retry, retryNow] = useState(0),
    [visible, setVisible] = useState(!document.hidden);
  const [speed, changeSpeed] = useState<Speed>(1);
  function setSpeed(v: Speed) {
    simulator?.setSpeed(v);
    changeSpeed(v);
  }
  const connected = site || !!token;
  useEffect(() => {
    const visibility = () => {
      setVisible(!document.hidden);
      if (site && !document.hidden)
        setMessage("Paused while the tab was hidden");
    };
    document.addEventListener("visibilitychange", visibility);
    let timer = setInterval(() => setNow(performance.now()), 500);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    if (!connected || !visible) return;
    let active = true,
      timer,
      delay = setTimeout(() => {
        if (active) setLoading(true);
      }, 400);
    async function poll() {
      try {
        if (!meta) {
          let m = await api("meta");
          if (active) setMeta(m);
        }
        const a = await api("status");
        if (!active) return;
        setSample(a);
        setReceivedAt(performance.now());
        setPolls((q) => [...q.slice(-29), true]);
        setRows((r) =>
          r.at(-1)?.seq === a.seq && r.at(-1)?.state === a.state
            ? r
            : [...r.slice(-299), a],
        );
      } catch (e) {
        if (active) {
          setPolls((q) => [...q.slice(-29), false]);
          setMessage(e.message);
        }
      } finally {
        clearTimeout(delay);
        if (active) {
          setLoading(false);
          if (!site) timer = setTimeout(poll, 1000);
        }
      }
    }
    poll();
    const unsubscribe = simulator?.subscribe(poll);
    return () => {
      unsubscribe?.();
      active = false;
      clearTimeout(timer);
      clearTimeout(delay);
    };
  }, [retry, token, !!meta, visible]);
  const good = fresh(sample, Math.max(0, now - at) * speed),
    lost = polls.at(-1) === false || now - at > 5500;
  const s = { ...sample, fresh: good && !lost };
  const link = lost ? "lost" : good ? "live" : "stale";
  const source = sourceCopy(sample?.source, link);
  async function send(p, b = {}) {
    setMessage(p === "stop" ? "Stopping…" : "Sending…");
    try {
      let a = await api(p, b);
      setMessage(
        p === "stop"
          ? "Stopped"
          : p === "setpoint"
            ? "Setpoint " + a.msg + " °C"
            : p === "simulation"
              ? "Scenario updated"
              : (a.msg ?? "Recorded"),
      );
      retryNow((x) => x + 1);
    } catch (e) {
      setMessage(
        e.message +
          (p === "stop" && !site
            ? ". Cut the 12 V supply if the rig is still running."
            : ""),
      );
    } finally {
      setDraft(undefined);
    }
  }
  function forget() {
    sessionStorage.removeItem("token");
    setToken("");
    setSample(null);
    setMeta(null);
    setRows([]);
    setPolls([]);
    setMessage("");
    setLoading(false);
  }

  return {
    sample: s,
    raw: sample,
    link,
    source,
    label: source.label,
    meta,
    rows,
    polls,
    msg,
    send,
    loading,
    connected,
    speed,
    setSpeed,
    storageBlocked: simulator?.storageBlocked(),
    setToken,
    setMessage,
    draft,
    setDraft,
    forget,
    age:
      s.sample_age_s == null
        ? null
        : s.sample_age_s + (Math.max(now - at, 0) * speed) / 1000,
  };
}
export type Telemetry = ReturnType<typeof useTelemetry>;
