"""Drive the real Python controller and dump every snapshot."""

import json, os, sys, tempfile, csv, random, contextlib
from pathlib import Path
from datetime import datetime, timedelta

sys.path.insert(0, os.getcwd() if len(sys.argv) < 3 else sys.argv[2])
os.environ["MD_SIMULATE"] = "1"

from controller import config, control, app, logger
from controller.hardware import SimHW

random.seed(421)


class Clock:
    t = 0.0

    def time(self):
        return self.t

    monotonic = time

    def now(self):
        return datetime(2025, 1, 1) + timedelta(seconds=self.t)


KEYS = [
    "state",
    "fault",
    "hot",
    "cold",
    "flow",
    "flow_ok",
    "target",
    "duty",
    "seq",
    "water",
    "sound",
    "fresh",
    "collected_ml",
    "sample_age_s",
    "time",
]

CASES = {
    "collection": [
        ["collect", 10],
        ["start"],
        ["tick", 2],
        ["collect", 0],
        ["collect", 12],
        ["collect", 0.25],
        ["collect", 1001],
        ["reset"],
        ["tick", 1],
        ["wait", 4],
        ["wait", 1],
        ["stop"],
    ],
    "grace": [["start"], ["scenario", "blocked"], ["tick", 8], ["stop"]],
    "first85": [
        ["start"],
        ["probe", 85],
        ["tick", 1],
        ["probe", 30],
        ["tick", 1],
        ["probe", 85],
        ["tick", 1],
    ],
    "normal": [
        ["start"],
        ["tick", 150],
        ["target", 35],
        ["tick", 10],
        ["stop"],
        ["tick", 5],
    ],
    "blocked": [
        ["start"],
        ["tick", 5],
        ["scenario", "blocked"],
        ["tick", 12],
        ["start"],
        ["scenario", "normal"],
        ["clear"],
        ["tick", 2],
    ],
    "failure": [
        ["start"],
        ["tick", 5],
        ["scenario", "failure"],
        ["tick", 4],
        ["scenario", "normal"],
        ["clear"],
        ["start"],
        ["tick", 3],
    ],
    "low": [["start"], ["tick", 3], ["scenario", "low"], ["tick", 2]],
    "overheat": [
        ["scenario", "overheat"],
        ["tick", 2],
        ["start"],
        ["scenario", "normal"],
        ["clear"],
        ["tick", 2],
    ],
    "missing": [
        ["scenario", "missing"],
        ["start"],
        ["tick", 20],
        ["target", 90],
        ["tick", 1],
    ],
}


def run(steps):
    clock = Clock()
    control.time = clock
    logger.datetime = control.datetime = clock
    directory = Path(tempfile.mkdtemp(dir=tmp))
    directory.mkdir(exist_ok=True)
    config.LOG_FILE = str(directory / "md_log.csv")
    app.ctl = c = control.Controller(SimHW())
    client = app.app.test_client()
    headers = {"X-Token": config.API_TOKEN}
    ids = []

    out = []

    def snap(ok=True):
        s = c.snapshot()
        if s["run_id"] and s["run_id"] not in ids:
            ids.append(s["run_id"])
        out.append({"ok": ok, **{k: s[k] for k in KEYS}})

    for step in steps:
        op = step[0]
        if op == "tick":
            for _ in range(step[1]):
                clock.t += config.LOOP_S
                c.tick(config.LOOP_S)
                snap()
            continue
        ok = True
        if op == "start":
            ok, _ = c.start()
        elif op == "stop":
            c.stop()
        elif op == "clear":
            c.clear_fault()
        elif op == "target":
            c.set_target(step[1])
        elif op == "wait":
            clock.t += step[1]
        elif op == "probe":
            c.hw.read_temps = lambda t=step[1]: (t, 22)
        elif op in ("collect", "reset"):
            ok = (
                client.post(
                    "/api/collected" + ("/reset" if op == "reset" else ""),
                    headers=headers,
                    json={"ml": step[1]} if op == "collect" else {},
                ).status_code
                == 200
            )
        elif op == "scenario":
            c.hw.scenario = step[1]
        snap(ok)
    if c.logf:
        c.logf.close()
    recordings = []
    for rid in ids:
        with (directory / (rid + ".csv")).open(newline="") as handle:
            recordings.append(list(csv.reader(handle)))
    return dict(steps=steps, out=out, recordings=recordings)


with tempfile.TemporaryDirectory() as tmp, contextlib.redirect_stdout(sys.stderr):
    result = {name: run(steps) for name, steps in CASES.items()}
    meta = (
        app.app.test_client()
        .get("/api/meta", headers={"X-Token": config.API_TOKEN})
        .json
    )
with open(sys.argv[1], "w") as f:
    json.dump({"meta": meta, "cases": result}, f, separators=(",", ":"))
