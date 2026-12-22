import csv
from datetime import datetime
from pathlib import Path
from . import config


def folder():
    return Path(config.LOG_FILE).parent


def begin(c):
    folder().mkdir(parents=True, exist_ok=True)
    c.run_id = datetime.now().strftime("sim-%Y%m%d-%H%M%S-%f")
    c.logf = (folder() / (c.run_id + ".csv")).open("x", newline="")
    c.log = csv.writer(c.logf)
    c.log.writerow(
        "time,state,hot_C,cold_C,flow_Lmin,sound,water,target,heater_duty,peltier_duty,pump_duty,fan_duty,noise,collected_ml,seq,fault,flow_ok".split(
            ","
        )
    )
    c.logf.flush()
    c.collected_ml = None


def record(c, final=False):
    if not c.logf:
        return
    d = c.latest
    c.log.writerow(
        [
            datetime.now().isoformat(timespec="milliseconds"),
            c.state,
            d.get("hot"),
            d.get("cold"),
            d.get("flow"),
            d.get("sound"),
            d.get("water"),
            c.target,
            *[c.duty[k] for k in ("heater", "peltier", "pump", "fan")],
            d.get("sound"),
            c.collected_ml,
            c.seq,
            c.fault,
            int(c.flow_ok),
        ]
    )
    c.logf.flush()
    if final:
        c.logf.close()
        c.logf = None
        c.run_id = None
