# Step 2 · Browser simulator

This is the static simulator checkpoint before deployment. The public transport has no controller connection. The default build still uses Flask. No physical hardware, public hosting or real phone was used.

## Evidence

- The [initial missing-module failure](first-failure.txt) preceded the port from Appendix O. The [original six cases passed](original-pass.txt). Changing heater duty from 0.6 to 0.5 [failed five cases](mutation.txt). [Restoring the constant](restored.txt) returned six passes. Local paths were redacted.
- [Final web results](web.txt) include 36 passing tests. Nine parity cases cover 279 snapshots and 225 logged rows. The [fixture](../../../web/tests/fixtures/parity.json) is 107,554 bytes. The test checks commands, status and CSV through the browser transport. Only the model clock, probe and tick are driven directly for deterministic tests. The numeric tolerance remains 0.011.
- [Python results](python.txt) include 30 passing tests. [Schema checks](schema.txt) cover both transports before the first tick and across all six scenarios. The unmodified Python controller is the reference. Its first reading of 85 °C is invalid. The browser port follows that rule. Seeded browser sound is compared by presence and range. The fixture uses an artificial time origin shared with the browser test.
- [Chrome results](chrome.txt) cover mobile Stop visibility, a blocked trip, reloading, sample selection, comparison and CSV download. The site made no external or API requests during at least 60 seconds of observation. [Mobile](bench.png) · [Runs](runs.png) · [Desktop](desktop.png)
- [Clean install](install.txt) and [static build](site-build.txt) used a local clone of the implementation commit and cached npm packages. The [server build](server-build.txt) also passed. Both produce the existing Vite chunk-size warning. The Flask test client returned HTTP 200 for the page, 401 for unauthenticated status and source sim with the configured simulation token.

## Operating the two builds

From web, npm run build:site selects the browser using .env.site. Use Vite preview on port 4187 to serve the compiled site. The build checks for server references. npm run build restores the authenticated server bundle. Both commands write web/dist, so use separate checkouts when running both at once. No compiled bundle is committed.

The model runs once outside React. Each tick advances the simulated clock two seconds. Speed changes the scheduling interval. Age follows Appendix P in model seconds, multiplying wall time by speed. Appendix D describes division, which would understate age at accelerated speeds. Hidden tabs pause without catch-up. A reload starts an idle controller. The five most recent personal runs are mirrored locally when storage is available. The two generated demonstrations remain separate and always available.

The CI workflow regenerates the parity fixture and both sample recordings and checks for differences. Browser UI tests require Chrome and the local preview. The physical phone and live hosting checks belong to Step 3.
