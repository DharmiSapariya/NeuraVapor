import tempfile, unittest
from unittest.mock import patch
from controller import config
from controller.control import Controller
from controller.hardware import SimHW


class Trips(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        p = patch.object(config, "LOG_FILE", tmp.name + "/test.csv")
        p.start()
        self.addCleanup(p.stop)
        self.hw = SimHW()
        self.c = Controller(self.hw)
        self.addCleanup(self.c.shutdown)
        self.c.start()
        self.c.tick(2)

    def fault(self):
        self.assertEqual(self.c.state, "FAULT")
        self.assertFalse(any(self.hw.duty.values()))
        self.assertFalse(self.c.start()[0])
        self.c.stop()
        self.assertEqual(self.c.state, "FAULT")

    def test_heat(self):
        self.hw.read_temps = lambda: (65, 22)
        self.c.tick(2)
        self.fault()

    def test_low(self):
        self.hw.water = lambda: 0
        self.c.tick(2)
        self.fault()

    def test_flow(self):
        self.hw.flow_ok = False
        with patch("time.time", return_value=self.c.started_at + 100):
            for _ in range(3):
                self.c.tick(2)
        self.fault()

    def test_failure(self):
        self.hw.read_temps = lambda: 1 / 0
        for _ in range(3):
            self.c.tick(2)
        self.fault()

    def test_invalid(self):
        for t in [float("nan"), 85, 101]:
            self.hw.read_temps = lambda: (t, 22)
            self.c.tick(2)
        self.fault()

    def test_first_error(self):
        self.hw.read_temps = lambda: 1 / 0
        self.c.tick(2)
        self.assertEqual(self.hw.duty["heater"], 0)
        self.assertEqual(self.c.state, "RUNNING")

    def test_idle_heat(self):
        self.c.stop()
        self.hw.read_temps = lambda: (66, 20)
        self.c.tick(2)
        self.fault()

    def test_setpoint(self):
        from controller import app

        app.ctl = self.c
        for v in ["51", True, None, float("nan"), float("inf")]:
            self.assertEqual(
                app.app.test_client()
                .post(
                    "/api/setpoint",
                    headers={"X-Token": config.API_TOKEN},
                    json={"value": v},
                )
                .status_code,
                400,
            )

    def test_watchdog(self):
        from controller.control import heartbeat

        with patch.dict("os.environ", NOTIFY_SOCKET="/tmp/socket"), patch(
            "socket.socket"
        ) as s:
            heartbeat()
            s.return_value.__enter__.return_value.sendto.assert_called_once_with(
                b"WATCHDOG=1", "/tmp/socket"
            )

    def test_scripts_locked(self):
        from pathlib import Path

        for p in Path("scripts").glob("*.py"):
            self.assertTrue(p.read_text().startswith("raise SystemExit"))
