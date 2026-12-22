import math
import csv, hmac, os, random, signal, sys, threading, time
from datetime import datetime
from . import config

from .hardware import RealHW, SimHW
from .control import Controller, TRANSITIONS
from flask import Flask, jsonify, request, Response

from flask import send_from_directory
from .logger import folder, record
import re, json
from pathlib import Path

root = Path(config.BASE)
app = Flask(
    __name__, static_folder=str(root / "web/dist/assets"), static_url_path="/assets"
)
app.config["MAX_CONTENT_LENGTH"] = 4096
ctl = None


def check_auth():
    """Returns an error response, or None if the request is allowed."""
    if not config.API_TOKEN:
        return jsonify(error="remote control disabled: set MD_TOKEN in .env"), 503
    if not hmac.compare_digest(
        request.headers.get("X-Token", "").encode(), config.API_TOKEN.encode()
    ):
        return jsonify(error="wrong token"), 401
    return None


@app.get("/")
def index():
    return send_from_directory(root / "web/dist", "index.html")


@app.get("/api/status")
def api_status():
    return check_auth() or jsonify(ctl.snapshot())


def command(fn, *args):
    bad = check_auth()
    if bad:
        return bad
    ok, msg = fn(*args)
    return (jsonify(ok=True, msg=msg), 200) if ok else (jsonify(error=msg), 409)


@app.post("/api/start")
def api_start():
    return command(ctl.start)


@app.post("/api/stop")
def api_stop():
    return command(ctl.stop)


@app.post("/api/clear")
def api_clear():
    return command(ctl.clear_fault)


@app.post("/api/setpoint")
def api_setpoint():
    try:
        v = (request.get_json(silent=True) or {})["value"]
        if type(v) not in (int, float) or not math.isfinite(v):
            raise ValueError
    except (OverflowError, KeyError, TypeError, ValueError):
        return jsonify(error='send {"value": number}'), 400
    return command(ctl.set_target, v)


@app.before_request
def authenticate():
    if request.path.startswith("/api/"):
        return check_auth()


@app.post("/api/simulation")
def simulate():
    data = request.get_json(silent=True)
    mode = data.get("scenario") if isinstance(data, dict) else None
    if not config.SIMULATE or mode not in (
        "normal",
        "missing",
        "failure",
        "low",
        "overheat",
        "blocked",
    ):
        return jsonify(error="Unknown scenario"), 400
    with ctl.lock:
        ctl.hw.scenario = mode
    return jsonify(ok=True)


@app.get("/api/meta")
def meta():
    return jsonify(
        pins={
            k[4:].lower(): v for k, v in vars(config).items() if k.startswith("PIN_")
        },
        limits=dict(
            flow=config.MIN_FLOW_LMIN, water=config.WATER_MIN, hot=config.MAX_HOT
        ),
        duty={k: getattr(config, k.upper() + "_DUTY") for k in ctl.duty},
        pwm=config.PWM_HZ,
        transitions=TRANSITIONS,
    )


pattern = r"(?:sim-[0-9]{8}-[0-9]{6}-[0-9]{6}|md_log)"


@app.get("/api/runs")
def runs():
    return jsonify(
        sorted(
            [
                p.stem
                for p in folder().glob("*.csv")
                if re.fullmatch(pattern, p.stem) and not p.is_symlink()
            ],
            reverse=True,
        )
    )


@app.get("/api/runs/<rid>.csv")
def download(rid):
    if not re.fullmatch(pattern, rid) or (folder() / (rid + ".csv")).is_symlink():
        return jsonify(error="Unknown run"), 404
    return send_from_directory(folder(), rid + ".csv", as_attachment=True, max_age=0)


@app.post("/api/collected")
@app.post("/api/collected/reset")
def collected():
    reset = request.path.endswith("/reset")
    payload = request.get_json(silent=True)
    v = payload.get("ml") if isinstance(payload, dict) else None
    if not reset and (type(v) not in (int, float) or not 0 <= v <= 1000):
        return jsonify(error="Enter 0 to 1000 ml"), 400
    with ctl.lock:
        if not ctl.run_id:
            return jsonify(error="Start a run first"), 409
        ctl.collected_ml = None if reset else (ctl.collected_ml or 0) + v
        record(ctl)
        return jsonify(ok=True, collected_ml=ctl.collected_ml)


def main():
    global ctl
    if not config.SIMULATE:
        raise SystemExit("Simulation only. Set MD_SIMULATE=1")
    ctl = Controller(SimHW())

    def bye(*_):
        ctl.shutdown()
        sys.exit(0)

    signal.signal(signal.SIGTERM, bye)
    signal.signal(signal.SIGINT, bye)

    threading.Thread(target=ctl.loop, daemon=True).start()
    if not config.API_TOKEN:
        print("WARNING: MD_TOKEN not set, remote control disabled", flush=True)
    app.run(host="127.0.0.1", port=config.PORT, threaded=True)


if __name__ == "__main__":
    main()
