"""Validate real status objects from both simulator transports against one schema."""

import json
import os
from pathlib import Path
import subprocess
import sys

import jsonschema

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
os.environ["MD_SIMULATE"] = "1"
from controller import app

validator = jsonschema.Draft202012Validator(
    json.loads((root / "schemas/api.json").read_text())
)
app.ctl = app.Controller(app.SimHW())
client = app.app.test_client()
modes = ["normal", "missing", "failure", "low", "blocked", "overheat"]
browser = json.loads(
    subprocess.check_output(
        [
            "node",
            "--input-type=module",
            "-e",
            """
import {BrowserController} from './web/src/data/browser/controller.ts'
import {commands} from './web/src/data/browser/transport.ts'
const c=new BrowserController()
const {call}=commands(c,()=>0)
const rows=[await call("status")]
for(const scenario of JSON.parse(process.argv[1])){
 await call("simulation",{scenario})
 c.tick()
 rows.push(await call("status"))
}
console.log(JSON.stringify(rows))
""",
            json.dumps(modes),
        ],
        cwd=root,
    )
)
for idx, mode in enumerate([None] + modes):
    if mode:
        app.ctl.hw.scenario = mode
        app.ctl.tick(2)
    data = client.get(
        "/api/status", headers={"X-Token": app.config.API_TOKEN}
    ).get_json()
    validator.validate(data)
    validator.validate(browser[idx])
    assert data.keys() == browser[idx].keys()
print(
    "Status schema passed for Flask and browser before first tick and in all six scenarios"
)
