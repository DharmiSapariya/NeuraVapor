import unittest, tempfile, json
from unittest.mock import patch
from pathlib import Path
from controller import app as a, config


class Contract(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        p = patch.object(config, "LOG_FILE", tmp.name + "/md_log.csv")
        p.start()
        self.addCleanup(p.stop)
        a.ctl = a.Controller(a.SimHW())
        self.addCleanup(a.ctl.shutdown)
        self.c = a.app.test_client()
        self.h = {"X-Token": config.API_TOKEN}

    def test_auth(self):
        for path in ["meta", "status", "runs", "runs/md_log.csv"]:
            self.assertEqual(self.c.get("/api/" + path).status_code, 401)
        for path in [
            "start",
            "clear",
            "stop",
            "setpoint",
            "collected",
            "collected/reset",
        ]:
            self.assertEqual(self.c.post("/api/" + path).status_code, 401)

    def test_contract(self):
        def get():
            return self.c.get("/api/status", headers=self.h).json

        self.assertIsNone(get()["hot"])
        a.ctl.tick(2)
        s = get()
        self.assertEqual(s["api_version"], 2)
        self.assertTrue(s["fresh"])
        self.assertEqual(s["source"], "sim")
        self.assertEqual(
            set(s), set(json.loads(Path("schemas/api.json").read_text())["required"])
        )
        a.ctl.sample_at -= 10
        self.assertFalse(get()["fresh"])
        self.assertEqual(
            self.c.get("/api/meta", headers=self.h).json["pins"]["pump"],
            config.PIN_PUMP,
        )

    def test_runs(self):
        def post(path, **data):
            return self.c.post("/api/" + path, json=data, headers=self.h)

        post("start")
        a.ctl.tick(2)
        for ml in [-1, 1001, True, float("nan")]:
            self.assertEqual(post("collected", ml=ml).status_code, 400)
        self.assertEqual(post("collected", ml=12).json["collected_ml"], 12)
        self.assertIsNone(post("collected/reset").json["collected_ml"])
        post("stop")
        rid = self.c.get("/api/runs", headers=self.h).json[0]
        with self.c.get("/api/runs/" + rid + ".csv", headers=self.h) as r:
            self.assertIn(b"pump_duty,fan_duty,noise,collected_ml", r.data)
            self.assertIn(b"IDLE", r.data)
        self.assertEqual(
            self.c.get("/api/runs/other.csv", headers=self.h).status_code, 404
        )

    def test_parts(self):
        self.assertEqual(
            set(json.loads(Path("data/parts.json").read_text())),
            {f"R{i:02}" for i in range(1, 21)},
        )
