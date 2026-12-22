import unittest, tempfile, json, signal
from pathlib import Path
from unittest.mock import patch
from controller import app, config, control
from controller.hardware import SimHW


class Catalogue(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        mock = patch.object(config, "LOG_FILE", tmp.name + "/md_log.csv")
        mock.start()
        self.addCleanup(mock.stop)
        self.hw = SimHW()
        app.ctl = self.c = control.Controller(self.hw)
        self.addCleanup(self.c.shutdown)
        self.client = app.app.test_client()
        self.headers = {"X-Token": config.API_TOKEN}

    def post(self, name, **kwargs):
        return self.client.post("/api/" + name, headers=self.headers, json=kwargs)

    def run_samples(self, count=1):
        for _ in range(count):
            self.c.tick(2)

    def off(self):
        self.assertFalse(any(self.hw.duty.values()))

    def test_C01(self):
        self.c.start()
        self.assertEqual(
            [self.hw.duty[k] > 0 for k in ("pump", "fan", "heater", "peltier")],
            [True, True, False, False],
        )

    def test_C02_C03(self):
        self.c.start()
        self.run_samples()
        self.assertEqual(self.hw.duty["heater"], config.HEATER_DUTY)
        self.hw.read_temps = lambda: (60, 23)
        self.run_samples()
        self.assertEqual(self.hw.duty["heater"], 0)

    def test_C04_C05_C16_C18(self):
        self.c.start()
        for t in (65, 70):
            self.hw.read_temps = lambda: (t, 20)
            self.run_samples()
            self.off()
            self.assertEqual(self.post("start").status_code, 409)
            self.post("stop")
            self.assertEqual(self.c.state, "FAULT")
            self.off()
            self.c.clear_fault()

    def test_C06_C07(self):
        self.c.start()
        for level, state in [(200, "RUNNING"), (199, "FAULT")]:
            self.hw.water = lambda: level
            self.run_samples()
            self.assertEqual(self.c.state, state)

    def test_C08_C09_C10_C11(self):
        self.c.start()
        self.hw.flow_ok = False
        with patch("time.time", return_value=self.c.started_at + 1):
            self.run_samples(3)
            self.assertEqual(self.c.noflow, 0)
        with patch("time.time", return_value=self.c.started_at + 100):
            self.run_samples(2)
            self.assertEqual(self.c.noflow, 2)
            self.assertEqual(self.c.state, "RUNNING")
            self.hw.flow_ok = True
            self.run_samples()
            self.assertEqual(self.c.noflow, 0)
            self.hw.flow_ok = False
            self.run_samples(3)
            self.off()
            self.assertEqual(self.c.state, "FAULT")

    def test_C12_C13_C14_C15(self):
        self.c.start()
        for n, t in enumerate([85, float("nan"), -1], 1):
            self.hw.read_temps = lambda: (t, 20)
            self.run_samples()
            self.assertEqual(self.c.sensor_fail, n)
            self.assertEqual(self.c.state, "FAULT" if n == 3 else "RUNNING")
            self.assertFalse(self.hw.duty["heater"] or self.hw.duty["peltier"])

    def test_C17_C19(self):
        self.post("start")
        self.post("clear")
        self.assertEqual(self.c.state, "RUNNING")
        self.post("stop")
        self.off()
        self.assertEqual(self.c.state, "IDLE")

    def test_C20_C21_C22(self):
        self.post("setpoint", value=90)
        self.assertEqual(self.c.target, 60)
        for v in ("abc", float("nan")):
            self.assertEqual(self.post("setpoint", value=v).status_code, 400)

    def test_C23_C24(self):
        for rule in app.app.url_map.iter_rules():
            if rule.rule.startswith("/api/"):
                route = rule.rule.replace("<rid>", "md_log")
                call = self.client.get if "GET" in rule.methods else self.client.post
                with patch.object(config, "API_TOKEN", ""):
                    self.assertEqual(call(route).status_code, 503)
                self.assertEqual(
                    call(
                        route, headers={"X-Token": config.API_TOKEN + "x"}
                    ).status_code,
                    401,
                )

    def test_C25(self):
        self.c.start()

        def fail(dt):
            self.c.stop_evt.set()
            raise RuntimeError("forced")

        with patch.object(config, "LOOP_S", 0.001), patch.object(self.c, "tick", fail):
            self.c.loop()
        self.assertEqual(self.c.state, "FAULT")
        self.off()

    def test_C26(self):
        handlers = {}

        def simulate_exit(**kw):
            app.ctl.start()
            app.ctl.tick(2)
            handlers[signal.SIGTERM]()

        with patch.object(
            app.signal, "signal", side_effect=lambda sig, fn: handlers.update({sig: fn})
        ), patch.object(app.threading, "Thread"), patch.object(
            app.app, "run", side_effect=simulate_exit
        ):
            with self.assertRaises(SystemExit):
                app.main()
        self.assertFalse(any(app.ctl.hw.duty.values()))

    def test_A02_A03_A04_A10(self):
        self.run_samples(3)
        self.assertEqual(self.c.seq, 3)
        self.c.sample_at -= 10
        with patch.object(config, "API_TOKEN", "secret-for-contract-only"):
            r = self.client.get(
                "/api/status?source=live", headers={"X-Token": config.API_TOKEN}
            )
            self.assertFalse(r.json["fresh"])
            self.assertEqual(r.json["source"], "sim")
            self.assertNotIn(config.API_TOKEN, r.text)

    def test_A05_A06(self):
        self.assertEqual(
            self.client.get(
                "/api/runs/..%2Fconfig.csv", headers=self.headers
            ).status_code,
            404,
        )
        self.post("start")
        for v in [-1, 1001, "abc", float("nan")]:
            self.assertEqual(self.post("collected", ml=v).status_code, 400)

    def test_A08_A09(self):
        d = self.client.get("/api/meta", headers=self.headers).json
        for key, num in d["pins"].items():
            self.assertEqual(num, getattr(config, "PIN_" + key.upper()))
        self.assertEqual(
            d["transitions"], json.loads(Path("data/transitions.json").read_text())
        )
