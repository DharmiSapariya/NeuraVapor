# Verification

From the repository root run `make setup test` for the simulated controller. In web, run `npm ci`, `npm test` and `npm run build:site`. Use Node.js 24 and Python 3.12.

Serve the static build with `npm exec vite -- preview --host 127.0.0.1 --port 4193 --strictPort`. In another terminal in web, run these checks with Chrome installed.

```sh
SITE_URL=http://127.0.0.1:4193/ node tests/site.js
node tests/states.js
node tests/redesign.js
node tests/closing.js
node tests/film.js
```

These scripts exercise simulated flow, fault latching and recovery, replay, CSV, route navigation, responsive layouts, keyboard input, media and drawing fallbacks. They may refresh screenshots. No physical measurements are produced.
