# Dewline baseline audit
The controller archive lacks the three separate views, projection module, vendor library and asset directory. The second archive contains only README.md, assets/banner.svg and assets/working-principle.svg. Neither supplies the newer implementation. Confirmation pending.

## README claims tested with Flask and SimHW
The status response lacks api_version, freshness, calibration, bench and validation fields. HTTP 200 for clear only establishes that the command responded. No physical tests were performed.

| Claimed route | HTTP result | Response or content type |
|---|---|---|
| GET / | 200 | text/html; charset=utf-8 |
| GET /dashboard | 404 | text/html; charset=utf-8 |
| GET /twin | 404 | text/html; charset=utf-8 |
| GET /facility | 404 | text/html; charset=utf-8 |
| GET /api/projection?mw=1&capture=0.5 | 404 | text/html; charset=utf-8 |
| POST /api/prime | 404 | text/html; charset=utf-8 |
| POST /api/start | 200 | {'msg': 'running', 'ok': True} |
| GET /api/status | 200 | {'cold': 22.0, 'duty': {'fan': 1.0, 'heater': 0.6, 'peltier': 0.3, 'pump': 0.8}, 'fault': '', 'flow': 2.0, 'flow_ok': True, 'hot': 25.0, 'limits': [30.0, 60.0], 'max_hot': 65.0, 'sound': 115, 'state': 'RUNNING', 'target': 55.0, 'time': '2026-12-22T15:39:40', 'water': 800} |
| POST /api/setpoint | 200 | {'msg': 50.0, 'ok': True} |
| POST /api/mode | 404 | text/html; charset=utf-8 |
| POST /api/manual | 404 | text/html; charset=utf-8 |
| POST /api/collected | 404 | text/html; charset=utf-8 |
| POST /api/collected/reset | 404 | text/html; charset=utf-8 |
| POST /api/stop | 200 | {'msg': 'stopped', 'ok': True} |
| POST /api/clear | 200 | {'msg': 'cleared', 'ok': True} |

## CSV header
```
$ head -1 logs/md_log.csv
time,state,hot_C,cold_C,flow_Lmin,sound,water,target,heater_duty,peltier_duty
```
## Original controller inventory
```
$ git ls-tree -r --name-only HEAD
.env.example
.gitignore
README.md
config.py
deploy/install.sh
deploy/mdchamber.service
docs/REMOTE.md
docs/SETUP.md
docs/TESTING.md
docs/WIRING.md
docs/diagrams/architecture.png
docs/diagrams/safety.png
docs/diagrams/states.png
docs/diagrams/tghd.txt
logs/.gitkeep
md_chamber_control.py
scripts/all_off.py
scripts/driver1_test.py
scripts/driver2_test.py
scripts/flow_test.py
scripts/heater_test.py
scripts/probes.py
scripts/pwm_test.py
scripts/st.py
```
## Reproduce from repository root with Flask 3.1.2
```sh
MD_SIMULATE=1 python3 - <<'PY'
import md_chamber_control as m,random
assert m.config.SIMULATE
random.seed(12)
m.ctl=m.Controller(m.SimHW())
c=m.app.test_client()
for p in ['/','/dashboard','/twin','/facility','/api/projection?mw=1&capture=0.5','prime','start','/api/status','setpoint','mode','manual','collected','collected/reset','stop','clear']:
    get=p.startswith('/')
    if p=='/api/status': m.ctl.tick(2)
    body={'setpoint':{'value':50},'mode':{'name':'pump','mode':'auto'},'manual':{'name':'fan','value':0.6},'collected':{'ml':12}}.get(p,{})
    path=p if get else '/api/'+p
    method='GET' if get else 'POST'
    r=c.open(path,method=method,json=None if get else body,headers={'X-Token':m.config.API_TOKEN})
    print('|',method,path,'|',r.status_code,'|',r.get_json(silent=True) or r.content_type,'|')
m.ctl.shutdown()
PY
```
