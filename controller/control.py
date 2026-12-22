import math
import csv, hmac, os, random, signal, sys, threading, time
from datetime import datetime
from . import config

from .hardware import OUTS
from .logger import begin, record


TRANSITIONS = [
    ["IDLE", "Start", "RUNNING"],
    ["RUNNING", "Stop", "IDLE"],
    ["RUNNING", "Trip", "FAULT"],
    ["IDLE", "Overheat", "FAULT"],
    ["FAULT", "Clear", "IDLE"],
]


class Controller:
    def __init__(self, hw):
        self.hw = hw
        self.lock = threading.RLock()
        self.stop_evt = threading.Event()
        self.state, self.fault = "IDLE", ""
        self.target = config.TARGET_HOT
        self.started_at = 0.0
        self.noflow = self.sensor_fail = 0
        self.flow_ok = False
        self.duty = {n: 0.0 for n in OUTS}
        self.latest = {}
        self.seq = 0
        self.run_id = self.collected_ml = self.sample_at = self.logf = None

    # ---- outputs ----
    def _set(self, name, duty):
        self.duty[name] = duty
        self.hw.set(name, duty)

    def _all_off(self):
        self.flow_ok = False
        self.hw.all_off()
        for n in OUTS:
            self.duty[n] = 0.0

    # ---- commands (called from the web page) ----
    def start(self):
        with self.lock:
            if self.state == "FAULT":
                return False, "clear the fault first"
            if self.state != "RUNNING":
                begin(self)
                self.state, self.started_at = "RUNNING", time.time()
                self.noflow = self.sensor_fail = 0
                self.flow_ok = False
                self._set("pump", config.PUMP_DUTY)
                self._set("fan", config.FAN_DUTY)
            return True, "running"

    def stop(self):
        with self.lock:
            self._all_off()
            if self.state == "RUNNING":
                self.state = "IDLE"
            record(self, True)
            return True, "stopped"

    def clear_fault(self):
        with self.lock:
            if self.state == "FAULT":
                self.state, self.fault = "IDLE", ""
            return True, "cleared"

    def set_target(self, v):
        with self.lock:
            v = max(config.SETPOINT_MIN, min(config.SETPOINT_MAX, float(v)))
            self.target = v
            return True, v

    def shutdown(self):
        self.stop_evt.set()
        self.stop()

    # ---- safety ----
    def _trip(self, reason):
        self._all_off()
        self.state, self.fault = "FAULT", reason
        record(self, True)
        print("FAULT:", reason, flush=True)

    # ---- control step ----
    def tick(self, dt):
        self.seq += 1
        try:
            flow = self.hw.take_pulses(dt) / dt / config.FLOW_FACTOR
            hot, cold = self.hw.read_temps()
            if (
                isinstance(hot, (int, float))
                and math.isfinite(hot)
                and config.MAX_HOT <= hot <= 100
                and (hot != 85 or self.sample_at is not None)
                and self.state != "FAULT"
            ):
                self.latest = dict(
                    hot=hot, time=datetime.now().isoformat(timespec="seconds")
                )
                self._trip(f"over-temperature ({hot:.1f} C)")
            water, sound = self.hw.water(), self.hw.sound()
            for t in (hot, cold) if cold is not None or config.COLD_ID else (hot,):
                if not math.isfinite(t) or not 0 <= t <= 100 or t == 85:
                    raise ValueError("invalid temperature")
            if not all(math.isfinite(v) and v >= 0 for v in (flow, water, sound)):
                raise ValueError("invalid input")
            self.sensor_fail = 0
        except Exception as e:
            self.flow_ok = False
            self._set("heater", 0)
            self._set("peltier", 0)
            self.latest = {}
            self.sensor_fail += 1
            record(self)
            print("sensor error:", e, flush=True)
            if (
                self.state == "RUNNING"
                and self.sensor_fail >= config.SENSOR_FAIL_STRIKES
            ):
                self._trip("sensor read failed")
            return

        self.sample_at = time.monotonic()
        self.latest = dict(
            time=datetime.now().isoformat(timespec="seconds"),
            hot=round(hot, 2),
            cold=None if cold is None else round(cold, 2),
            flow=round(flow, 2),
            water=water,
            sound=sound,
        )
        if self.state == "RUNNING":
            if water < config.WATER_MIN:
                self._trip(f"water level low ({water})")
            else:
                if flow >= config.MIN_FLOW_LMIN:
                    self.flow_ok, self.noflow = True, 0
                else:
                    self.flow_ok = False
                    if time.time() - self.started_at > config.FLOW_GRACE_S:
                        self.noflow += 1
                        if self.noflow >= config.NOFLOW_STRIKES:
                            self._trip("no flow detected")
                if self.state == "RUNNING":
                    # heater and Peltier only run while water is confirmed moving
                    if self.flow_ok:
                        self._set("peltier", config.PELTIER_DUTY)
                        self._set(
                            "heater", config.HEATER_DUTY if hot < self.target else 0.0
                        )
                    else:
                        self._set("peltier", 0.0)
                        self._set("heater", 0.0)

        if self.state == "RUNNING":
            record(self)

    def loop(self):
        last = time.time()
        while not self.stop_evt.is_set():
            if self.stop_evt.wait(config.LOOP_S):
                break
            now = time.time()
            dt, last = max(now - last, 0.1), now
            with self.lock:
                try:
                    self.tick(dt)
                    heartbeat()
                except Exception as e:
                    self._trip(f"controller error: {e}")
        self._all_off()

    def snapshot(self):
        with self.lock:
            age = (
                None
                if self.sample_at is None
                else round(time.monotonic() - self.sample_at, 3)
            )
            fresh = (
                age is not None and age <= 2 * config.LOOP_S and not self.sensor_fail
            )
            sensors = dict.fromkeys(("hot", "cold", "water", "sound", "flow"))
            return dict(
                {**sensors, "time": None, **self.latest},
                api_version=2,
                source="sim" if config.SIMULATE else "live",
                seq=self.seq,
                sample_age_s=age,
                fresh=fresh,
                run_id=self.run_id,
                calibrated=dict.fromkeys(sensors, False),
                collected_ml=self.collected_ml,
                state=self.state,
                fault=self.fault,
                target=self.target,
                flow_ok=self.flow_ok,
                duty=dict(self.duty),
                limits=[config.SETPOINT_MIN, config.SETPOINT_MAX],
                max_hot=config.MAX_HOT,
            )


def heartbeat():
    import socket

    address = os.getenv("NOTIFY_SOCKET")
    if address:
        with socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM) as sock:
            sock.sendto(
                b"WATCHDOG=1",
                address.replace("@", "\0", 1) if address.startswith("@") else address,
            )
