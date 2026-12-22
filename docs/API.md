# API v2
Send X-Token with every API request. Invalid tokens return 401. See schemas/api.json for the status contract.

GET /api/status returns a snapshot. GET /api/meta returns configured pins, duty settings, thresholds and transitions. GET /api/runs returns IDs. GET /api/runs/<id>.csv downloads a run.

POST /api/start, /api/stop and /api/clear accept empty objects. POST /api/setpoint takes a numeric value field and clamps to 30–60. POST /api/collected adds an ml field between 0 and 1000 in an active run. POST /api/collected/reset clears the entry to null. Invalid input returns 400 and rejected commands return 409.

POST /api/simulation accepts a scenario field of normal, missing, failure, blocked, low or overheat. Restore normal and wait for a valid sample before clearing a fault.

The optional data/power.json inputs are full-duty readings. For each heater, pump, fan or peltier entry use null or an object with numeric volts and amps plus date and meter strings. Run make build after changing these inputs. Power is estimated as volts × amps × commanded duty. Run energy uses the previous duty across each logged interval and divides by entered litres. Intervals longer than five seconds, absent power inputs or missing volume suppress energy per litre. The simulated volume field does not establish measured yield.
