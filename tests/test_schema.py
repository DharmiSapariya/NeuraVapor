import json, unittest
from pathlib import Path
import jsonschema
from controller.app import Controller, SimHW


class Schemas(unittest.TestCase):
    def test_files(self):
        for f in Path("data").glob("*.json"):
            jsonschema.validate(
                json.loads(f.read_text()),
                json.loads((Path("schemas") / f.name).read_text()),
            )

    def test_status(self):
        schema = json.loads(Path("schemas/api.json").read_text())
        c = Controller(SimHW())
        for mode in ["normal", "missing", "failure", "overheat"]:
            jsonschema.validate(c.snapshot(), schema)
            c.hw.scenario = mode
            c.tick(2)
        jsonschema.validate(c.snapshot(), schema)
