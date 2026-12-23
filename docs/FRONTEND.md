# NeuraVapor frontend master prompt

This file is the whole brief for rebuilding the NeuraVapor frontend and publishing it on Vercel or AWS Amplify. The controller, the simulator logic, the data files, the schemas and the tests already exist and stay. Put this file in the repository as `docs/FRONTEND.md` and give the coding agent one step at a time from section 16.

Sections: 1 what exists, 2 the deployment blocker, 3 references, 4 concept, 5 design tokens, 6 stack and structure, 7 component shopping list, 8 the landing story, 9 the persistent 3D stage, 10 the app views, 11 motion, 12 copy, 13 access and performance, 14 deployment, 15 tests, 16 build prompts, 17 definition of done. Appendices A to AK hold the detail: final story text, tested browser controller (Appendix O, which replaces the outline in D), storyboards, component specifications, acceptance scenarios, detailed step prompts and reference tables. Appendix AA lists what was and was not checked.

---

## 1. What exists today

Checked against `NeuraVapor-main__2_.zip`. The web build succeeds and the 17 web tests pass. The Python tests were not run while writing this.

### 1.1 Keep these

| Area | Files | Why they stay |
|---|---|---|
| Controller and API | `controller/*.py` | Interlocks, run logging, API version 2 |
| Physics and data logic | `web/src/model.ts`, `web/src/heat.ts` | Antoine, emission, freshness, energy, CSV parsing, hall balance |
| Geometry | `web/src/assembly.ts` | One definition of the bench parts, shared by rig and hall |
| Data | `data/*.json`, `schemas/*.json` | Part register, nets, dimensions, power |
| Tests | `tests/`, `web/tests/` | They protect behaviour through the redesign |

The dependencies are Three.js 0.182.0, React 19.2.4, TypeScript 5.9.3 and Vite 7.3.1, with `@designcodeio/threeui` 1.2.0 used for the loading rain. There is no React Three Fiber. Keep plain Three.js: the scene code already works and a renderer swap buys nothing.

### 1.2 What is weak in the current frontend

These come from the committed screenshots in `docs/screens/` and the source.

1. **Nothing introduces the project.** The first screen is a control dashboard. A visitor does not learn what membrane distillation is, why a server rack appears, or what to press.
2. **The best work is hidden.** The three dimensional cutaway sits behind a button, and the default membrane view reads as a flat diagram.
3. **Everything has the same weight.** Controls, duty bars, interlocks, charts, power and collection are all white boxes with similar borders. The eye has no first stop.
4. **Empty instruments take prime space.** The electrical panel shows rows of dashes because no currents are measured. The honesty is right, the placement is wrong.
5. **Charts are too small to read.** The temperature strip is nearly flat at its size, and the pressure plot labels are tiny.
6. **The phone layout is one very long column** with the same boxes stacked.
7. **A token is needed to see anything live.** That is correct for a Pi and impossible for a public website.
8. **The link label is hard coded to "Simulated"** when data is good, in `main.tsx`, whatever `sample.source` says. The footer also says simulation only. A live rig would be mislabelled. Fix this first.
9. **The interface spells the name two ways**, NeuraVapor in the repository and NeuraVapour on screen. Choose one. This document uses NeuraVapor, matching the repository.
10. **`main.tsx` is 621 lines** holding routing, polling, commands and layout together, which makes a redesign risky.
11. **One JavaScript chunk is 543 kB** before compression, mostly Three.js, and the build warns about it.

## 2. The deployment blocker

Vercel and Amplify serve static files. They do not run the Flask controller, which needs a long running process, a background control loop and a log folder. If you upload `web/dist` today, the site asks for a token and then shows "No signal" for ever.

Do not put the controller on a public host, and do not point a public site at the Pi. The token travels in a header, a public page invites strangers to press Start, and a page served over HTTPS cannot call a plain HTTP device on your network anyway.

**The answer is a simulator that runs in the browser.** The site ships with a TypeScript port of `SimHW` and `Controller`. The Flask build keeps talking to Python. One interface, two transports.

### 2.1 The seam

Every request in the current app already goes through one function, `api(path, body)` in `main.tsx`. Move it behind an interface.

```ts
export interface Transport {
  kind: "browser" | "server";
  call(path: string, body?: unknown): Promise<any>;
}
```

`server.ts` holds the current fetch code unchanged. `browser.ts` answers the same paths from memory: `meta`, `status`, `start`, `stop`, `clear`, `setpoint`, `simulation`, `collected`, `collected/reset`, `runs` and `runs/<id>.csv`. Select with `VITE_TRANSPORT=browser|server`, default `server`. The browser transport needs no token.

### 2.2 Port these rules exactly

| Constant | Value |
|---|---|
| Tick interval | 2 s |
| Default target, allowed range | 55 °C, 30 to 60 |
| Over temperature trip | 65 °C |
| Water trip | below 200 raw |
| Flow factor, minimum flow | 7.5, 0.2 L/min |
| No-flow grace, strikes | 10 s, 3 |
| Sensor failure strikes | 3 |
| Duties: pump, Peltier, fan, heater | 0.8, 0.3, 1.0, 0.6 |

Plant model per tick: `t += heaterDuty * 1.5 - 0.03 * (t - 25)`, starting at 25 °C, cold fixed at 22 °C. Flow is `2.5 * pumpDuty` L/min, zero when blocked, quantised to whole pulses as Python does. Water is 800, or 50 in the low scenario. Sound is 100 plus a random integer up to 20, from a seeded generator. Scenarios: `normal`, `missing`, `failure`, `low`, `overheat` (hot reads 68), `blocked`.

Pump and fan come on at Start. Heater and Peltier run only while flow is confirmed, and the heater only while hot is below target. Stop and every trip zero all outputs. A fault latches until Clear. A failed read switches both thermal loads off at once. Port the order of checks from `tick()` line by line, including the handling of a first reading of 85.

At the default duty the simulated water approaches 55 °C with a time constant of about 66 s, so it takes some minutes to get close. Offer a speed control of 1×, 4× and 10× that shortens the wall clock interval only. The model step is unchanged. Show the chosen speed beside the "Simulated" label.

### 2.3 Parity test

This is the gate for the whole deployment. Write a Python script that drives the real `Controller` with `SimHW`, a fake clock and a fixed list of commands, and dumps every snapshot to `web/tests/fixtures/parity.json`. A TypeScript test replays the same commands through the browser transport and compares state, fault, hot, cold, flow, flow_ok and duty at every step. Cover all six scenarios. CI regenerates the fixture and fails if it changed without the TypeScript changing.

### 2.4 Runs without a server

Keep runs in memory and mirror the last five to `localStorage` inside try and catch. Produce CSV text with the same header and order as `logger.py`, so `parse()` in `model.ts` and the Runs view work without change. Ship two recorded sample runs, one clean and one that trips on blocked flow, so Runs is never empty for a first visitor. Mark them "Sample, simulated".

## 3. The references and what to take from them

Two sites were given. Both were read with DesignMD.

| Reference | What was measured | Take | Leave |
|---|---|---|---|
| `d3m0q7z5oju837.cloudfront.net`, an illustrated luxury gift guide | Warm paper `#FBF8F3`, grey accent `#54565A`, zero radius, no shadows, very large section spacing, single column | Calm pacing, chapters, flat surfaces separated by colour, generous space | Its brand, artwork, photography and name |
| `bruno.co/hello-paris`, a story about a rail link to Paris | Blush canvas `#FFF0EF`, black and red, DM Sans 500, display near 77 px, line height 1, zero radius, scale on hover | One idea per screen, big confident type, blocks of solid colour, a sense of travelling somewhere | Its colours, font, illustrations and copy |

The shared lesson is that both are **journeys**. You scroll and arrive somewhere. NeuraVapor already has a journey: heat leaves a rack, enters water, becomes vapour, crosses a membrane and lands as a drop. That is the site.

Measured values from those sites are not copied. Heat red and cold blue already mean something here, so a brand red used as decoration would break the drawing. The extraction could not measure fonts on the first site at all, so treat its typography notes as guesses.

## 4. Concept: follow one drop

The site has two halves with one visual world.

**The story** at `/` is a scroll through six chapters over a single persistent three dimensional stage. The camera travels from the cooling hall to the bench to a single pore. It is for the person with two minutes.

**The instrument** at `#bench`, `#rig`, `#runs` and `#hall` is the working application, redesigned around the same stage. It is for the person who wants to press buttons.

```
story            hall  ->  bench  ->  water  ->  pore  ->  drop  ->  honest numbers
                  |          |                     |         |             |
instrument      #hall      #bench               #bench     #runs        #about
```

Every chapter ends with a quiet link into the matching view. The header always offers "Open the bench".

**The signature element** is the drop. One droplet travels the whole story: born as heat, carried as water, broken into vapour, rebuilt on the cold plate. Its position is the reader's progress. It is the only decorative thing that moves, and it is not data, so the legend says so once.

## 5. Design tokens

The existing palette is sound. Keep the meanings, raise the contrast between surfaces and add whole-section colour fields.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--ground` | `#E5ECEC` | `#0C2026` | Page |
| `--pane` | `#F7FAFA` | `#142D34` | Working surfaces |
| `--ink` | `#10272E` | `#E3EEEE` | Text, edges |
| `--soft` | `#47616A` | `#9DB6BC` | Secondary |
| `--hot` | `#A8401A` | `#F08A5B` | Heat only |
| `--cold` | `#175F9E` | `#6DB4F0` | Cold only |
| `--water` | `#0A6F6A` | `#4CC9BF` | Liquid, running |
| `--fault` | `#9E0F38` | `#FF7A98` | Fault, Stop |
| `--caution` | `#7A5200` | `#E8B84B` | Stale, unmeasured |
| `--deep` | `#0C2026` | `#061418` | Story chapters set on dark |

Fonts stay: Bricolage Grotesque Variable and Atkinson Hyperlegible Next Variable, already bundled.

| Role | Size | Line | Weight |
|---|---|---|---|
| Story display | `clamp(44px, 8vw, 112px)` | 0.98 | 700 |
| Chapter title | `clamp(32px, 4.5vw, 60px)` | 1.05 | 650 |
| View title | 32 px | 38 | 650 |
| Panel title | 20 px | 26 | 600 |
| Body | 17 px | 27 | 400 |
| Small | 14 px | 20 | 500 |
| Reading | `clamp(44px, 5vw, 72px)` | 1 | 650, tabular |

Shape: radius 0 on every surface and button, taken from both references. No shadows. No borders around panels, separate them with `--pane` on `--ground` and 1 px gaps. Section spacing 132 px on desktop and 72 px on phones. Spacing steps 8, 16, 24, 40, 56, 88, 132.

Put all of this in `web/src/styles/tokens.css`. Scene code reads colours from these variables and contains no hex values.


## 6. Stack and structure

| Decision | Choice | Reason |
|---|---|---|
| Three dimensions | Three.js 0.182.0, direct | Already in use and tested |
| Motion | `motion` 12.x, pinned | Needed by Fancy Components and PullCord |
| Scroll | Native scroll with `position: sticky` and `IntersectionObserver` | No scroll hijacking, no extra library |
| Styling | Plain CSS with tokens | The app has no Tailwind, and adding it for a few borrowed components is not worth it |
| Routing | Story at `/`, app views stay on hashes | Existing links such as `#rig/R06` keep working and hosting needs no rewrite |

GSAP is not used. It has its own licence terms and `motion` already covers the need.

```
web/src/
├── main.tsx                 mounts App, under 40 lines
├── app/                     Shell.tsx, Header.tsx, router.ts, Footer.tsx
├── data/                    transport.ts, server.ts, browser/, useTelemetry.ts
├── stage/                   Stage.tsx, renderer.ts, camera.ts, shots.ts, drop.ts, tokens.ts
│   └── sets/                hall.ts, bench.ts, pore.ts  (built on assembly.ts)
├── story/                   Story.tsx, chapters/C1..C6.tsx, progress.ts
├── views/                   Bench.tsx, Rig.tsx, Runs.tsx, Hall.tsx, About.tsx
├── ui/                      Button, Reading, Tag, Panel, Sheet, Slider, Table, Legend
├── fancy/                   copied Fancy Components, adapted to plain CSS
├── styles/                  tokens.css, base.css, one file per view
└── model.ts, heat.ts, assembly.ts, quality.ts
```

Split `main.tsx` before changing how anything looks. That step changes no pixels.

## 7. Component shopping list

For every borrowed piece: check the licence, copy or install, adapt colours to tokens, add keyboard and reduced motion support, record it in `THIRD_PARTY.md`. If a component cannot meet those, do not use it.

### 7.1 Fancy Components

Source: `github.com/danielpetho/fancy`, MIT. These are copied into the project, not installed. They are written for Tailwind and `motion`, so replace the utility classes with CSS as you copy. Paths below are under `src/fancy/components/`.

| Component file | Where | Behaviour | Fallback |
|---|---|---|---|
| `text/vertical-cut-reveal.tsx` | Story hero and chapter titles | Words rise from behind a clean edge, once | Plain text |
| `text/text-highlighter.tsx` | The one key sentence in chapters 3 and 4 | A marker sweeps in when the line enters view | Static highlight |
| `blocks/stacking-cards.tsx` | Chapter 6, the three experiments | Cards stack as you scroll, one per experiment | A simple list |
| `text/underline-center.tsx` | Header navigation and text links | Underline grows on hover and focus | Static underline |
| `text/text-along-path.tsx` | Chapter 2, "warm water keeps looping" along the pipe path | Follows scroll, decorative duplicate of a visible caption | Hidden |
| `blocks/float.tsx` | The part labels in the rig teaser only | Drift of 3 px at most | Still |

Do not use the pixel trail, image trail, screensaver, gravity, gooey filter or letter swap pieces. They are playful effects with nothing to say here, and several hurt legibility. `text/basic-number-ticker.tsx` must never be used for sensor readings, because a number mid animation is a false reading. It may count the static rack total in chapter 1, once.

### 7.2 FeralUI

FeralUI is by Sarthak Navalekar at `feralui.dev`. Only the pieces published as npm packages are MIT. The other demos on the site are not licensed for reuse, so do not recreate their code.

| Package | Version | Decision |
|---|---|---|
| `pullcord` | 0.1.0, needs `motion` 12 | Use once. A cord in the story header switches light and dark. Keep the ordinary theme button as well |
| `feral-blob` | 0.2.0 | Leave out. A mascot works against the tone |
| `feral-blinds` | 0.3.1 | Optional for the screenshot gallery on About. Default to leaving it out |
| `feral-fur` | 0.1.1 | Leave out |

The cord is the one playful object on the site. It suits the subject, being a physical switch on a physical rig. It must not cover the header, the Stop button or any text on phones, and on screens under 600 px it is hidden in favour of the button.

### 7.3 ThreeUI

Keep `CondensationBackground` as it is used now, for the loading state, and use it once more behind the final line of chapter 5 at low opacity. Nothing else. Many other entries are full pages that load remote scripts or belong to the paid tier. Move `@designcodeio/threeui` from `devDependencies` to `dependencies`, since it ships in the bundle.

### 7.4 Three.js pieces from the library you already have

| Addon | Use |
|---|---|
| `lines/LineSegments2`, `LineMaterial` | Technical edges, already used |
| `renderers/CSS2DRenderer` | Labels attached to parts |
| `controls/OrbitControls` | Rig and hall only |
| `utils/BufferGeometryUtils` | Merge static geometry to cut draw calls |
| `environments/RoomEnvironment` | Soft reflections on water and metal in story shots |

### 7.5 Build yourself

The camera rail, the drop, the vapour particles, the water surface shader, charts and every control. These are the parts an evaluator will ask about.

## 8. The landing story

The page is a column of chapters. Behind them one canvas is `position: sticky` and fills the viewport. Each chapter is at least 100 svh tall, with its text in a solid `--pane` block on one side so contrast never depends on what the scene is doing.

```
desktop                                   phone
+-------------------------+-----------+   +---------------------+
|                         |  title    |   |   stage, 55 svh     |
|      sticky 3D stage    |  2 lines  |   |   (sticky top)      |
|                         |  one link |   +---------------------+
|                         |           |   |  title, text, link  |
+-------------------------+-----------+   +---------------------+
```

The text block alternates left and right by chapter on desktop, and the camera shot is framed to leave that side free.

### Chapter 0: the opening

- **Screen.** Full viewport. Display type: "Can waste heat make water?" One supporting line: "A lab bench that asks the question with a resistor, a membrane and honest numbers." Two buttons: "Follow one drop" scrolls, "Open the bench" goes to `#bench`.
- **Stage.** The bench seen from three quarters, still. The drop rests on the resistor, glowing softly in `--hot`.
- **Motion.** The title uses the cut reveal once. Nothing else moves until the reader scrolls.
- **Permanent line, small.** "Everything on this site is simulated. No water yield has been measured."

### Chapter 1: the heat has somewhere to be

- **Text.** 18 racks, 8 kW each, 144 kW of heat carried away by water. "On the bench, one small resistor stands in for all of it."
- **Stage.** The hall from `Hall.tsx` geometry. Camera cranes down and pushes toward one rack, then the rack outline becomes the resistor by a matched cut.
- **Data.** Rack count and load come from `heat.ts`, not from typed text.
- **Link.** "Try stopping the hall pump" to `#hall`.

### Chapter 2: warm water goes round

- **Text.** The pump loops water past the block and back. Heat only switches on while the water is confirmed moving. That single sentence is highlighted.
- **Stage.** Camera tracks the tube from pump to flow sensor to block to syringe. Water inside tubes is drawn with a moving dash. The turbine turns.
- **Interaction.** A small switch, "Block the tube". The dashes stop, and the heater glow goes out. It runs a local illustration and says "Illustration".
- **Link.** "See each part" to `#rig`.

### Chapter 3: a wall that only vapour can pass

- **Text.** The membrane repels liquid water. Its pores let vapour through.
- **Stage.** Camera dives into the filter. The membrane becomes a field of pores. The water surface domes into each pore mouth and stops. The drop breaks apart into vapour points that pass through.
- **Scale.** A caption reads "Pores enlarged many times. Not to scale."
- **Link.** "Look inside with the cut view" to `#bench`.

### Chapter 4: the colder side pulls

- **Text.** Vapour pressure rises steeply with temperature. At 35 °C against 22 °C the difference is 2.97 kPa. At 55 °C it is 13.07 kPa, about 4.4 times more.
- **Stage.** Vapour drifts across the gap. A large slider, "Warm side", from 25 to 60 °C, changes particle rate and tint.
- **Plot.** A full width pressure curve with two marked points, computed by `pressure()` from `model.ts`. The numbers in the text are also computed, so they cannot drift.
- **Tag.** "Modelled. Particle count is not water collected."

### Chapter 5: a drop again

- **Text.** On the cold plate vapour condenses. "We have not yet measured how much."
- **Stage.** Points settle, merge, and the drop re-forms, runs down and lands in the trough. Condensation rain appears faintly behind the closing line.
- **Below.** A three column block on solid `--deep`: what is simulated, what is modelled, what is still to be measured.

### Chapter 6: try to break it

- **Text.** Three experiments as stacking cards: stop the hall pump, block the bench loop, replay a run.
- **Stage.** Fades to the flat ground.
- **Each card** has one predict-first question, one button that opens the view with the scenario preselected through the hash, for example `#bench?scenario=blocked`.
- **Footer.** Team names, registration details only if the person wants them public, guide, licence, source link.

## 9. The persistent stage

### 9.1 One renderer

One `WebGLRenderer`, one canvas, created once and reused by the story and the app views. Pixel ratio capped at 1.75. Render only when something changed. Pause when the tab is hidden or the canvas is out of view. Handle context loss by showing the SVG section.

### 9.2 Shots

A shot is data.

```ts
type Shot = { id: string; set: "hall" | "bench" | "pore";
  position: [number, number, number]; target: [number, number, number];
  fov: number; frame: "left" | "right" | "full" };
```

Chapter progress from 0 to 1 interpolates between neighbouring shots with a smootherstep curve. Position and target follow a `CatmullRomCurve3`. The camera eases toward the scroll target with a time constant of 120 ms, so wheel steps feel continuous without delaying the reader. Keep all shots in `shots.ts` and add a development overlay, `?shots=1`, that prints the current camera so a shot can be tuned by orbiting and copying.

| Shot | Set | Framing |
|---|---|---|
| S0 rest | bench | Three quarter view, full |
| S1 hall high | hall | Two rows of racks from above |
| S2 one rack | hall | Close on a rack face |
| S3 loop start | bench | Low, at the pump |
| S4 loop block | bench | At the water block |
| S5 filter | bench | Close on the filter |
| S6 pores | pore | Head on to the membrane |
| S7 gap | pore | Side on across the gap |
| S8 plate | pore | On the condensing surface |
| S9 trough | bench | Looking down at collection |

Switching sets happens under a 300 ms fade to the ground colour, or a matched outline where one is possible.

### 9.3 Look

The instrument views keep the technical drawing look: flat tones, crisp edges, hatched cuts. The story adds one level of depth on top of the same geometry: a soft room environment on water and metal, and one gentle contact shadow under the bench. No bloom, no lens effects, no depth of field. A reader must be able to tell that the story bench and the rig bench are the same object.

### 9.4 Water

A small custom shader: two summed sine waves on the top face, a Fresnel edge, temperature tint between `--cold` at 20 °C and `--hot` at 60 °C using `waterMix()`. Flat when flow is zero.

### 9.5 Vapour and droplets

Up to 1,200 points on desktop, 500 on phones. Each approaches a pore, crosses it, wanders with gentle curl noise and settles. Randomness comes from `seed()` in `model.ts`, so a chapter looks the same on every visit and in screenshot tests. Tune by hand: denser near the middle, a few stragglers, uneven droplet sizes, no synchronised falls. Keep the existing rule that no particle crosses solid membrane, and keep its test.

### 9.6 The hero drop

One sphere deformed in the vertex shader: stretched along its velocity when moving, flattened when resting. It follows a spline through all sets. It is a narrator, not a measurement.


## 10. The app views

### 10.1 Shell

```
+--------------------------------------------------------------------------+
| NeuraVapor    Bench  Rig  Runs  Hall  About     Simulated 4x    [ Stop ] |
+--------------------------------------------------------------------------+
```

Header 64 px, solid `--pane`. Current view marked by a 3 px `--ink` bar. Stop is a solid `--fault` block the full header height, and on phones a fixed bottom bar 64 px tall above the safe area. In browser mode there is no token dialog and no "Forget token".

### 10.2 Bench

The stage is the page. Readings sit on it, controls sit beside it, detail waits below.

```
+-----------------------------------------------------+--------------------+
|  54.8 °C                                  22.0 °C   | Running            |
|  hot block                             cold probe   | Flow confirmed     |
|                                                     |                    |
|              3D cell, cutaway by default            | Target   - 55 +    |
|                                                     | [ Start ]          |
|                                                     |                    |
|  [3D] [Drawing]   Cut depth ---o---   Tour          | Scenario  Normal v |
+-----------------------------------------------------+--------------------+
| Temperature over time, full width, 260 px tall                           |
+--------------------------------------+-----------------------------------+
| Why it flows: pressure curve         | What is protecting it: interlocks |
+--------------------------------------+-----------------------------------+
| More: duties · state diagram · energy and collection · table             |
+--------------------------------------------------------------------------+
```

- The 3D cutaway is now the default, and the current SVG section becomes "Drawing" and the fallback.
- Stage height `min(68vh, 720px)`. Controls column 340 px.
- "More" is a row of four tabs. Energy shows one sentence, "No measured currents yet", until `power.json` has values. No rows of dashes.
- State is a sentence in 20 px: "Running, waiting for flow. Heater and Peltier are off."
- Scenario sits with the controls, labelled "Break something".
- A fault turns the state block solid `--fault`, names the reason, shows what to try and offers Clear. Nothing flashes.

On a phone the order is: state, two readings, stage at 44 svh, target and Start, chart, then accordions for the rest. Stop stays fixed.

### 10.3 Rig

The stage takes the full width under the header with the parts list as a 280 px left rail and the inspector as a right sheet that opens on selection. Parts are grouped water, vapour, electronics, power. Selecting eases the camera over 600 ms, fades others to 30 percent and draws a leader to the label. Layer toggles are a single segmented row on the stage. Explode is a slider along the bottom. The 40 pin table moves into the inspector for `R11`. The hash form `#rig/R06` keeps working.

On phones the list is a horizontal strip under the stage and the inspector is a bottom sheet that stops above the Stop bar.

### 10.4 Runs

A list of runs on the left with duration, peak temperature and end reason. The main area has one shared time axis: temperatures on top, four duty strips under it, the playhead crossing all of them. The replay stage sits above at 40 percent height, with play, speed and scrub controls directly under it. Comparison draws the second run dashed with a direct label. Sample runs are present on first visit.

### 10.5 Hall

Stage first, at 66 vh. Controls in one column beside it: rack load, cooling, ambient, pump, time. The result is one large number, loop temperature, with the two scenario curves on one plot so the reader compares without flipping. Pipe temperatures are labels attached to the pipes rather than a row of cards. The banner "Everything on this view is simulated" stays.

### 10.6 About

A plain reading page: the question, a working principle drawing from `assets/working-principle.svg`, what was built, what is not measured, the experiment plan, the team, the licences. This is where an evaluator or recruiter lands after the story.

### 10.7 Shared components

| Component | Specification |
|---|---|
| Button | 48 px, radius 0, solid for primary, 1.5 px ink outline for secondary, hover shifts background, no scale on operational buttons |
| Reading | Label, value, unit, provenance, optional caution line |
| Tag | Text with a pattern or border style per kind, legible in greyscale |
| Slider | 6 px track, 24 px square thumb, value printed, arrow keys |
| Sheet | Slides from the edge in 200 ms, traps focus, Escape closes |
| Chart | SVG, direct line labels, 14 px minimum text, gaps never interpolated |
| Legend | Collapsed by default, lists every symbol on the stage |

## 11. Motion

| Where | Motion | Duration |
|---|---|---|
| Story camera | Tied to scroll with 120 ms smoothing | Reader controlled |
| Chapter titles | Cut reveal, once | 600 ms |
| Highlight sentence | Marker sweep, once | 700 ms |
| View change | Camera move on the shared stage, content cross fade | 500 ms and 180 ms |
| Part selection | Camera ease | 600 ms |
| Controls | Colour change | 100 ms |
| Readings | None | Instant |

With `prefers-reduced-motion`, the story becomes a sequence of still shots that change by fade as chapters arrive, particles become fixed streamlines, cards do not stack, the cord is replaced by the button and the drop does not travel.

## 12. Copy

Short sentences, plain verbs, the same word for the same thing everywhere.

| Place | Text |
|---|---|
| Hero | Can waste heat make water? |
| Primary buttons | Follow one drop · Open the bench |
| Simulation label | Simulated in your browser |
| Speed | Running 4 times faster than the model clock |
| No currents | No measured currents yet, so power is not shown. |
| No yield | No water yield has been measured. |
| Flow lost | No water movement. Heater and Peltier are off. |
| Cold probe missing | No cold probe. Vapour is not drawn. |
| WebGL lost | The 3D view stopped. The readings and controls still work. |

Put all strings in `web/src/copy.ts`. No emoji, no exclamation marks, no words such as "revolutionary" or "seamless". Do not add a claim the README cannot support.

## 13. Access and performance

- WCAG 2.2 AA. Story text always sits on solid blocks.
- Every control works by keyboard. Focus ring 3 px `--cold`.
- The canvas has a label describing the current shot or state. The story is fully understandable with the canvas removed.
- A "Skip the story" link is the first focusable element.
- Never intercept the wheel. Orbit controls zoom only after the canvas is clicked.

| Budget | Target |
|---|---|
| First load script, compressed | Under 120 kB before Three.js |
| Three.js and stage, compressed | Under 180 kB, loaded after first paint |
| Largest contentful paint on a mid phone | Under 2.5 s |
| Frame time on a mid phone | Under 22 ms median |
| Draw calls per shot | Under 80 |

The hero must paint as text before Three.js arrives. Lazy load each view. Put a static poster image of shot S0 behind the canvas so there is never a blank square. Split `three` into its own chunk with `build.rollupOptions.output.manualChunks`, and measure before claiming the budget.

## 14. Deployment

Do either one. Vercel is the shorter path. Neither host runs Python here, and that is intentional.

### 14.1 Build mode

Add to `web/package.json` scripts: `"build:site": "VITE_TRANSPORT=browser vite build"`, with the type check kept. On Windows use an `.env.site` file and `vite build --mode site` instead, which works everywhere and is the better choice.

`web/.env.site`:

```
VITE_TRANSPORT=browser
```

The existing `make build` keeps producing the server build for the Pi.

The web code imports files from outside `web/`, such as `data/` and fonts resolved from `node_modules`. After the split, run the site build from a clean clone before configuring a host.

### 14.2 Vercel

In the dashboard choose Add New, Project, import `DharmiSapariya/NeuraVapor`, set Root Directory to `web`, framework Vite, build command `npm run build:site`, output `dist`, Node 24. In the Root Directory settings allow files outside the root directory, because the app reads `../data`. Every push to `main` deploys, and pull requests get preview links.

Hash routes need no rewrite rules.

`web/vercel.json`:

```json
{
  "headers": [
    { "source": "/assets/(.*)", "headers": [
      { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" } ] },
    { "source": "/(.*)", "headers": [
      { "key": "X-Content-Type-Options", "value": "nosniff" },
      { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" } ] }
  ]
}
```

### 14.3 Amplify

In the AWS console open Amplify, create an app from the GitHub repository, mark it as a monorepo with app root `web`. Use this `amplify.yml` at the repository root:

```yaml
version: 1
applications:
  - appRoot: web
    frontend:
      phases:
        preBuild:
          commands:
            - nvm install 24
            - nvm use 24
            - npm ci
        build:
          commands:
            - npm run build:site
      artifacts:
        baseDirectory: dist
        files:
          - '**/*'
      cache:
        paths:
          - node_modules/**/*
```

Set a budget alert in AWS Billing before the first deploy. Check the current free tier terms yourself, since they change.

### 14.4 After the first deploy

Open the live address in a private window on a phone. Confirm there is no token dialog, the network tab shows no request to `/api/`, the story loads, Start works, a blocked loop trips and Runs has samples. Put the address in the repository's About field and README. Never set `MD_TOKEN` or any secret on the host, because the site needs none.

## 15. Tests

Keep the existing 17 web tests and the Python tests. Add:

| Test | Proves |
|---|---|
| Parity fixture across six scenarios | The browser controller matches Python |
| Label follows `source` | A live source is never shown as simulated |
| Site build contains no `/api/` request at run time | Static hosting is safe |
| Built files load no remote URL | Works offline and leaks nothing |
| Stop visible at 390 × 844 on every view | Operator safety |
| Story readable with WebGL disabled | Accessibility and fallback |
| Reduced motion screenshot per chapter | No moving content |
| Pressure figures in chapter 4 equal `pressure()` | Copy cannot drift |
| Ten view switches leave geometry counts stable | No leaks |
| Screenshots at 390, 1024 and 1440 in both themes | Visual review |

## 16. Build prompts

Paste the standing rules at the start of each session, then one step.

### Standing rules

```
You are rebuilding the frontend of NeuraVapor. docs/FRONTEND.md is the
brief. The controller, simulator logic, data, schemas and tests already
work: do not change their behaviour.

Trust the code over the documents. Never invent a measurement or a test
result. Every value on screen keeps its provenance, and missing is never
zero. Stop stays visible on every view.

Use only the third-party pieces listed in section 7, check each licence
and record it. No ThreeUI Pro code, no FeralUI demo code, nothing from the
two reference sites: no logos, names, images, fonts or copy.

For each step: give the plan in five lines at most, make the change, run
the checks, then report what is wrong or unfinished first, what you ran
with its real output second, what changed third. Commit, stop and wait.
When a command is for me, start with cd into the project and pwd, show the
expected output, and put no comment lines in the block.
```

### Step 1: split without changing

```
Read sections 1 and 6. Run npm test, npm run build and the Python tests
and save the output. Split web/src/main.tsx into app, data and views with
no visual or behaviour change. Fix only the hard coded "Simulated" label
so it follows sample.source, with a test. Show screenshots before and
after at 390 and 1440.
```

### Step 2: the browser controller

```
Read section 2. Add the Transport interface, move the fetch code to
server.ts and write browser.ts. Write tools/parity.py and the TypeScript
parity test for all six scenarios before polishing anything. Show the
failing test first, then passing. Add speed control, sample runs and the
site build mode.
```

### Step 3: first deployment

```
Read section 14. Deploy the current look in browser mode to Vercel. Give
me the exact dashboard clicks, then verify the live address against 14.4
with me. Do not start the redesign until the live site works.
```

### Step 4: tokens and shell

```
Read sections 5, 10.1, 10.7 and 12. Add tokens.css, the shared components
and the new header and footer. Restyle the four views with them without
moving content yet. Check contrast in both themes and report each pair
below 4.5.
```

### Step 5: the stage

```
Read section 9.1 to 9.4. Build one renderer and the shot system on the
existing assembly.ts geometry. Add the ?shots=1 overlay. Move Rig and Cut
onto the shared stage. Show that switching views does not create a second
WebGL context.
```

### Step 6: bench and rig

```
Read sections 10.2 and 10.3. Rebuild both layouts. Make the 3D cutaway the
default with the SVG drawing as the alternative and fallback. Screenshot
idle, running, fault, cold probe missing and WebGL off, at three widths.
List what looks weak and fix the worst three.
```

### Step 7: runs, hall, about

```
Read sections 10.4 to 10.6. Rebuild them. Both hall scenarios share one
plot. Charts use at least 14 px text.
```

### Step 8: story skeleton

```
Read sections 4, 8 and 12. Build all seven chapters as real HTML with
final text, computed numbers, links and the poster image, with no canvas.
It must already read well on a phone. Add Skip the story.
```

### Step 9: story in three dimensions

```
Read section 9. Add shots S0 to S9, the water shader, vapour, droplets and
the hero drop. Tune one chapter at a time and show me a short recording of
each before the next. Keep the no-particle-through-membrane test.
```

### Step 10: borrowed components

```
Read section 7. Add the Fancy Components listed, converted to plain CSS,
PullCord in the story header, and the second use of
CondensationBackground. Add THIRD_PARTY entries. Test each with keyboard
and reduced motion. Remove any that cannot pass.
```

### Step 11: performance and release

```
Read sections 11, 13 and 15. Measure every budget and print the numbers.
Fix the failures or tell me which budget to change and why. Record a new
demo clip, update the README in a plain human voice, deploy and verify.
```

## 17. Definition of done

- A stranger opens the public link on a phone and, without a token or instructions, understands the question, sees the drop's journey and can start the simulated bench.
- The browser controller passes the parity test.
- Nothing on the site claims a measurement that does not exist.
- Stop is visible on every app view at every width.
- The story reads fully with motion reduced and with WebGL off.
- No request leaves the site for another domain.
- Every borrowed component is listed with its licence.
- The Pi build still works with `make build && make sim`.
- One person who did not build it explains membrane distillation after scrolling once. Ask them, and fix what they get wrong.

## Appendix A. Order if time runs out

1. Steps 1 to 3: a working public site.
2. Steps 4 and 6: a clearly better bench and rig.
3. Step 8: a story in words and posters.
4. Step 9: the camera journey.
5. Steps 7, 10 and 11.

A plain story that works beats a half built camera flight. The first two items alone are a respectable release.

## Appendix B. Traps to check by name

| Trap | How it shows | Check |
|---|---|---|
| Parity drift | Browser trips at a different step from Python | The fixture test |
| Canvas over text | Unreadable chapter on a phone | Text on solid blocks |
| Sticky stage broken by `overflow: hidden` on a parent | Stage scrolls away | Test every width |
| `100vh` jumps on mobile browsers | Layout shifts while scrolling | Use `svh` |
| Two WebGL contexts | Blank stage on some phones | Unmount the loader rain |
| Scroll restored mid story after navigation | Camera at the wrong shot | Derive shots from scroll position on mount |
| Cord covering Stop | Missed tap | Hide under 600 px |
| Fonts missing on the host | Fallback typeface | Check the network tab |
| Data folder not found in cloud build | Build fails only on the host | Build from a clean clone |

## Appendix C. Final story text

Use this as written, then edit it in your own voice. Numbers in braces come from code.

### Opening

Title: Can waste heat make water?

Line: A lab bench that asks the question with a resistor, a membrane and honest numbers.

Small: Everything on this site is simulated. No water yield has been measured.

### Chapter 1. The heat has somewhere to be

Servers turn electricity into heat, and something has to carry it away. In our model hall, {racks} racks at {kw} kW each hand {total} kW to a water loop. That heat is usually thrown away. We wanted to know whether some of it could do a second job. On the bench, one small resistor stands in for the whole hall.

Link: Try stopping the hall pump.

### Chapter 2. Warm water goes round

A small pump pushes water past the heated block and back again. A flow sensor watches it. The heater and the cooler switch on only while the water is confirmed moving, because heating still water next to a membrane is how things break.

Switch: Block the tube.

Link: See each part.

### Chapter 3. A wall that only vapour can pass

The membrane is made of PTFE, which liquid water does not like. The water surface stops at the mouth of each pore. Water that has become vapour is free to drift through. Salt and most of what is dissolved stay behind in the liquid.

Note: Treat the last sentence as the general principle of the method. This bench has not tested water quality.

Link: Look inside with the cut view.

### Chapter 4. The colder side pulls

Warm water gives off more vapour than cool water, and the difference grows quickly. With the cold side at {cold} °C, a warm side at 35 °C gives {d35} kPa of difference. At 55 °C it gives {d55} kPa, about {ratio} times as much.

Control: Warm side.

Tag: Modelled from two temperatures. Not a measurement of water collected.

### Chapter 5. A drop again

On the cold surface the vapour turns back into liquid. Drops grow, join and run down. How much arrives in an hour is the question we have not answered yet.

Three columns:

| Simulated | Modelled | Still to measure |
|---|---|---|
| Sensors, pump, heater, faults | Vapour pressure, tracer movement, hall heat balance | Water collected, energy per litre, flow rate, leak tightness |

### Chapter 6. Try to break it

| Card | Question | Button | Opens |
|---|---|---|---|
| Stop the hall pump | How hot does the loop get in 20 minutes? | Stop the pump | `#hall?pump=off` |
| Block the bench loop | Which switches off first, the heater or the whole run? | Block the loop | `#bench?scenario=blocked` |
| Replay a run | Where did the heater switch off? | Replay | `#runs?sample=clean` |

The hash router currently splits on `/`. Extend it to read a query part, ignore unknown keys and never start a run from a link. A link may preselect a scenario. A person still presses Start.

## Appendix D. Browser controller outline

This shows the structure. Finish it against `controller/control.py`, which is the authority.

```ts
type Scenario = "normal"|"missing"|"failure"|"low"|"overheat"|"blocked";
const C = { loop: 2, target: 55, min: 30, max: 60, trip: 65, water: 200,
  factor: 7.5, minFlow: 0.2, grace: 10, noFlowStrikes: 3, sensorStrikes: 3,
  duty: { pump: 0.8, peltier: 0.3, fan: 1, heater: 0.6 } } as const;

export class BrowserController {
  state: "IDLE"|"RUNNING"|"FAULT" = "IDLE";
  fault = ""; target: number = C.target; seq = 0;
  scenario: Scenario = "normal";
  private temp = 25; private clock = 0; private startedAt = 0;
  private noFlow = 0; private sensorFail = 0; flowOk = false;
  duty = { pump: 0, peltier: 0, fan: 0, heater: 0 };

  private allOff() {
    this.flowOk = false;
    for (const k of Object.keys(this.duty) as (keyof typeof this.duty)[]) this.duty[k] = 0;
  }
  private trip(reason: string) { this.allOff(); this.state = "FAULT"; this.fault = reason; }

  tick() {
    this.seq++; this.clock += C.loop;
    // 1. pulses from current pump duty, then temperatures, as SimHW does
    // 2. over-temperature check before validation
    // 3. validate; on failure: heater and Peltier off, count strikes, return
    // 4. if RUNNING: water level, then flow with grace and strikes
    // 5. outputs: Peltier and heater only while flow is confirmed
  }
}
```

The clock is a simulated clock advanced by the tick, so speed control and tests behave the same. `sample_age_s` and `fresh` in the browser are computed from the real time since the last tick divided by the speed. When the tab is hidden, stop ticking. When it returns, carry on from the same state without replaying missed ticks, and say "Paused while the tab was hidden".

Status objects must carry every field the server sends, including `api_version: 2`, `source: "sim"`, `calibrated` with all five values false, and `limits`. Validate both transports against `schemas/api.json` in tests, so the shapes cannot drift.

Error behaviour must match too: starting while faulted rejects with "clear the fault first", a non-finite setpoint rejects, and an out of range setpoint is clamped and returned.

## Appendix E. State by view

| State | Story | Bench | Rig | Runs | Hall |
|---|---|---|---|---|---|
| Idle | Unaffected | Still scene, Start enabled | Parts readable | Sample and past runs | Independent |
| Running | Header shows Running | Water, vapour, duties live | Active parts outlined | Current run grows | Independent |
| Flow not confirmed | Header note | Flat water, no vapour | Turbine still | Gap in heater strip | Independent |
| Fault | Header shows Fault | Fault block and Clear | Failing part marked | Run ends with reason | Independent |
| Cold probe missing | Unaffected | "No cold probe", no vapour | Probe marked | Cold line absent | Independent |
| Tab hidden and back | Camera stays | Paused note | Unchanged | Unchanged | Unchanged |
| WebGL lost | Posters | SVG drawing | Parts list and inspector | Charts only | Plot and controls |
| Storage blocked | Unaffected | Works | Works | Runs last for this visit only | Works |

The story uses its own illustrative values and never changes the bench controller. The two must not share mutable state.

## Appendix F. Responsive rules

| Width | Story | Bench | Rig | Runs | Hall |
|---|---|---|---|---|---|
| 1440 and up | Text block 38 percent | Stage plus 340 px column | List, stage, inspector | List plus main | Stage plus column |
| 1024 to 1439 | Text block 44 percent | Stage plus 300 px column | Inspector overlays | List narrows to 220 px | Stage plus column |
| 600 to 1023 | Stage top, text below | One column, controls in a row | List as strip | List as select | One column |
| Under 600 | Stage 55 svh | State, readings, stage, controls | Bottom sheet | Single column | Stage 44 svh |

At every width: no sideways scrolling of the page, tables scroll inside their own box, touch targets are at least 48 px, and nothing sits under the fixed Stop bar. Add bottom padding equal to the bar plus the safe area inset.

## Appendix G. File by file change list

| Current file | What happens |
|---|---|
| `main.tsx` | Shrinks to mounting. Polling moves to `data/useTelemetry.ts`, header to `app/`, bench layout to `views/Bench.tsx` |
| `Section.tsx` | Kept as the Drawing mode and WebGL fallback. Restyle only |
| `Cut.tsx` | Becomes a mode of the shared stage, keeping the cut depth logic |
| `Rig.tsx` | Split into the view and the stage set. Selection and hash logic kept |
| `Hall.tsx` | Split into view, stage set and plot. Its geometry is reused by chapter 1 |
| `Instruments.tsx` | Split into Chart, Duties, Pressure, Raw and Runs files |
| `Power.tsx` | Moves into the Energy tab with the empty state |
| `assembly.ts` | Unchanged apart from exporting named anchors for labels |
| `model.ts`, `heat.ts` | Unchanged. Imported by story and views |
| `quality.ts` | Extended with particle counts per tier |
| `style.css` | Replaced by tokens, base and per view files |
| `controller/app.py` | Unchanged. Still serves `web/dist` for the Pi |

After step 1, each later step should touch a small and predictable set of these. If the agent rewrites `model.ts` or the controller to make a screen easier, stop it.

## Appendix H. Visual review checklist

Run this on screenshots after every visual step. Answer each in writing.

1. Where does the eye go first? It should be the stage or the chapter title.
2. Is there more than one bright colour block on screen? If so, is each one meaningful?
3. Can every number be traced to a reading, a model or an assumption from the screen itself?
4. Are there empty boxes, rows of dashes or panels that only say something is missing?
5. Is any text smaller than 14 px?
6. Do labels collide with each other or with parts?
7. Does the dark theme have the same hierarchy as the light one?
8. In greyscale, are faults and simulation tags still obvious?
9. On a phone, what is visible without scrolling?
10. Would removing any element lose information? If not, remove it.

## Appendix I. When the deployment fails

| Symptom | Likely cause | Fix |
|---|---|---|
| Cannot resolve a `../data` import | Host only sees `web/` | Allow files outside the root directory, or for Amplify check the monorepo checkout |
| Type check fails only on the host | Different Node or lock file | Pin Node 24 and commit the lock file |
| Site asks for a token | Built with the server transport | Check `VITE_TRANSPORT` and the build command |
| Blank page, script errors | Wrong output directory or base path | Output `dist`, keep Vite base as `/` |
| Fonts fall back | Font import path not bundled | Import through the package path and inspect the build output |
| Old version keeps showing | Cached `index.html` | Cache only `/assets/` for a long time |
| Build warns about chunk size | Three.js in the main chunk | Lazy load the stage and add a manual chunk |

Read the first error in the build log, not the last. Later errors are usually consequences.

## Appendix J. Things to decide before step 1

| Decision | Options | Suggested |
|---|---|---|
| Spelling | NeuraVapor or NeuraVapour | NeuraVapor, matches the repository |
| Host | Vercel or Amplify | Vercel first, Amplify if AWS practice matters to you |
| Team details on a public page | Names only, or also registration numbers | Names only |
| Domain | Host subdomain or your own | Subdomain until the evaluation is over |
| Story language | English only, or with Telugu later | English now, keep strings in one file |
| Who reviews visuals | One teammate | Name them, so feedback arrives |

## Appendix K. Adapting each borrowed piece

The same routine for all of them: read the source file fully, copy it into `web/src/fancy/` with a header comment naming the origin and licence, replace utility classes with named CSS classes, remove the `cn` helper if only one class list uses it, type the props, then add the two behaviours the original may lack: reduced motion and a readable fallback for screen readers.

**Vertical cut reveal.** It splits text into pieces and animates each. Check that a screen reader still hears one sentence: keep a visually hidden copy of the full text and hide the animated pieces from assistive technology. Use it on titles only, never on body text, and trigger once. Watch for clipped descenders at line height 0.98 and add padding inside the clipping box.

**Text highlighter.** Draws a colour band behind a phrase as it enters view. Use a tint of `--water` at low strength so text contrast stays above 4.5 to 1 in both themes. One phrase per chapter at most. With reduced motion the band is simply present.

**Stacking cards.** Cards stick and stack as the page scrolls. Its parent must not clip overflow. Test that keyboard focus on a button inside a covered card scrolls that card into view. On screens under 600 px, or when the viewport is shorter than a card, turn stacking off and show a plain list, because a card taller than the screen can never be read in full.

**Underline center.** Purely a hover and focus effect. Ensure the current view is still marked by something permanent, the 3 px bar, so the state does not depend on hovering.

**Text along path.** The path text follows the chapter 2 pipe shape as SVG over the stage. It repeats words, so mark the SVG hidden from screen readers and keep the caption in normal text. Remove it on phones, where the path is too small to read.

**Float.** Apply only to the three part names in the rig teaser, with an amplitude of 3 px. Stop it when the tab is hidden and under reduced motion. If labels then drift away from their leader lines, remove the component instead of fighting it.

**PullCord.** Install the package and import its stylesheet. Connect its pull event to the same theme function the button uses, so there is one source of truth. Set its ink colour from `--ink`. Read the package README for the exact props before writing the call. Verify that it works by keyboard, and that it does not capture touch scrolling near it. If it does, place it where no one scrolls, or leave it out.

**CondensationBackground.** It runs its own canvas and animation loop. Never run it at the same time as the main stage loop on a phone. In chapter 5 mount it only while the closing line is in view, pause the main renderer then, and unmount it on leaving. On the low quality tier skip it.

## Appendix L. Telemetry hook

Moving polling out of `main.tsx` is the riskiest part of step 1, so keep the current behaviour exactly.

| Behaviour | Current value to preserve |
|---|---|
| Poll spacing | 1 s after the previous request finishes |
| Request timeout | 3.6 s |
| History length | Last 300 samples, one per sequence and state |
| Poll record | Last 30 results |
| Stale rule | `fresh()` in `model.ts`, 4 s |
| Lost rule | Latest poll failed, or nothing for 5.5 s |
| Hidden tab | Polling pauses |
| Meta | Fetched once, again after reconnect with a new token |

Return one object from `useTelemetry()`: the sample with freshness already applied, a link state of `live`, `stale` or `lost`, the history, the poll record, the message and a `send` function. Views read this and nothing else. The stage receives the sample through a ref so that React does not render on every frame.

In the browser transport the same hook works unchanged, which is the point of putting the seam below it.

## Appendix M. README after the release

Keep the existing README's honesty and shorten its top.

1. One sentence on the question.
2. The live link, on its own line.
3. One clip of the story, then one still of the bench.
4. The simulation statement, unchanged in meaning: nothing physical was run and no yield was measured.
5. Two ways to run: the public site, or `make setup && make build && make sim` for the full Python controller.
6. A short paragraph on how the browser simulator is checked against the Python one, linking the parity test. This is a strong engineering point, so state it plainly and only after the test passes.
7. Existing sections on physics, experiments and controls, folded where long.
8. Licences and borrowed components.

Write it yourself in short sentences. Do not add badge rows or emoji headings.

## Appendix N. What to say when asked about the site

**Is the public site connected to the rig?** No. It runs a TypeScript copy of the controller and a simple heating model in your browser. The Pi version uses the Python controller.

**How do you know the two agree?** A test replays the same commands through both and compares every step across six fault scenarios. Say this only once that test exists and passes.

**Why not stream the real rig?** A public control surface for a heater and water is unsafe, and the rig has not been commissioned.

**What did you borrow?** Three.js, a few MIT components from Fancy Components, one cord from FeralUI and one background from ThreeUI. The scenes, the physics, the controller and the parts are the project's own. State the role of any coding agent if your course requires it.


## Appendix O. The browser controller, tested

This is the heart of the public site, so it is written out in full. It was run against your Python `Controller` and `SimHW` across the six scenarios in section 2.3: all six passed, comparing state, fault, hot, cold, flow, flow_ok, target, sequence, duty and command acceptance at every step. Changing the no-flow strike count from 3 to 2 made the blocked case fail, so the test can catch a real difference.

What the test does not cover: the CSV rows, the collected water endpoint, `water`, `sound`, `sample_age_s`, `fresh` and timestamps. Add cases for those in step 2. Two differences are deliberate. Sound is a fixed sequence here and random in Python. Timestamps here are UTC while Python writes local time, so pass a local time function into the constructor if runs should match your clock.

Use this file in place of the outline in Appendix D.

### O.1 `web/src/data/browser/controller.ts`

```ts
export type Scenario =
  | "normal" | "missing" | "failure" | "low" | "overheat" | "blocked";
export type State = "IDLE" | "RUNNING" | "FAULT";
type Out = "pump" | "peltier" | "heater" | "fan";

export const C = {
  loop: 2, target: 55, min: 30, max: 60, trip: 65, water: 200,
  factor: 7.5, minFlow: 0.2, grace: 10, noFlowStrikes: 3, sensorStrikes: 3,
  duty: { pump: 0.8, peltier: 0.3, fan: 1, heater: 0.6 },
} as const;

export const HEADER =
  "time,state,hot_C,cold_C,flow_Lmin,sound,water,target,heater_duty," +
  "peltier_duty,pump_duty,fan_duty,noise,collected_ml,seq,fault,flow_ok";

const round2 = (n: number) => Math.round(n * 100) / 100;

export class BrowserController {
  state: State = "IDLE";
  fault = "";
  target: number = C.target;
  seq = 0;
  scenario: Scenario = "normal";
  flowOk = false;
  duty: Record<Out, number> = { pump: 0, peltier: 0, heater: 0, fan: 0 };
  latest: Record<string, any> = {};
  runId: string | null = null;
  collected: number | null = null;
  runs = new Map<string, string[]>();
  private temp = 25;
  private clock = 0;
  private startedAt = 0;
  private sampled = false;
  private noFlow = 0;
  private sensorFail = 0;
  private counter = 0;
  private stamp: () => string;

  constructor(stamp: () => string = () => new Date().toISOString().slice(0, -1)) {
    this.stamp = stamp;
  }

  private allOff() {
    this.flowOk = false;
    this.duty = { pump: 0, peltier: 0, heater: 0, fan: 0 };
  }

  private record(final = false) {
    if (!this.runId) return;
    const d = this.latest, u = this.duty;
    const row = [
      this.stamp(), this.state, d.hot, d.cold, d.flow, d.sound, d.water,
      this.target, u.heater, u.peltier, u.pump, u.fan, d.sound,
      this.collected, this.seq, this.fault, this.flowOk ? 1 : 0,
    ];
    this.runs.get(this.runId)!.push(row.map((v) => v ?? "").join(","));
    if (final) this.runId = null;
  }

  private trip(reason: string) {
    this.allOff();
    this.state = "FAULT";
    this.fault = reason;
    this.record(true);
  }

  start() {
    if (this.state === "FAULT") throw new Error("clear the fault first");
    if (this.state !== "RUNNING") {
      const n = String(++this.counter).padStart(6, "0");
      const t = this.stamp();
      this.runId = `sim-${t.slice(0, 10).replaceAll("-", "")}-` +
        `${t.slice(11, 19).replaceAll(":", "")}-${n}`;
      this.runs.set(this.runId, [HEADER]);
      this.collected = null;
      this.state = "RUNNING";
      this.startedAt = this.clock;
      this.noFlow = this.sensorFail = 0;
      this.flowOk = false;
      this.duty.pump = C.duty.pump;
      this.duty.fan = C.duty.fan;
    }
    return "running";
  }

  stop() {
    this.allOff();
    if (this.state === "RUNNING") this.state = "IDLE";
    this.record(true);
    return "stopped";
  }

  clear() {
    if (this.state === "FAULT") {
      this.state = "IDLE";
      this.fault = "";
    }
    return "cleared";
  }

  setTarget(v: unknown) {
    if (typeof v !== "number" || !Number.isFinite(v))
      throw new Error('send {"value": number}');
    this.target = Math.max(C.min, Math.min(C.max, v));
    return this.target;
  }

  collect(ml: unknown, reset = false) {
    if (!reset && (typeof ml !== "number" || !(ml >= 0 && ml <= 1000)))
      throw new Error("Enter 0 to 1000 ml");
    if (!this.runId) throw new Error("Start a run first");
    this.collected = reset ? null : (this.collected ?? 0) + (ml as number);
    this.record();
    return this.collected;
  }

  tick() {
    this.seq++;
    this.clock += C.loop;
    const lmin = this.scenario === "blocked" ? 0 : 2.5 * this.duty.pump;
    const flow = Math.trunc(lmin * C.factor * C.loop) / C.loop / C.factor;
    this.temp += this.duty.heater * 1.5 - 0.03 * (this.temp - 25);
    if (this.scenario === "failure") return this.failed();

    const hot = this.scenario === "overheat" ? 68 : this.temp;
    const cold = this.scenario === "missing" ? null : 22;
    if (hot >= C.trip && hot <= 100 && this.state !== "FAULT") {
      this.latest = { hot, time: this.stamp().slice(0, 19) };
      this.trip(`over-temperature (${hot.toFixed(1)} C)`);
    }
    const water = this.scenario === "low" ? 50 : 800;
    const sound = 100 + ((this.seq * 7) % 21);
    const temps = cold === null ? [hot] : [hot, cold];
    if (temps.some((t) => !(t >= 0 && t <= 100) || t === 85)) return this.failed();

    this.sensorFail = 0;
    this.sampled = true;
    this.latest = {
      time: this.stamp().slice(0, 19), hot: round2(hot), cold,
      flow: round2(flow), water, sound,
    };

    if (this.state === "RUNNING") {
      if (water < C.water) this.trip(`water level low (${water})`);
      else {
        if (flow >= C.minFlow) {
          this.flowOk = true;
          this.noFlow = 0;
        } else {
          this.flowOk = false;
          if (this.clock - this.startedAt > C.grace && ++this.noFlow >= C.noFlowStrikes)
            this.trip("no flow detected");
        }
        if ((this.state as State) === "RUNNING") {
          this.duty.peltier = this.flowOk ? C.duty.peltier : 0;
          this.duty.heater = this.flowOk && hot < this.target ? C.duty.heater : 0;
        }
      }
    }
    if ((this.state as State) === "RUNNING") this.record();
  }

  private failed() {
    this.flowOk = false;
    this.duty.heater = 0;
    this.duty.peltier = 0;
    this.latest = {};
    this.sensorFail++;
    this.record();
    if (this.state === "RUNNING" && this.sensorFail >= C.sensorStrikes)
      this.trip("sensor read failed");
  }

  snapshot(ageSeconds: number | null) {
    const age = this.sampled ? ageSeconds : null;
    return {
      hot: null, cold: null, water: null, sound: null, flow: null, time: null,
      ...this.latest,
      api_version: 2, source: "sim", seq: this.seq, sample_age_s: age,
      fresh: age !== null && age <= 2 * C.loop && !this.sensorFail,
      run_id: this.runId,
      calibrated: { hot: false, cold: false, water: false, sound: false, flow: false },
      collected_ml: this.collected, state: this.state, fault: this.fault,
      target: this.target, flow_ok: this.flowOk, duty: { ...this.duty },
      limits: [C.min, C.max], max_hot: C.trip,
    };
  }
}
```

### O.2 `tools/parity.py`

Run from the repository root as `python3 tools/parity.py web/tests/fixtures/parity.json`. It needs Flask installed, as the controller package does.

```python
"""Drive the real Python controller and dump every snapshot."""
import json, os, sys, tempfile

sys.path.insert(0, os.getcwd() if len(sys.argv) < 3 else sys.argv[2])
os.environ["MD_SIMULATE"] = "1"

from controller import config, control
from controller.hardware import SimHW

config.LOG_FILE = os.path.join(tempfile.mkdtemp(), "md_log.csv")


class Clock:
    t = 0.0

    def time(self):
        return self.t

    monotonic = time


KEYS = ["state", "fault", "hot", "cold", "flow", "flow_ok", "target", "duty", "seq"]

CASES = {
    "normal": [["start"], ["tick", 150], ["target", 35], ["tick", 10], ["stop"], ["tick", 5]],
    "blocked": [["start"], ["tick", 5], ["scenario", "blocked"], ["tick", 12], ["start"],
                ["scenario", "normal"], ["clear"], ["tick", 2]],
    "failure": [["start"], ["tick", 5], ["scenario", "failure"], ["tick", 4],
                ["scenario", "normal"], ["clear"], ["start"], ["tick", 3]],
    "low": [["start"], ["tick", 3], ["scenario", "low"], ["tick", 2]],
    "overheat": [["scenario", "overheat"], ["tick", 2], ["start"], ["scenario", "normal"],
                 ["clear"], ["tick", 2]],
    "missing": [["scenario", "missing"], ["start"], ["tick", 20], ["target", 90], ["tick", 1]],
}


def run(steps):
    clock = Clock()
    control.time = clock
    c = control.Controller(SimHW())
    out = []

    def snap(ok=True):
        s = c.snapshot()
        out.append({"ok": ok, **{k: s[k] for k in KEYS}})

    for step in steps:
        op = step[0]
        if op == "tick":
            for _ in range(step[1]):
                clock.t += config.LOOP_S
                c.tick(config.LOOP_S)
                snap()
            continue
        ok = True
        if op == "start":
            ok, _ = c.start()
        elif op == "stop":
            c.stop()
        elif op == "clear":
            c.clear_fault()
        elif op == "target":
            c.set_target(step[1])
        elif op == "scenario":
            c.hw.scenario = step[1]
        snap(ok)
    return {"steps": steps, "out": out}


import contextlib
with contextlib.redirect_stdout(sys.stderr):
    result = {name: run(steps) for name, steps in CASES.items()}
with open(sys.argv[1], "w") as f:
    json.dump(result, f, separators=(",", ":"))
```

### O.3 `web/tests/parity.test.ts`

Change the two relative paths to match where you put the files. It was run with `node --experimental-strip-types --test` on Node 22. Your current `npm test` only picks up `tests/*.mjs`, so add the TypeScript pattern to the script.

```ts
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BrowserController } from "./controller.ts";

const cases = JSON.parse(readFileSync(new URL("./parity.json", import.meta.url), "utf8"));
const close = (a: number | null, b: number | null) =>
  a === null || b === null ? a === b : Math.abs(a - b) <= 0.011;

for (const [name, { steps, out }] of Object.entries<any>(cases)) {
  test(`parity: ${name}`, () => {
    const c = new BrowserController();
    let i = 0;
    const check = (ok = true) => {
      const want = out[i], got: any = c.snapshot(0);
      const at = `${name} snapshot ${i}`;
      assert.equal(ok, want.ok, at);
      for (const k of ["state", "fault", "flow_ok", "seq", "target"])
        assert.equal(got[k], want[k], `${at} ${k}`);
      for (const k of ["hot", "cold", "flow"])
        assert.ok(close(got[k], want[k]), `${at} ${k}: ${got[k]} vs ${want[k]}`);
      assert.deepEqual(got.duty, want.duty, `${at} duty`);
      i++;
    };
    for (const [op, arg] of steps) {
      if (op === "tick") {
        for (let n = 0; n < arg; n++) { c.tick(); check(); }
        continue;
      }
      let ok = true;
      try {
        if (op === "start") c.start();
        else if (op === "stop") c.stop();
        else if (op === "clear") c.clear();
        else if (op === "target") c.setTarget(arg);
        else if (op === "scenario") c.scenario = arg;
      } catch { ok = false; }
      check(ok);
    }
    assert.equal(i, out.length);
  });
}
```

### O.4 How to read a parity failure

The message names the case, the snapshot number and the field. Count forward through `steps` to find the command or tick that produced it. A wrong `state` one tick early usually means a strike counter or a comparison (`>` against `>=`). A wrong `hot` that grows over time means the order of the temperature update and the heater decision changed. A wrong `flow` on the first tick after Start means the pulses were computed after the pump duty was set for that tick instead of before. A wrong `ok` means a command that Python refused was accepted, or the reverse.

When you change the Python controller, regenerate the fixture, watch the test fail, then change the TypeScript. Never edit the fixture by hand.

## Appendix P. Transport and runner

These two files were not executed while writing this document. Treat them as a starting design and test them in step 2.

```ts
// web/src/data/browser/transport.ts
import { BrowserController } from "./controller";
import type { Transport } from "../transport";

export function browserTransport(speed: () => number): Transport {
  const c = new BrowserController();
  let lastTick = performance.now();
  let timer: number | undefined;

  const step = () => {
    if (!document.hidden) {
      c.tick();
      lastTick = performance.now();
    }
    timer = window.setTimeout(step, 2000 / speed());
  };
  step();

  return {
    kind: "browser",
    async call(path, body: any) {
      const age = ((performance.now() - lastTick) / 1000) * speed();
      switch (path) {
        case "status": return c.snapshot(age);
        case "start": return { ok: true, msg: c.start() };
        case "stop": return { ok: true, msg: c.stop() };
        case "clear": return { ok: true, msg: c.clear() };
        case "setpoint": return { ok: true, msg: c.setTarget(body?.value) };
        case "simulation": c.scenario = body.scenario; return { ok: true };
        case "collected": return { ok: true, collected_ml: c.collect(body?.ml) };
        case "collected/reset": return { ok: true, collected_ml: c.collect(null, true) };
        case "runs": return [...c.runs.keys()].reverse();
      }
      const run = path.match(/^runs\/(.+)\.csv$/);
      if (run && c.runs.has(run[1])) return c.runs.get(run[1])!.join("\n");
      throw new Error("Unknown run");
    },
  };
}
```

Points to settle while testing it:

- `meta` is missing above on purpose. Build it from the same constant object `C` and the transition table, in the exact shape `app.py` returns: `pins`, `limits`, `duty`, `pwm` and `transitions`.
- Validate the scenario name against the six allowed values and reject others with "Unknown scenario".
- There must be exactly one timer. Create the transport once, outside React, or development mode will start two and the model will run at double speed.
- A background tab throttles timers. The guard on `document.hidden` pauses the model, which is what you want.
- After a speed change the next tick still uses the old delay. That is acceptable.
- Saving runs to `localStorage` belongs in a small wrapper around `record`, with every call inside try and catch.

## Appendix Q. Storyboards by progress

Each chapter has a progress value from 0 to 1, measured from the moment its top reaches the middle of the screen to the moment its bottom does. All timings are positions in that range, so the reader sets the speed. Scrolling backwards must reverse everything exactly. Anything that cannot be reversed is a bug.

### Q.0 Opening

| Progress | Camera | Scene | Text |
|---|---|---|---|
| 0.00 | S0 | Bench still, drop resting on the resistor | Title and buttons visible |
| 0.40 | S0, distance down 5 percent | Drop brightens slightly | Buttons still visible |
| 0.75 | Begins toward S1 | Bench walls fade to outlines | Title leaves the top |
| 1.00 | Halfway to S1 | Hall floor grid appears | Chapter 1 title enters |

The poster image behind the canvas is shot S0 rendered at 1600 by 1000, exported once from the `?shots=1` overlay and saved as a WebP under 120 kB. The first frame of the canvas must match it closely enough that the swap is not noticed. Keep the camera field of view identical for both, and test at a portrait and a landscape size, since one poster cannot fit both. Ship two.

### Q.1 The hall

| Progress | Camera | Scene | Text |
|---|---|---|---|
| 0.00 | S1 | Two rows of nine racks | Title |
| 0.25 | S1 | Rack fills step up one by one, ten tones | Rack count and total appear |
| 0.55 | Toward S2 | Supply and return pipes draw along their length | Second sentence |
| 0.75 | S2 | One rack fills the side of the frame | Third sentence |
| 0.90 | S2 | That rack outline morphs toward the resistor outline | Link appears |
| 1.00 | Set changes under the fade | Resistor in place of rack | |

The morph is two line loops with the same number of points, interpolated. It is cheap and it makes the idea of the stand-in visible without a sentence. If it looks poor after one day of work, use a plain cross fade and keep the sentence.

The number of rack meshes is 18 in one instanced mesh. Do not light them individually with point lights.

### Q.2 The loop

| Progress | Camera | Scene |
|---|---|---|
| 0.00 | S3 | Pump in front, everything dry and still |
| 0.20 | S3 | Dashes start in the first tube run |
| 0.35 | Follows the tube | Turbine begins to turn as dashes reach it |
| 0.55 | S4 | Dashes pass through the block |
| 0.70 | S4 | Resistor tint rises to `--hot`, water colour shifts |
| 0.85 | Toward S5 | Return run completes the loop |
| 1.00 | Leaving | Loop keeps a slow state for the return scroll |

The "Block the tube" switch overrides the progress state: dashes stop within 300 ms, the turbine stops, the resistor returns to ink, and a caption reads "No water movement, so no heat". The switch is a real button with `aria-pressed`. It resets when the chapter leaves the screen. It touches only this illustration and never the bench controller.

### Q.3 The membrane

| Progress | Camera | Scene |
|---|---|---|
| 0.00 | S5 | Filter housing closed |
| 0.20 | S5 | Housing halves separate along their axis |
| 0.40 | Dive toward S6 under the fade | Membrane disc grows to fill the frame |
| 0.55 | S6 | Pore lattice resolves, water behind it |
| 0.70 | S6 | Water surface domes into pore mouths and holds |
| 0.85 | S6 | The hero drop presses against the wall and breaks into points |
| 1.00 | Toward S7 | Points emerge on the far side |

The pore lattice is instanced geometry, 12 rows by 8 columns on desktop and 8 by 5 on phones. The dome is a displacement in the water shader around each pore centre, amplitude a fifth of the pore radius. It must never pass the far face. Add a test that samples the displaced vertices at full amplitude.

The caption "Pores enlarged many times. Not to scale." appears at 0.55 and stays.

### Q.4 The pull

| Progress | Camera | Scene |
|---|---|---|
| 0.00 | S7 | Gap seen side on, few points |
| 0.30 | S7 | Emission rises to the slider's current value |
| 0.50 | S7 | Pressure curve draws from left to right |
| 0.65 | S7 | The two marked points drop onto the curve |
| 0.80 | S7 | The ratio sentence is highlighted |
| 1.00 | Toward S8 | Points gather near the plate |

The slider runs from 25 to 60 °C in steps of 1, starts at 55 and shows its value. Particle rate follows `180 * clamp(dp / 17.54, 0, 1)` using `delta()` and the same reference as the bench. At 25 °C the difference against 22 °C is small, about 0.53 kPa, so only a few points move, which is the lesson.

Under 600 px the curve sits below the slider at the full text width, 220 px tall, with axis labels at 14 px.

### Q.5 The drop returns

| Progress | Camera | Scene |
|---|---|---|
| 0.00 | S8 | Plate face, points arriving |
| 0.25 | S8 | Small droplets appear at seeded sites |
| 0.45 | S8 | Neighbours merge |
| 0.60 | S8 | The hero drop forms from the largest site |
| 0.75 | Toward S9 | It runs down, collecting others |
| 0.85 | S9 | It lands in the trough with one ring |
| 1.00 | S9 | Still, three column block enters |

Droplet positions come from the seeded generator, so scrolling up and down shows the same pattern. Derive every droplet's radius from progress rather than accumulating it frame by frame, which is what makes reversal exact. The trough shows no graduations and no millilitre figure.

### Q.6 The experiments

The stage cross fades to flat `--ground` between 0.00 and 0.15 and the renderer then stops drawing. Three cards of equal height, each with a title, one question, one button and a small still image taken from the real view. Card one leads with the hall, card two with the bench, card three with runs. The footer follows the last card with 132 px of space.

## Appendix R. Component specifications

Every component takes its text from `copy.ts` or from data, and its colour from tokens.

**Button.** Variants `primary`, `secondary`, `danger`. Props: label, onPress, disabled, reason. Height 48 px, horizontal padding 24 px. When disabled it must show `reason` as visible text beside or under it and link it with `aria-describedby`. Never rely on a tooltip. Press feedback is a 100 ms background change.

**StopButton.** Its own component so nobody restyles it by accident. Solid `--fault`, a 14 px square icon and the word Stop. Enabled in every state. It shows "Stopping" while waiting and "Stopped" for 3 s after. In browser mode it cannot fail, but keep the failure text for the server build.

**StopBar.** Phone only. Fixed to the bottom, 64 px plus the safe area inset, full width. The page adds the same amount of bottom padding. No other fixed element may sit above it.

**Header.** 64 px. Left: the name, which returns to the story. Middle: five links. Right: the simulation tag, speed control, theme button and Stop. Under 900 px the links move to a second row that scrolls sideways inside itself. The story page uses the same header with a transparent start that turns solid after 80 px.

**Reading.** Props: name, value or null, unit, provenance, caution. A null value renders the words "No reading" at the body size, not a dash at display size. Digits are tabular. The unit is one step smaller. The accessible name reads as one phrase, for example "Hot block, 54.8 degrees Celsius, simulated".

**Tag.** Kinds: simulated, modelled, estimated, illustration, sample, replay, stale, lost. Each has a border style that differs in greyscale: solid, dashed, dotted and double cover four, and the rest add a small shape. Height 24 px, 14 px text.

**StateBlock.** A sentence and, when faulted, the reason, the advice and Clear. It is a live region: polite for state changes, assertive for faults. It keeps a fixed minimum height so the controls below do not jump.

**SetpointControl.** Minus, a numeric field and plus, over a slider. Range from `limits` in the status, not from a constant. It holds a draft while dragging and sends on release or Enter. After the reply it shows the server value, which may differ because of clamping, with a short note when it does.

**Slider.** A native range input restyled, so keyboard and touch behaviour come free. Track 6 px, thumb 24 px inside a 48 px hit area. The value is printed, and `aria-valuetext` includes the unit.

**SegmentedControl.** Used for 3D or Drawing, layer toggles and speed. Radio semantics when one choice applies, toggle buttons when several can.

**Tabs.** The "More" row on the bench. Arrow keys move, only the active panel is in the tab order, and the chosen tab is remembered for the session.

**Accordion.** Phone replacement for tabs. Use the native `details` element.

**Sheet.** Inspector and mobile panels. Enters in 200 ms, traps focus while modal, closes on Escape and returns focus to what opened it. It never covers the StopBar.

**Dialog.** Keyboard help only. Native `dialog`.

**Chart.** SVG with a `viewBox` sized to its container through a resize observer, so text is never scaled down. Props: series, domain, markers. Lines are 2 px with direct labels at the right end. A gap longer than 3 s of model time breaks the line. A hidden table carries the latest ten samples.

**DutyStrips.** Four rows, one per output, filled by duty over time, with the name at the left and current percent at the right. The configured ceiling is a thin line.

**PressureCurve.** Fixed domain 10 to 70 °C and 0 to 32 kPa. Two solid points, drop lines, and a bracket with the difference. Computed only from `pressure()`.

**Interlocks.** One row per check: name, current value, limit, and the word Pass, Holding or Tripped. Holding is for conditions that block heat without tripping, such as flow during the grace period.

**StateDiagram.** Built from `transitions` in meta, so it shows the Overheat edge as well. The current state is filled.

**RunList.** Each row: time, duration, peak hot, end reason, sample tag. Arrow keys move, Enter opens, and a checkbox picks a comparison run.

**Scrubber.** Play, pause, speed 1, 10 or 60 and a range input over sample index. The label shows the timestamp of the current sample. Space toggles play only when the scrubber has focus.

**PartList.** Grouped, keyboard navigable, selection mirrored in the hash.

**Inspector.** Name, identifier, role, what to check, what not to confuse it with, dimensions or "Measured dimensions pending", and for `R11` the pin table. All from `parts.json`.

**Legend.** A collapsed button on the stage. It lists only symbols visible in the current mode.

**Poster.** A `picture` element with portrait and landscape sources, removed once the first frame has rendered.

## Appendix S. Acceptance scenarios

Each is written so that you can perform it by hand, and most can be automated with Playwright, which the project already has through `playwright-core`.

### S.1 First visit

| Id | Do | Expect |
|---|---|---|
| F01 | Open the root address with an empty browser | Title and two buttons visible within 2.5 s, no dialog |
| F02 | Press Tab once | "Skip the story" takes focus |
| F03 | Press "Open the bench" | Bench in idle state, Start enabled |
| F04 | Watch the network panel for a minute | No request to another domain, none to `/api/` |
| F05 | Reload on `#rig/R06` | Rig opens with the flow sensor selected |
| F06 | Reload halfway down the story | The camera matches the text on screen |

### S.2 Bench

| Id | Do | Expect |
|---|---|---|
| B01 | Press Start | State reads running, pump and fan at once, heat after flow is confirmed |
| B02 | Set target to 30 while water is at 40 | Heater duty falls to zero on the next tick |
| B03 | Type 90 into the target field | Value becomes 60 with a note |
| B04 | Choose Blocked flow after the grace period | Heat off on the next tick, fault after the third |
| B05 | Press Start while faulted | Refused with "clear the fault first" |
| B06 | Clear with the block still chosen, then Start | Trips again after grace and strikes |
| B07 | Choose Sensor failure while running | Heat off at once, fault on the third |
| B08 | Choose Over temperature while idle | Fault at once |
| B09 | Choose No cold probe | Cold reading absent, no vapour |
| B10 | Choose Low water | Fault naming the raw value |
| B11 | Hide the tab for two minutes and return | Model resumed, paused note shown, no burst of samples |
| B12 | Switch to Drawing | Same values, no second canvas |
| B13 | Turn WebGL off and reload | Drawing shown, everything else works |
| B14 | Press S then Enter | Run stops |

### S.3 Rig, runs and hall

| Id | Do | Expect |
|---|---|---|
| R01 | Select every part with the keyboard only | Each opens the inspector with its own text |
| R02 | Explode fully, then reset | Parts return exactly |
| R03 | Toggle each wiring layer | Only that layer changes |
| R04 | Orbit on a phone with one finger | The page scrolls, the model does not trap it |
| N01 | Open Runs on first visit | Two sample runs, both tagged |
| N02 | Play the blocked sample | Heater strip stops at the same time the flow drops |
| N03 | Compare the two samples | Second is dashed and directly labelled |
| N04 | Download CSV | Header matches `logger.py` exactly |
| N05 | Refresh after your own run | The run is still listed, or a note says storage is blocked |
| H01 | Set 8 kW per rack | Total reads 144 kW |
| H02 | Select Pump stopped at minute 20 | Both curves visible, pipe labels gone for the stopped case |
| H03 | Change cooling while stopped | Stopped curve unaffected |
| H04 | Press Stop on the hall view | The bench run stops, hall sliders unchanged |

### S.4 Access

| Id | Do | Expect |
|---|---|---|
| A01 | Zoom to 200 percent | No loss of controls, no sideways page scroll |
| A02 | Turn on reduced motion | No travelling camera, no particles in motion |
| A03 | Use a screen reader on chapter titles | Each title read once, whole |
| A04 | Switch to greyscale | Faults and tags still distinct |
| A05 | Use only the keyboard from story to a fault and back | Possible without a trap |

## Appendix T. CSS foundations

Start from this and grow it. It was not rendered while writing, so check it in step 4.

```css
:root {
  color-scheme: light;
  --ground: #e5ecec; --pane: #f7fafa; --ink: #10272e; --soft: #47616a;
  --hot: #a8401a; --cold: #175f9e; --water: #0a6f6a;
  --fault: #9e0f38; --caution: #7a5200; --deep: #0c2026;
  --s1: 8px; --s2: 16px; --s3: 24px; --s4: 40px; --s5: 56px; --s6: 88px; --s7: 132px;
  --header: 64px; --stopbar: 64px;
}
:root[data-theme="dark"] {
  color-scheme: dark;
  --ground: #0c2026; --pane: #142d34; --ink: #e3eeee; --soft: #9db6bc;
  --hot: #f08a5b; --cold: #6db4f0; --water: #4cc9bf;
  --fault: #ff7a98; --caution: #e8b84b; --deep: #061418;
}
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; background: var(--ground); color: var(--ink);
  font: 400 17px/27px Atkinson, system-ui, sans-serif; }
h1, h2, h3 { font-family: Bricolage, system-ui, sans-serif; text-wrap: balance; }
button, input, select { font: inherit; color: inherit; border-radius: 0; }
:focus-visible { outline: 3px solid var(--cold); outline-offset: 2px; }

.story { position: relative; }
.story-stage { position: sticky; top: 0; height: 100svh; z-index: 0; }
.chapters { position: relative; margin-top: -100svh; z-index: 1; pointer-events: none; }
.chapter { min-height: 140svh; display: flex; align-items: center; padding: var(--s4); }
.chapter > .card { pointer-events: auto; background: var(--pane);
  padding: var(--s4); width: min(38vw, 560px); }
.chapter.right { justify-content: flex-end; }

@media (max-width: 600px) {
  .story-stage { height: 55svh; z-index: 2; }
  .chapters { margin-top: 0; }
  .chapter { min-height: 100svh; align-items: flex-start; padding: var(--s2); }
  .chapter > .card { width: 100%; }
  body { padding-bottom: calc(var(--stopbar) + env(safe-area-inset-bottom)); }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition: none !important; animation: none !important; }
}
```

The existing app uses a `.dark` class and keeps the theme in `localStorage.theme`. Keep that storage key when moving to `data-theme` so returning users keep their choice.

## Appendix U. A working plan

Assume one person with an agent, a few hours a day. Move a row only when its evidence exists.

| Day | Work | Evidence before moving on |
|---|---|---|
| 1 | Step 1, split | Matching screenshots before and after |
| 2 | Step 2, browser controller | Parity output, six passes |
| 3 | Step 2 finished, step 3 | Live address opened on your phone |
| 4 | Step 4, tokens and shell | Contrast list |
| 5 to 6 | Step 5, shared stage | One WebGL context across views |
| 7 to 8 | Step 6, bench and rig | Screenshot set and three fixes |
| 9 | Step 7, runs, hall, about | Scenarios N and H pass |
| 10 | Step 8, story in text | Read aloud by a teammate |
| 11 to 13 | Step 9, camera journey | A recording per chapter |
| 14 | Step 10, borrowed pieces | Licence entries |
| 15 | Step 11, measure and release | Budget numbers printed |

If a step takes twice its share, cut its scope and write down what was cut.

## Appendix V. Scoring a build before you show it

Give each line 0, 1 or 2. Anything scoring 0 is fixed before a demonstration.

| Area | 0 | 1 | 2 |
|---|---|---|---|
| Understanding | Visitor cannot say what it does | Can with help | Explains vapour crossing unprompted |
| Honesty | A claim lacks support | Labels present but easy to miss | Every figure shows its origin |
| Control | Stop hidden somewhere | Visible, awkward | Obvious on every view |
| Stage | Blank or stuttering | Works, looks flat | Clear layers, smooth |
| Phone | Broken layout | Usable | Feels designed for it |
| Access | Keyboard trap | Minor gaps | Scenarios A01 to A05 pass |
| Speed | Blank for over 4 s | Text fast, stage slow | Meets the budgets |
| Code | Views tangled | Split with duplication | Clear seams, tests green |

Ask someone who has not seen the project to score the first two lines. Your own scores on those will be generous.

## Appendix W. Questions the agent will ask, answered in advance

**May I add Tailwind to use a component as written?** No. Convert the classes.

**May I switch to React Three Fiber?** No. The scene code exists in plain Three.js.

**The parity test fails only on a rounding digit. May I raise the tolerance?** Not above 0.011. Find the difference.

**May I smooth the temperature line to look better?** No. Plot samples as they are.

**A reading is missing. May I show the last value?** Only with the stale tag and its age. A missing cold probe shows nothing.

**The hall and bench could share sliders. Shall I connect them?** No. They are separate models and the README says so.

**May I add a yield estimate to the story?** No. None has been measured.

**Can I use an image from one of the reference sites as a placeholder?** No.

**The stage is slow on a phone. May I drop the Stop bar to gain height?** Never. Lower particle count, then pixel ratio, then use posters.

**Should the public site remember a fault after reload?** No. A reload is a fresh simulator. Saved runs remain.

**May I commit the built site to the repository?** No. The host builds it.

## Appendix X. The build steps in detail

Section 16 has the short prompts. Paste the matching block below after the short prompt. Each block gives the order of work, the traps and the evidence to ask for.

### X.1 Split without changing

```
Order of work:
1. Record the starting point: run npm test, npm run build, make test.
   Save the outputs in docs/frontend/step1-before.txt.
2. Take screenshots of bench, rig, runs and hall at 390 and 1440 in
   both themes, with the simulator idle and running.
3. Move the api function to data/server.ts without editing its body.
4. Move polling, history, freshness and send into data/useTelemetry.ts.
   Keep every timing value in Appendix L.
5. Move the header and keyboard handler into app/.
6. Move the bench layout into views/Bench.tsx.
7. Leave main.tsx with the mount call and the lazy imports.
8. Run the checks again and take the same screenshots.

Traps: effects that depend on values captured from the old component;
the keyboard listener registered twice; the focus reference to Stop
lost after it moves; the lazy loader rain imported eagerly by accident.

Evidence: both test outputs, the screenshot pairs, and the line count
of every file in web/src. Then the source label fix as its own commit.
```

### X.2 The browser controller

```
docs/FRONTEND.md Appendix O already contains a controller, a parity
script and a test that passed for six scenarios. Use them. Do not write
your own from the outline in Appendix D.

Order of work:
1. Add tools/parity.py and generate the fixture.
2. Add the test and run it before adding controller.ts, so it fails.
3. Add controller.ts and run it again.
4. Break one constant, show the failure, restore it.
5. Add parity cases for CSV rows and for collected water, then water,
   sound presence and fresh.
6. Add transport.ts from Appendix P and test meta, errors and speed.
7. Add the sample runs by driving the controller in a script, not by
   typing CSV by hand.
8. Add the site build mode and a test that greps the built files.

Traps: two timers in development mode; comparing timestamps; hiding a
real difference with a wider tolerance; a sample run that was edited.

Evidence: test output with the case names, and the fixture size.
```

### X.3 First deployment

```
Order of work:
1. Clone the repository into an empty folder and run the site build.
2. Fix anything that only worked because of local files.
3. Add web/vercel.json.
4. Walk me through the dashboard one screen at a time.
5. After deploy, run scenarios F01 to F05 with me.

Traps: root directory set without access to ../data; wrong Node
version; the server transport built by mistake; a preview link shared
instead of the production address.

Evidence: the build log tail and the live address.
```

### X.4 Tokens and shell

```
Order of work:
1. Add tokens.css from Appendix T and map old variable names to new.
2. Build Button, StopButton, StopBar, Tag, Reading and Header.
3. Replace old markup view by view, one commit each.
4. Run a contrast script over every text and background pair.
5. Delete the old rules that nothing uses.

Traps: the dark class and data-theme both active; old borders left on
panels; Stop losing its focus shortcut; radius left on form controls.

Evidence: contrast table and before and after screenshots.
```

### X.5 The stage

```
Order of work:
1. Create the renderer module with start, stop, resize and dispose.
2. Move rig geometry to it with no visual change.
3. Move the cutaway to it.
4. Add shots as data and the overlay for tuning.
5. Count draw calls, geometries and textures per view and print them.

Traps: LineMaterial resolution not updated; CSS2D layer not resized;
render loop left running on a hidden view; disposal of shared geometry
that another view still uses.

Evidence: one context confirmed in the browser tools, and counts that
return to baseline after ten view changes.
```

### X.6 Bench and rig

```
Order of work:
1. Bench layout with the existing drawing first.
2. Make the cutaway the default and keep the drawing switch.
3. State block and interlocks.
4. The More tabs, with the empty energy state.
5. Phone layout.
6. Rig rail, sheet and layer row.

Traps: the stage height collapsing inside a grid; controls pushed below
the fold at 1366 by 768; inspector covering Stop; labels overlapping.

Evidence: the screenshot set listed in step 6 and your own list of
what still looks weak.
```

### X.7 Runs, hall and about

```
Order of work: runs list, shared time axis, playhead, comparison, hall
single plot, pipe labels, about page text from the README.

Traps: a time axis that differs between the two charts; the comparison
aligned by index instead of elapsed time; hall numbers typed into the
page instead of read from heat.ts.

Evidence: scenarios N01 to N05 and H01 to H04.
```

### X.8 Story in text

```
Order of work: seven sections with final text from Appendix C, numbers
computed from model.ts and heat.ts, links with the query form, posters,
skip link, responsive rules from Appendix F.

Traps: numbers typed by hand; a link that starts a run; headings out of
order; text that depends on the scene to make sense.

Evidence: the page read with styles off, and a screenshot per chapter
on a phone.
```

### X.9 Story in three dimensions

```
Order of work: progress hook, camera rail, chapter 0 and 1, then one
chapter per session following Appendix Q. Keep every effect a pure
function of progress and the clock.

Traps: state accumulated per frame that breaks on reverse scroll;
allocation inside the frame loop; a camera that passes through walls
between shots; particles crossing solid membrane.

Evidence: a recording scrolling down and back up for each chapter, and
median frame time on a real phone.
```

### X.10 Borrowed components

```
Order of work: read each source and licence, convert one component per
commit, follow Appendix K, add THIRD_PARTY entries with the version or
commit copied from.

Traps: Tailwind classes left behind that silently do nothing; animated
text read letter by letter; the cord capturing touch scroll.

Evidence: a keyboard and reduced motion note per component.
```

### X.11 Performance and release

```
Order of work: measure, split chunks, lazy load, check posters, run the
full test catalogue, record the clip, write the README, deploy, verify.

Traps: budgets measured only on a fast laptop; a clip recorded with
sample data that is not marked; a README that describes planned work.

Evidence: the numbers, the test output and the live verification.
```

## Appendix Y. Sketches for the stage and scroll

Not executed while writing. They fix the approach.

```ts
// story/progress.ts
export function useChapterProgress(ref: React.RefObject<HTMLElement>) {
  const value = useRef(0);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const box = ref.current?.getBoundingClientRect();
      if (!box) return;
      const p = (innerHeight / 2 - box.top) / box.height;
      value.current = Math.min(1, Math.max(0, p));
      dispatchEvent(new CustomEvent("stage:dirty"));
    };
    const queue = () => { frame ||= requestAnimationFrame(measure); };
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    measure();
    return () => {
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
      cancelAnimationFrame(frame);
    };
  }, [ref]);
  return value;
}
```

```ts
// stage/camera.ts
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

export function follow(camera: THREE.PerspectiveCamera, target: THREE.Vector3,
                       a: Shot, b: Shot, p: number, dt: number) {
  const t = ease(p);
  goal.fromArray(a.position).lerp(tmp.fromArray(b.position), t);
  aim.fromArray(a.target).lerp(tmp.fromArray(b.target), t);
  const k = 1 - Math.exp(-dt / 0.12);
  camera.position.lerp(goal, k);
  target.lerp(aim, k);
  camera.fov += (THREE.MathUtils.lerp(a.fov, b.fov, t) - camera.fov) * k;
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  return camera.position.distanceTo(goal) > 0.001;
}
```

The return value tells the loop whether another frame is needed, which keeps the stage idle when nothing moves. `goal`, `aim` and `tmp` are module level vectors so nothing is allocated per frame.

Framing left or right is done with `camera.setViewOffset`, which shifts the subject without rotating the camera, so lines stay where the shot intends.

```ts
// tests/e2e sketch with playwright-core
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const external: string[] = [];
page.on("request", (r) => {
  const u = new URL(r.url());
  if (u.origin !== new URL(base).origin || u.pathname.startsWith("/api/"))
    external.push(r.url());
});
await page.goto(base + "#bench");
await page.getByRole("button", { name: "Start" }).click();
await page.getByText("Running, flow confirmed").waitFor();
const box = await page.getByRole("button", { name: "Stop" }).boundingBox();
assert.ok(box && box.y + box.height <= 844);
await page.getByRole("button", { name: "Stop" }).click();
assert.deepEqual(external, []);
```

## Appendix Z. Interview and viva answers

Say these in your own words, and only the parts that are true when you are asked.

**Why did you put a simulator in the browser?** The controller needs a long running process, and a public control surface for hardware is unsafe. A static copy gives visitors the behaviour without either problem.

**What was the hard part of the copy?** Order of operations. Flow pulses are computed from the duty set on the previous tick, the over temperature check runs before validation, and a failed read returns early after switching heat off. A test that replays the same commands through both versions caught the kind of mistake that reading the code would miss.

**What is the weakness of that approach?** Two implementations can drift. The fixture catches drift only in the cases it covers, so each new rule needs a new case.

**Why no framework for the three dimensional scene?** The scene code already existed, was tested, and one renderer shared across views was simple to manage directly.

**How do you keep the story honest?** Numbers are computed from the same functions the bench uses, particles are labelled as modelled, and nothing is shown for water yield.

**What would you do next with more time?** Commission the bench: calibrate the probes, verify flow, measure currents, run the heater-off blank and then the yield experiment.

**What did you not build?** The rendering library, the borrowed components and the fonts. Name them, and name any help you had from coding agents if your course or employer asks.

## Appendix AA. What this document did and did not check

| Item | Status |
|---|---|
| Web build and 17 existing web tests | Run, passed |
| Browser controller against Python, six scenarios | Run, passed |
| Python test suite | Not run |
| Transport, scroll hook, camera and end to end sketches | Not run |
| Vercel and Amplify steps | Not performed; confirm each screen as you go |
| CSS foundations | Not rendered |
| Package versions of borrowed pieces | Read from npm on 23 December 2026 |
| Fancy Components file names | Read from the repository on the same day |
| Visual judgement of the current site | From the committed screenshots, not a live session |
| Performance budgets | Targets, not measurements |

When any row changes, update this table. It is the fastest way for a teammate to know what to trust.

## Appendix AB. A last read before you start

Three habits decide whether this goes well.

Do the dull step first. The split and the browser controller show nothing new on screen, and every later step stands on them.

Ask for evidence every time. A command and its output, a screenshot, a recording. A sentence saying it works is not one of these.

Stop adding when a stranger understands it. The purpose of the site is that someone who has never heard of membrane distillation leaves knowing the question, the idea and the honest state of the work. Once they do, the next improvement is on the bench, with water in it.

## Appendix AC. Art direction chapter by chapter

Each chapter gets one composition, one dominant colour field and one thing to look at. If a chapter has two, cut one.

**Opening.** Ground colour, most of the frame empty. The bench sits low and to the right, taking a little under half the width, with the title large at upper left and aligned to the same left edge as the header name. The only saturated thing is the drop on the resistor. The empty space is what tells the reader this is not a dashboard. On phones the title comes first and the bench sits under the buttons, cropped tight.

**Chapter 1.** The camera is high and the hall reads as a pattern: two calm rows. Racks are the pane colour with ink edges, and only the load fill carries heat colour. Keep the floor grid faint. The text block is on the left. The number 144 is the largest thing in the block, set at the reading size, with its unit and the word Simulated.

**Chapter 2.** A low, close, horizontal composition that follows a line across the screen. Tubes are the drawing: the reader should be able to trace the loop with a finger. Water colour is the field, heat appears only at the block. Text on the right. Nothing else competes with the moving dash.

**Chapter 3.** This is the darkest and most intimate chapter. Switch the whole section to `--deep`, with the membrane pale against it. The change of ground is the signal that the scale has changed. Pores are large enough to count. Water fills the left third, empty gap the right. The text card stays `--pane` so it reads as an annotation laid on the drawing.

**Chapter 4.** Still on deep ground, side view. The frame divides in two: the gap above, the curve below or beside. The slider is the invitation to touch, so give it room and a plain label. The two marked points use heat and cold, the curve uses ink.

**Chapter 5.** Return to the light ground. The plate fills one side like a window after rain. Droplets are drawn with a light edge and a darker lower rim, enough to read as water without glass effects. The three column block below is solid deep colour with no scene behind it. It should feel like the page stopping to speak plainly.

**Chapter 6.** No scene motion. Three flat cards on the ground, equal in size, each with a still image from the real application. The images are screenshots, not renders made for marketing, so what a visitor clicks is what they get.

The sequence light, light, light, deep, deep, light, light gives the page a shape a reader can feel without being told.

## Appendix AD. Phone wireframes

```
Story chapter              Bench                      Rig
+----------------------+   +----------------------+   +----------------------+
| NeuraVapor      menu |   | NeuraVapor      menu |   | NeuraVapor      menu |
+----------------------+   +----------------------+   +----------------------+
|                      |   | Running              |   |                      |
|   stage, 55 svh      |   | flow confirmed       |   |   assembly, 52 svh   |
|                      |   | 54.8 °C     22.0 °C  |   |                      |
+----------------------+   | hot         cold     |   +----------------------+
| Chapter title        |   +----------------------+   | [Pump][Flow][Block]> |
| Two or three short   |   |   stage, 44 svh      |   +----------------------+
| sentences.           |   +----------------------+   | Signal Power Protect |
| Link                 |   | - 55 +      [Start]  |   | Explode ----o------  |
+----------------------+   | Temperature chart    |   +----------------------+
|                      |   | > Why it flows       |   | sheet when selected  |
+----------------------+   +----------------------+   +----------------------+
                           | [       Stop       ] |   | [       Stop       ] |
                           +----------------------+   +----------------------+

Runs                       Hall
+----------------------+   +----------------------+
| Run: sample, clean v |   | Everything simulated |
+----------------------+   +----------------------+
|   replay stage       |   |   hall, 44 svh       |
+----------------------+   +----------------------+
| Play  1x  ---o-----  |   | Loop 33.8 °C         |
| temperatures         |   | plot, both cases     |
| duty strips          |   | Load    ---o---      |
| Compare with      v  |   | Cooling -----o-      |
| Download CSV         |   | Pump  [on] [stopped] |
+----------------------+   +----------------------+
| [       Stop       ] |   | [       Stop       ] |
+----------------------+   +----------------------+
```

The story has no Stop bar unless a run is active, in which case the bar appears so that a visitor who started the bench and scrolled back can still stop it.

## Appendix AE. About page draft

Edit this into your own voice before publishing, and check each sentence against the repository on that day.

**The question.** Data centres move a great deal of heat into water and then give it up to the air. Membrane distillation can use warm water to separate clean water from a feed. We asked what a small version of that would look like, and built a bench plan, a controller and a simulator to study it.

**How it works.** A heated loop sits on one side of a water repelling membrane. Vapour passes through its pores and meets a colder surface, where it condenses. The warmer the feed compared with the cold side, the stronger the push.

**What exists.** A controller that switches a pump, a heater, a cooling module and a fan, with trips for heat, low water, lost flow and failed sensors. A drawing of the membrane cell, an assembly view of the bench, run records with replay, and a model of a small cooling hall. All of it runs in simulation.

**What does not exist yet.** A measured water yield, a measured energy per litre, calibrated sensors and a commissioned bench. The dimensions in the drawings await measurement.

**What we plan to measure.** Yield at five warm side temperatures from 35 to 55 °C, three runs each, with a run without heat to account for condensation from room air. Water weighed, not read from a scale mark. Electrical energy counted for every load, including the cooling module.

**Who made it.** Names and roles, guide and institution, as each person agrees to have them shown.

## Appendix AF. Fields the interface reads

| Field | Type | Shown as | When null or odd |
|---|---|---|---|
| `api_version` | 2 | Not shown | Other values: refuse and say the site is out of date |
| `source` | `sim` or `live` | Tag | Unknown: treat as live and say unknown source |
| `seq` | number | Table view | Unchanged for 5 s: stale |
| `sample_age_s` | number or null | Header age | Null: waiting for first reading |
| `fresh` | boolean | Link state | False: lock Start and setpoint |
| `run_id` | text or null | Title block, Runs | Null: no run open |
| `state` | IDLE, RUNNING, FAULT | State block | Unknown: show raw, lock Start |
| `fault` | text | State block | Empty outside fault |
| `time` | text or null | Table view | Null before first sample |
| `hot`, `cold` | °C or null | Readings | Say which probe has no reading |
| `flow` | L/min or null | Interlocks | Null: no reading |
| `flow_ok` | boolean | State sentence | False while running: heat is held off |
| `water` | raw number or null | Interlocks | Always labelled raw |
| `sound` | raw number or null | Table view only | Never shown as decibels |
| `target` | °C | Setpoint | |
| `duty` | four fractions | Duty bars, stage | Missing key: no bar, not zero |
| `limits` | two numbers | Setpoint range | Missing: disable setpoint |
| `max_hot` | °C | Chart cutoff line | |
| `collected_ml` | number or null | Energy tab | Null: nothing entered |
| `calibrated` | five booleans | Caution lines | False: say not calibrated |

## Appendix AG. Git and daily commands

Start of a session. The expected output is the path ending in `NeuraVapor`.

```sh
cd ~/NeuraVapor
pwd
```

Then make a branch for the step.

```sh
git status
git switch -c frontend/step-2
```

Before a commit, run the checks and read the output.

```sh
make test
make build
```

```sh
cd web
npm test
cd ..
git add -A
git status
git commit -m "Add browser controller with parity test"
git push -u origin frontend/step-2
```

Open a pull request, look at the preview deployment on your phone, then merge. If your clone lives somewhere else, change only the first line. Check `git status` before every `git add -A`, and confirm that no `.env`, log or token file is listed.

## Appendix AH. Part register used by the rig view

Taken from `data/parts.json` in the zip, so the story teaser and inspector use the same words. The last column is that file's warning field: what each part should not be confused with.

| Id | Name | Role | Check | Do not confuse with |
|---|---|---|---|---|
| R01 | Base plate | Holds every part at its measured place | Parts sit flat and dry | A to-scale plan before K13 is done |
| R02 | Water tank | Holds the loop water | Fill line before every run | The collected product water |
| R03 | Level sensor | Watches that the loop has water | Reading rises when dipped | A volume gauge |
| R04 | Pump | Moves water round the loop | Primed, never dry | A metering pump with known flow |
| R05 | Tubing runs | Carries the water | No kinks, no drips | The vapour path |
| R06 | Flow sensor | Confirms water is moving | Arrow matches flow | A precise flow meter at low flow |
| R07 | Water block and resistor assembly | Puts heat into the water | Block warm only with flow | A real server heat load |
| R08 | Hot syringe | Presents hot water to the vapour outlet | Seals at stubs and tip | A membrane contactor |
| R09 | PTFE filter | Stops liquid, passes vapour | Membrane dry on the outlet side | A drinking water filter rating |
| R10 | Cold syringe and Peltier stack | Condenses the vapour | Cold face touches the syringe | A refrigerator with known capacity |
| R11 | Raspberry Pi Zero 2 W | Runs control, safety and the server | Own USB supply | The load power source |
| R12 | Driver boards | Switch the 12 V loads | Sinks not too hot to touch | Lossless switches |
| R13 | ADS1115 module | Reads analog sensors | Address 0x48 appears | A calibrated instrument |
| R14 | Sound sensor | Estimates noise | Responds to a clap | A sound level meter |
| R15 | Power supplies and fuse | Supply the loads | Ratings exceed summed current | A measured power reading |
| R16 | Thermal cutoff | Cuts the heater if software fails | Fitted and continuity checked | The software limit |
| R17 | Signal wiring layer | Carries control and sensor signals. | Verify BCM pin numbers. | A power connection |
| R18 | Power wiring layer | Shows the load supply paths. | Trace the adapter connections. | The low voltage signals |
| R19 | Protection components | Marks proposed protection. | Verify every protection on the bench. | Evidence that protection is fitted |
| R20 | Explode and reset controls | Separates assembly parts for inspection. | Reset before inspecting relative positions. | A measured gap |

Note that each entry lists `docs/SPEC.md` as its source. That is a design document, not a datasheet. Add real datasheet links as you collect them.

## Appendix AI. Words used on the site

| Word | Use it to mean | Do not use it for |
|---|---|---|
| Simulated | Produced by the model of the plant and controller | A real reading |
| Modelled | Calculated from readings by a formula | A measurement |
| Illustration | A picture that carries no data | Anything with a number |
| Sample run | A recording shipped with the site | A visitor's own run |
| Commanded duty | What the controller asks of an output | What the load actually draws |
| Flow confirmed | The sensor reading is at or above the minimum | A measured flow rate that has been calibrated |
| Stale | The last reading is too old to act on | A fault |
| Fault | A latched trip that needs Clear | A warning |
| Yield | Water actually collected and weighed | Vapour drawn on screen |

Use the same word every time. A visitor who sees "simulated" in one place and "demo data" in another will assume they are different things.

## Appendix AJ. When the stage misbehaves

Work through these in order. Change one thing, look, then change the next.

**Blank canvas, no errors.** Check that the canvas has a size. A sticky container with no height gives a canvas of zero pixels and a silent failure. Then check that the camera is outside the geometry and looking at it, that the near and far planes contain the scene, and that a render was actually requested. A renderer that draws only on change will stay blank if nothing marks the first frame as changed.

**Blank canvas with a context warning.** There are probably several contexts alive. Count canvases in the page. The loader rain, an old view that was not disposed and the story stage are the usual three.

**Lines invisible or very thick.** `LineMaterial` needs the drawing buffer resolution. Set it on creation and on every resize, for every line material, including those made after the first resize.

**Labels drift from their parts.** The label layer and the canvas differ in size or offset, or `setViewOffset` was applied to the camera and the layer was sized from the full window. Size both from the same element.

**Smooth on the laptop, slow on the phone.** Print draw calls and pixel ratio first. Then lower the ratio to 1.25, then the particle count, then remove the environment map and contact shadow. If frame time does not move when you lower the ratio, the cost is on the processor side, usually allocation or per particle work inside the frame loop.

**Stutter every few seconds.** That is memory collection. Look for `new THREE.Vector3`, array spreads or string building inside the frame loop.

**Colours differ from the panels.** Check the output colour space and tone mapping. Instrument views should use no tone mapping, so a token colour on a flat material matches the same token in CSS. Story shots that use an environment map may differ slightly, which is acceptable for water and metal and not for status colours.

**Scroll feels heavy.** Something is doing layout work on every scroll event. Read the chapter rectangle once per animation frame, never write styles that force layout in the same pass, and keep the listener passive.

**Camera jumps at a chapter boundary.** Two chapters disagree about the shot at the join. The end shot of one must be the start shot of the next, taken from the same object in `shots.ts`.

**Reverse scroll looks different.** Some value accumulates. Make it a function of progress, or of progress and the clock, with no memory.

**Works in development, broken when built.** Check dynamic import paths, font paths and any code that relies on development mode running effects twice. Run `npx vite preview` against the site build before every deploy.

## Appendix AK. The one page to keep beside you

```
ORDER     split -> browser sim + parity -> deploy -> tokens -> stage
          -> bench/rig -> runs/hall/about -> story text -> story 3D
          -> borrowed pieces -> measure + release

NEVER     public control of real hardware
          a number without its origin
          a yield figure
          Stop out of sight
          code from a paid or unlicensed component

ALWAYS    ask for output as evidence
          test reverse scroll, reduced motion, WebGL off
          try it on a real phone
          write down what was cut

GATE      parity test green before any public deploy
          live site verified before any redesign
```