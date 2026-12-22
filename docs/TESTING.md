# Verification
Run make setup test and make build from the repository root. Run npm test in web with Node 24 or newer. See python-checks.txt and web-checks.txt.

With a fresh simulator on port 8000 and Chrome installed, run node tests/ui.js in web. This creates simulation runs and changes the target. It checks the dashboard at three sizes, themes, controls, PNG export, part selection, replay, missing cold probe, failed reads, blocked flow and failed status requests. The last check intercepts requests in Chrome. The browser reported UI checks complete [] with no page errors or external requests observed.

The recording is a sequence of Chrome captures at 8 frames per second. The run in the recording is simulated. The browser test used a local server launched directly, not the Finder launcher. The production build emitted a size warning for the lazy rig bundle. See url-scan.txt for string matches in built JavaScript. These include namespace URIs and library documentation links.

## Hall and 3D cutaway

With the simulator running, use node tests/hall.js in web. The test changes cut depth, checks the idle WebGL draw-call budget, opens keyboard help, exercises the Hall sliders and pump state, checks for command requests and external requests, inspects the mobile layout, and selects R01 through R20. The cutaway used 12 draw calls on the tested idle frame. This check does not measure frame rates on a phone.

Python behaviour tests include the controller catalogue cases with simulated sensors, a mocked shutdown signal handler and a fake clock for flow grace. See tests/test_catalogue.py for exact coverage. Thermal and scene tests exercise units, missing inputs, the 18-rack balance, deterministic sites and 10,000 tracer samples.
