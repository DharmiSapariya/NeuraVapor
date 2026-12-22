# NeuraVapour master specification: Dewline, technical edition

One file. It holds the audit, the visual language, everything to collect, every element and where it goes, the physics, the data contract, the safety work, the tests, and the prompts to build it. It replaces the earlier `DESIGN.md` and `MASTER_PROMPT.md`.

## Part 0. How to use this file

Save it as `docs/SPEC.md` in the repository. Give your coding agent the prompt in Part 12, one step at a time. Every element has an identifier (for example `M07`). Use the identifiers in commit messages, file names and reviews, so that "M07 is wrong" means one thing to everyone.

The direction is engineering drawing and bench instrument, not product advertising. The test for every visual decision is: **can a person read a fact from it?** If an effect carries no fact, it does not ship.

Parts 1 to 13 are the core. Parts 14 to 29 are reference: state matrix, copy, tests, troubleshooting, commissioning, demo, glossary, drawing schedule, net list, part register, labels, API, interaction rules, checklists and review guide.

Core parts:

1. Audit of the current repository
2. Technical visual language
3. What to collect before writing code
4. The rendering engine
5. Element catalogue: membrane section
6. Element catalogue: rig assembly and electronics
7. Element catalogue: instruments, plots and interface
8. Element catalogue: hall context
9. View layouts and placement
10. Physics, numbers and data contract
11. Architecture, safety, tests and repository
12. Build prompts
13. Review, risks and viva


## Part 1. What is actually in the repository today


Read this before anything else. The README describes a larger project than the code contains. This was checked by listing the archive and running the controller in simulation.

### 1.1 What exists and works

- `md_chamber_control.py`: a controller with three states (`IDLE`, `RUNNING`, `FAULT`), four outputs, over-temperature, low water, no flow and sensor failure trips, CSV logging, a Flask server, and one embedded HTML page at `/`.
- API endpoints: `GET /api/status`, `POST /api/start`, `/api/stop`, `/api/clear`, `/api/setpoint`.
- `config.py`, eight bench scripts in `scripts/`, `deploy/`, four short documents in `docs/`, three diagram PNGs.
- In simulation, Start works and `/api/status` returns temperatures, flow, duty and state.

### 1.2 What the README claims but the archive does not contain

| Claimed | Found |
|---|---|
| `dashboard.html`, `twin.html`, `facility.html`, `loader.html` | Missing. `/dashboard`, `/twin` and `/facility` return 404 |
| `projection.py` and `/api/projection` | Missing, 404 |
| `assets/` (theme, fonts) and `vendor/` (Three.js) | Missing |
| `PRIMING` and `READY` states, `/api/prime` | Not implemented |
| Bench mode (`MD_BENCH`) | Not implemented |
| Noise-adaptive control, auto and manual modes, `/api/mode`, `/api/manual` | Not implemented |
| Collected water counter, `/api/collected` | Not implemented |
| `fresh`, `sample_age_s`, `sensor_valid`, `calibration` fields | Not implemented |
| `DUTY_MIN`, `DUTY_MAX`, `NOISE_*`, `SENSOR_CALIBRATED` config | Not implemented |

Either the archive is an old copy or the README was written ahead of the code. Find out which before building. If a newer copy exists, use it and re-run this audit. If not, this document treats every item in the table as **to be built**, and the README must not say it works until a test proves it.

### 1.3 Other problems to fix

- `driver1_test.py` and `driver2_test.py` switch the Peltier and the resistor fully on and off every second. The testing guide says to run them with 12 V off, but nothing in the script enforces that. Add a typed confirmation and a timeout.
- The documents disagree on parts: a single 10 ohm resistor versus a "resistor bank", a Pi Zero 2 W versus a Pi 3 B+, a 3 A adapter versus a 12 V 5 A adapter. Pick the bench as it is today.
- `docs/SETUP.md` contains a personal user name and a placeholder repository URL.
- `docs/diagrams/tghd.txt` is a stray file.
- There is no licence, no test suite and no requirements file.
- The bench moves vapour from a hot syringe, through a PTFE filter, to a separate cold surface. That is closer to a gap or vapour-transfer configuration than direct contact membrane distillation, where the membrane touches both liquids. Ask your guide which name to use before a viva. This document says "membrane distillation" without a subtype.
- Water yield has not been measured. Flow and level sensors are not yet trustworthy.

## Part 2. Technical visual language

This part overrides any softer or more decorative idea in earlier drafts. No glass shine, no bloom, no floating particles for atmosphere, no gradient backdrops.

### 2.1 The drawing is the interface

The scene is drawn like a sectioned assembly drawing that happens to be alive. Solid parts are flat shaded in two or three tones, outlined by crisp edges, hatched where cut, dimensioned where size matters, and labelled by leader lines that end on the part. Motion is reserved for matter and signals that are actually moving.

### 2.2 Line system

Line weight is the hierarchy. All lines use `LineSegments2` with `LineMaterial`, because native WebGL lines are one pixel wide on most devices.

| Code | Width (CSS px) | Pattern | Use |
|---|---|---|---|
| L1 | 2.5 | Solid | Section outlines, cut faces |
| L2 | 1.5 | Solid | Visible part edges |
| L3 | 1.0 | Solid | Dimension lines, leaders, grid majors |
| L4 | 1.0 | Dashed 6/4 | Hidden edges |
| L5 | 1.0 | Chain 12/3/2/3 | Centre lines and symmetry axes |
| L6 | 0.75 | Solid, 30 percent opacity | Grid minors |

`LineMaterial.resolution` is updated on every resize. Forgetting this is the most common cause of lines that are too thick or invisible.

### 2.3 Hatching

Cut faces carry hatching drawn in a fragment shader in screen space, so the spacing stays constant at any zoom. Spacing 7 px, width 1 px. The angle and pattern name the material:

| Material | Hatch |
|---|---|
| Metal (heat sink, water block, plate) | 45 degrees, single |
| Polymer (syringe, tubing) | 135 degrees, alternating solid and dashed |
| Membrane (PTFE) | Stipple on a 5 px lattice |
| Ceramic (Peltier faces) | 45 and 135 degrees crossed |
| Liquid | Horizontal short dashes, only when the liquid is still |

The legend (element U18) shows each pattern beside its name. Once a pattern means a material, it never means anything else.

### 2.4 Shading

Use `MeshBasicMaterial` with a small custom patch that picks one of three tones from the angle between the face normal and a fixed light direction: lit, side and shade. No specular highlight, no environment map, no shadow. This is faster than physical shading, reads identically on every device, and keeps on-screen colour equal to the CSS token.

### 2.5 Colour

Light theme is a drafting sheet in cool grey. Dark theme is a blueprint-like deep water-slate. The tokens:

| Token | Light | Dark | Meaning |
|---|---|---|---|
| `--ground` | `#E5ECEC` | `#0C2026` | Sheet |
| `--pane` | `#F7FAFA` | `#142D34` | Panel and part face |
| `--ink` | `#10272E` | `#E3EEEE` | Edges and text |
| `--ink-soft` | `#47616A` | `#9DB6BC` | Dimensions, secondary |
| `--hot` | `#A8401A` | `#F08A5B` | Heat, warm water |
| `--cold` | `#175F9E` | `#6DB4F0` | Cold surfaces |
| `--water` | `#0A6F6A` | `#4CC9BF` | Liquid flow, healthy |
| `--fault` | `#9E0F38` | `#FF7A98` | Fault and Stop |
| `--caution` | `#7A5200` | `#E8B84B` | Stale, uncalibrated, estimated |

Every one of these is at least 5 to 1 against its own `--ground`. Electrical wiring in the rig view also uses a line pattern per function, so colour is never the only cue.

### 2.6 Typography

Bricolage Grotesque for view titles and the two large temperatures. Atkinson Hyperlegible Next for everything else, including drawing labels. Drawing labels are 13 px, weight 500, sentence case. Numbers are tabular. No capital-only lettering, even though drafting tradition uses it, because it reads poorly on a phone.

### 2.7 What technical does not mean

It does not mean fake data panels, scrolling hexadecimal, radar sweeps, scan lines, glowing grids or decorative crosshairs. Each of those suggests information that does not exist. A real dimension line with a real value is technical. A random number in a corner is costume.

## Part 3. What to collect before writing code

Collect these in a folder `docs/reference/`. Half a day of collecting saves a week of guessing.

### 3.1 Measure the bench

Use calipers and write millimetres. The drawing is built from these numbers. Until a value is measured, the part is labelled "not to scale".

| Id | Item | Measurements to take |
|---|---|---|
| K01 | Hot syringe | Barrel outer and inner diameter, length, stub positions, stub diameter |
| K02 | Cold syringe | Same, plus contact length on the Peltier face |
| K03 | PTFE filter | Body diameter and thickness, membrane diameter, pore size from the packet |
| K04 | Water block | Length, width, height, port spacing |
| K05 | Heat sink on resistor | Base size, fin count, fin height and thickness |
| K06 | Resistor | Body size, printed value, measured resistance with a multimeter |
| K07 | Peltier module | Side length, thickness, printed part number |
| K08 | Hot-side sink and fan | Fin count, fan diameter, blade count |
| K09 | Pump | Body size, inlet and outlet positions |
| K10 | Flow sensor | Body size, arrow direction, thread size |
| K11 | Tubing | Inner and outer diameter, length of each run |
| K12 | Tank | Inner dimensions, fill line |
| K13 | Layout | A top view with every part's centre position from one corner |

### 3.2 Photographs

Take a top view from directly above, a front view at bench height, a close-up of each part with a ruler in frame, and a close-up of the wiring at both drivers. These are references for drawing and go in the README as proof that the rig exists. Check that no token, password, address or face is visible.

### 3.3 Datasheets and sources

Save the PDF or a link with the access date for: DS18B20 (accuracy and the 85 °C power-on value), YF-S201 (pulse factor and minimum flow), ADS1115 (address and ranges), the L298 variant you actually have (current rating and voltage drop), the Peltier part number, the Raspberry Pi Zero 2 W pinout, the PTFE filter specification. Cite these in `docs/SOURCES.md`.

### 3.4 Electrical measurements

Supply voltage under load, voltage across each load while driven, Peltier current at 10, 20 and 30 percent duty with its sink and fan running, resistor current, fan current, pump current. Record the meter used. These feed the power budget plot (element I09).

### 3.5 Software to collect

| Package | Version | Use |
|---|---|---|
| `three` | 0.187.0 | Engine |
| `react`, `react-dom` | 18.3.1 | UI |
| `@react-three/fiber` | 8.18.0 | Scene in React |
| `@react-three/drei` | 9.122.0 | `OrbitControls`, `Instances`, `Html` if needed |
| `zustand` | Current 5.x, at least 14 days old | Store |
| `@fontsource/bricolage-grotesque`, `@fontsource/atkinson-hyperlegible-next` | Current 5.x, at least 14 days old | Offline fonts |
| Vite, TypeScript 5.x, Vitest, Playwright | At least 14 days old, pinned | Build and test |

Three.js addons, all confirmed present in 0.187.0 under `examples/jsm`:

| Addon | Used by |
|---|---|
| `lines/LineSegments2`, `lines/LineMaterial`, `lines/LineSegmentsGeometry`, `lines/Line2` | All drawing lines |
| `renderers/CSS2DRenderer` | Leader labels and dimensions |
| `controls/OrbitControls` | Rig and hall views |
| `helpers/ViewHelper` | Axis triad on the rig view |
| `utils/BufferGeometryUtils` | Merging static geometry |
| `geometries/RoundedBoxGeometry` | Module housings |
| `math/SimplexNoise` | Vapour path perturbation |
| `postprocessing/EffectComposer`, `OutlinePass`, `SMAAPass`, `OutputPass` | Selection outline on the High tier only |
| `misc/GPUComputationRenderer` | Not used at 1,200 tracers. Listed so nobody adds it without reason |
| `exporters/GLTFExporter` | Developer command to export the rig model for reports |

No downloaded 3D models. Every part is generated from the measurements, which keeps the repository small and the licences clean.

### 3.6 ThreeUI: what to take and what to leave

The Community package `@designcodeio/threeui` 1.2.0 is MIT licensed. Pro components are a paid product and are not used. The package was unpacked and inspected for this specification.

| Component | Finding | Decision |
|---|---|---|
| `CondensationBackground` | Self-contained canvas renderer with `speed`, `dropAmount`, `opacity` | Use once, on the loading screen (U16) |
| `LiquidFormBackground` | Raymarched chrome blob, up to 70 steps per pixel | Leave out. It is decoration |
| `DiagnosticsPanel`, `TopoField`, `ConnectivityGraph`, `InterfaceLines`, `WireframeForms` | Built from embedded HTML pages that load scripts from public CDNs, some also remote images | Leave out of the product. They break offline use. Study their line work only |
| `PerformanceGauges` | Embedded page using a Tailwind CDN and an icon CDN | Leave out. Draw gauges in SVG (I05) |
| `UplinkLoader` | Requests Google Fonts | Leave out |

So ThreeUI contributes one shipped element and several references for line quality. The technical character comes from this project's own drawing code. That is also the stronger story in a viva: you can explain every line.

### 3.7 Icons

Draw the dozen needed icons as inline SVG on a 24 unit grid with 1.5 unit strokes: stop, start, clear, explode, section, wiring, reset view, table, theme, download, lock, warning. No icon font and no icon CDN.

## Part 4. The rendering engine

### 4.1 One canvas, several scenes

One `WebGLRenderer` lives for the whole session. Views swap scenes and cameras. This avoids context loss on phones and repeated shader compilation. `antialias: true`, `alpha: true`, `powerPreference: "high-performance"`, pixel ratio capped at 1.75, `localClippingEnabled: true`, `stencil: true`.

### 4.2 Cameras

The membrane section uses an `OrthographicCamera` looking along the negative z axis, so parallel lines stay parallel and dimensions can be read. A "Tilt" control rotates it up to 20 degrees for depth. The rig view uses the same orthographic camera type in an isometric pose (azimuth 45 degrees, elevation 35.26 degrees) with an optional perspective toggle. The hall uses perspective.

### 4.3 Part factory

Every part is created by one function that returns a group with a fixed shape:

```ts
type Part = {
  id: string;                 // "M07"
  group: THREE.Group;
  faces: THREE.Mesh;          // three-tone material
  edges: LineSegments2;       // from EdgesGeometry, threshold 25 degrees
  hidden?: LineSegments2;     // dashed
  anchors: Record<string, THREE.Vector3>;
  update(t: Telemetry, dt: number): void;
  dispose(): void;
};
```

A part never reads the network or the store. The scene passes it telemetry. This makes each part testable alone, and a developer route `#parts` renders any part by identifier for review.

### 4.4 Section cuts

The section is a clipping plane. Capped faces are produced with the stencil buffer method: draw back faces incrementing, front faces decrementing, then draw a plane quad with the hatch material where the stencil is non zero. One cap pass per material family keeps the draw call count low. The cut position is a slider from the front of the assembly to its centre line.

### 4.5 Labels and leaders

Labels are DOM elements managed by `CSS2DRenderer`, so text is crisp, selectable and readable by assistive technology. A leader is an L3 line from the part anchor to an elbow, then horizontal to the label. Labels are laid out in two columns, left and right of the drawing, sorted by anchor height, then pushed apart to a minimum gap of 28 px. Leaders are never allowed to cross: after sorting, swap any crossing pair. On phones only the selected part and the two temperatures are labelled.

### 4.6 Dimensions

A dimension is two extension lines, a dimension line with 7 px arrowheads, and a value. The value comes from the measurement file `rig.dimensions.json`. If a key is missing, the dimension is not drawn. There are no placeholder millimetres.

### 4.7 Picking

A `Raycaster` tests simplified invisible proxy boxes, not detailed meshes. Pointer movement is throttled to one test per frame. Tap targets are inflated to at least 48 px in screen space. The parts list offers the same selection by keyboard.

### 4.8 Frame policy

Render only when something changed: telemetry, pointer, camera, or active motion. An idle bench draws zero frames per second. This saves battery and makes stillness honest.

### 4.9 Time

Simulation time uses a fixed step of 1/60 s with an accumulator limited to four steps per frame. Randomness comes from `mulberry32` seeded by the FNV-1a hash of the run id. `Math.random` is banned in scene code by a lint rule.


## Part 5. Element catalogue: membrane section

This is the main view. Coordinates are diagram units: the drawing is 8 wide, 4.5 tall and 2.4 deep, membrane at x = 0, warm side negative, cold side positive. Each entry says where it goes, what to collect, how to build it, what drives it, and how to know it is finished.

```
      x=-4        -2.1          -0.11 0 0.11        1.6          3.2       4
       |            |               | | |             |             |        |
 y=2.2 |  [hot T]   |               |#|#|             |             | [cold] |
       |      +-----+-------+       |#|#|                        +--+--+     |
       |      | warm water  |  . -> |:|:| -> .  o   O            |plate|[TEC]|[fin][fan]
       |      |  ~~~~~~~    |       |#|#|                        +--+--+     |
y=-1.6 |      +----[R]------+       |#|#|              \_trough_/             |
 y=-2.2|          flow                 dP                                    |
```

### M01 Datum grid

**Placement.** Behind everything at z = -1.4, covering the full frame.
**Collect.** Nothing.
**Build.** L6 minor lines every 0.25 units, L3 majors every 1 unit, drawn as one `LineSegments2` object. A small zero mark where the membrane centre line meets the baseline.
**Data.** None.
**Behaviour.** Static. Fades to 50 percent when a part is selected. Hidden on the Low tier.
**Done when.** It is visible enough to judge alignment and faint enough that nobody comments on it. It never passes through a label.

### M02 Section frame and title block

**Placement.** A rectangle inset 0.1 units from the drawing limits, with a title block in the lower right corner.
**Collect.** Project name, team, drawing date, run id.
**Build.** L2 rectangle. The title block is DOM text: "Membrane cell, section A-A", run id, source (live or simulated), and "Not to scale".
**Data.** `run_id`, `source`.
**Behaviour.** The source field changes the whole block's border to `--caution` when the data is simulated, so a screenshot can never be mistaken for a real run.
**Done when.** A screenshot with no other context tells the viewer whether it was simulated.

### M03 Warm reservoir walls

**Placement.** x from -3.8 to -0.11, y from -1.6 to 1.6, depth 2.0. The membrane closes its right side. Represents the hot syringe in section.
**Collect.** K01 dimensions, to set the wall thickness ratio and stub positions.
**Build.** Two extruded profiles forming a cut tube, plus the two stub openings. L1 on the cut outline, polymer hatch on cut walls, L4 for the hidden rear edge.
**Data.** None for geometry.
**Behaviour.** Static. On selection shows inner diameter and length dimensions.
**Done when.** The stubs visibly enter the liquid volume and the direction of entry and exit matches the real syringe.

### M04 Warm water volume

**Placement.** Inside M03, filled to y = 1.3.
**Collect.** Nothing beyond M03.
**Build.** A box with a flat two-tone shader. Colour interpolates from `--cold` at 20 °C to `--hot` at 60 °C in linear space. No transparency effects beyond 80 percent opacity.
**Data.** `hot`.
**Behaviour.** Colour changes immediately with each sample. When `hot` is null the volume is empty outline with the text "No reading". The level does not move with the level sensor, because that sensor measures the tank, not this syringe.
**Done when.** 20 °C and 60 °C produce exactly the two token colours, checked by reading pixels in a test.

### M05 Liquid surface line

**Placement.** Top of M04.
**Build.** One `Line2` polyline of 64 points. Displacement is two sines with amplitude 0.025 and 0.018 units multiplied by the flow factor, where the flow factor is `clamp(flow / 2.5, 0, 1)`.
**Data.** `flow`.
**Behaviour.** Perfectly flat when flow is zero. This is deliberate: a flat line with the pump duty at 80 percent is how an operator notices a dead flow sensor or a dry loop.
**Done when.** Setting flow to zero in the simulator freezes the line within one sample.

### M06 Flow streamlines

**Placement.** Five paths inside M04, from the inlet stub, along the floor, up past the membrane face, and out of the outlet stub.
**Collect.** Stub positions from K01.
**Build.** `CatmullRomCurve3` paths drawn as dashed `Line2` with animated `dashOffset`. One arrowhead cone at the midpoint of each path.
**Data.** `flow`, `flow_ok`.
**Behaviour.** Dash speed is `flow * 0.4` units per second. These are schematic directions, not a flow simulation, and the legend says "Flow path, schematic". When `flow_ok` is false the dashes stop and turn `--caution`.
**Done when.** Arrow directions match the real water path: pump, flow sensor, block, syringe, pump.

### M07 Heating resistor

**Placement.** Below the reservoir at x = -2.1, y = -2.0.
**Collect.** K06 size and measured resistance.
**Build.** Extruded body with two leads. Inside, a zigzag L2 line representing the element. The zigzag colour mixes from `--ink-soft` to `--hot` by duty.
**Data.** `duty.heater`.
**Behaviour.** Beside it a small PWM inset (I07 miniature) shows one period with the on fraction filled. Selection shows resistance, supply, and computed power from element I09.
**Done when.** Duty 0.6 fills exactly 60 percent of the inset period.

### M08 Heat sink and water block

**Placement.** Between M07 and M03.
**Collect.** K04 and K05.
**Build.** Fins are instanced thin boxes with the real count. The block has a visible internal channel in section, hatched as metal around it.
**Data.** `hot`, because the hot probe sits on the water block.
**Behaviour.** A probe marker (M19) is attached here, not floating in the syringe. This matters: the reading is the block temperature, and the drawing must say where it is taken.
**Done when.** Nobody can read the hot temperature as a membrane surface temperature.

### M09 Heat path arrows

**Placement.** From resistor through sink and block into the water.
**Build.** Three short curved `Line2` arrows in `--hot` with widening heads.
**Data.** `duty.heater`.
**Behaviour.** Shown only when heater duty is above zero. Line width scales from 1 to 2.5 px with duty. No animated particles of heat.
**Done when.** They vanish immediately on Stop or Fault.

### M10 Membrane frame

**Placement.** x from -0.11 to 0.11, y from -1.4 to 1.3, the boundary of the warm water.
**Collect.** K03 membrane diameter and thickness.
**Build.** Two clamp rings at top and bottom with bolt centre lines (L5), and the membrane slab between them.
**Data.** None.
**Behaviour.** Selection opens the pore inset M12.
**Done when.** The warm water touches the membrane face exactly, with no gap and no overlap.

### M11 Pore array

**Placement.** Through M10.
**Collect.** Pore size from the filter packet, for the label only.
**Build.** A regular lattice of 12 rows visible in section, each pore a gap in the stippled slab with L2 edges. Real pores are far smaller than can be drawn, so the label says "Pores enlarged. Nominal size" followed by the packet value.
**Data.** None.
**Behaviour.** Static. These positions are the only places tracers may cross.
**Done when.** No tracer ever passes through solid stipple. A test asserts it.

### M12 Pore detail inset

**Placement.** A circle of radius 0.9 units, leader from the membrane, placed upper centre right.
**Collect.** Contact angle of PTFE with water from a cited source, only if you want it printed.
**Build.** A magnified drawing: liquid meniscus bulging slightly into a pore mouth without entering, vapour dots passing through. Labelled "Liquid held out, vapour passes".
**Data.** Animates only when tracers are emitting.
**Behaviour.** This is the element that teaches the physics. It opens automatically once on a first visit and can be closed.
**Done when.** A person who does not know membrane distillation can say why liquid stays on the left after looking at it for ten seconds. Test this.

### M13 Vapour tracers

**Placement.** From the warm face, through M11, across the gap, to M17.
**Collect.** Nothing.
**Build.** One `Points` object of up to 1,200, square sprites drawn as small open circles 3 px wide, so they read as symbols and not as mist. State in `Float32Array` buffers. Phases: approach (0.3 to 0.9 s), cross a pore (0.2 s), drift with curl noise amplitude 0.2, settle on the plate.
**Data.** `hot`, `cold`, `state`, `flow_ok`. Rate is `180 * clamp(dp / 17.54, 0, 1)` per second.
**Behaviour.** Zero when idle, faulted, stale, flow unconfirmed, or the cold probe is missing. The legend reads "Vapour tracers: modelled from temperatures, not measured yield".
**Done when.** All five zero conditions pass unit tests.

### M14 Trail option

**Placement.** Over M13.
**Build.** A toggle that draws the last 0.6 s of 40 sampled tracers as fading L3 polylines, turning motion into streamlines that survive a screenshot.
**Data.** Same as M13.
**Behaviour.** Off by default. Always on when reduced motion is requested, computed once and static.
**Done when.** A still image with trails shows direction without arrows.

### M15 Vapour gap dimension

**Placement.** Between the membrane right face and the cold plate, at y = -1.8.
**Collect.** The measured distance on the bench, from K13.
**Build.** A dimension (4.6) with value in millimetres.
**Data.** None.
**Behaviour.** Omitted if not measured.
**Done when.** It matches the bench within a millimetre.

### M16 Pressure difference bracket

**Placement.** Above the gap, spanning both faces.
**Build.** An L3 bracket with two values at its ends, saturation pressure at the warm and cold temperatures, and the difference in the middle.
**Data.** `hot`, `cold`.
**Behaviour.** Marked "Modelled". Hovering opens the curve plot I04 with both points marked.
**Done when.** At 55 °C and 22 °C it reads 15.70, 2.63 and 13.07 kPa.

### M17 Condensing surface

**Placement.** x = 3.2, the cold syringe wall resting on the plate.
**Collect.** K02.
**Build.** A sectioned cylinder wall, polymer hatch, with the Peltier face behind it.
**Data.** `cold` for tint, at 40 percent strength.
**Behaviour.** With no cold probe it is hatched in `--caution` with the label "No cold probe".
**Done when.** It is clearly a separate surface from the membrane, matching the real vapour-gap arrangement.

### M18 Droplets

**Placement.** On the left face of M17, up to 160 sites by Poisson disc sampling with 0.16 minimum spacing.
**Build.** Instanced hemispheres with L2 circular outlines, flat shaded. Radius `0.012 * cbrt(mass)`. Merge when edges touch. Detach at 0.09, fall at 4 units per second squared.
**Data.** Mass arrives only from settling tracers.
**Behaviour.** Labelled "Droplets are illustrative". They freeze on fault and stale. They never alter the trough level.
**Done when.** The same run id produces the same droplet pattern on two devices.

### M19 Temperature probes

**Placement.** One on the water block, one on the cold side, drawn as the DS18B20 metal can with a three wire tail.
**Collect.** Actual mounting positions, photographed.
**Build.** Capsule body, three leads with line patterns for power, ground and data.
**Data.** `hot`, `cold`, `calibrated`.
**Behaviour.** Each carries the large reading (U06) on its leader. An uncalibrated probe shows a small "Not calibrated" line.
**Done when.** The leader lands on the probe tip, at every screen size.

### M20 Collection trough

**Placement.** Below M17.
**Build.** Sectioned open box with graduations every 10 mL of entered capacity.
**Data.** `collected_ml`.
**Behaviour.** Empty with the text "Nothing entered yet" when null. The level follows only the number a person typed.
**Done when.** Entering 12 mL moves the level to the 12 mark.

### M21 Peltier module

**Placement.** Right of M17.
**Collect.** K07 and the part number.
**Build.** Two ceramic plates with crossed hatch and, between them, alternating P and N pellets joined by copper straps in series. Eight pellets are enough to show the construction, and the label says "Schematic".
**Data.** `duty.peltier`.
**Behaviour.** When duty is above zero a thin current path traces the series connection, and a heat arrow points from cold face to hot face. The duty cap appears as a label: "Limited to 30 percent until current is measured".
**Done when.** Heat flows away from the condensing surface, never toward it.

### M22 Hot-side sink and fan

**Placement.** Right of M21.
**Collect.** K08.
**Build.** Instanced fins and a fan with the real blade count, drawn face-on in a small inset so rotation is visible in section view.
**Data.** `duty.fan`.
**Behaviour.** Visual rotation rate is `duty * 2` revolutions per second, far slower than reality, and never labelled as speed. There is no tachometer.
**Done when.** No RPM figure appears anywhere.

### M23 Energy boundary

**Placement.** A chain line rectangle around the cell, crossed by labelled arrows: heater power in, Peltier power in, pump and fan power in, water out, heat rejected.
**Data.** Duties and the measured currents in `power.json`.
**Behaviour.** Toggle "Show energy balance". Values without a measured current are labelled "Estimated" or left out.
**Done when.** It makes visible that the Peltier consumes energy, so nobody presents this as free water.

### M24 Section cut control

**Placement.** A vertical slider at the right edge of the drawing.
**Build.** Moves the clipping plane along z from the front face to the centre.
**Behaviour.** Keyboard operable in 10 steps. Label "Cut depth".
**Done when.** Caps stay hatched at every position with no holes.


## Part 6. Element catalogue: rig assembly and electronics

The rig view is an isometric assembly drawing of the whole bench, with a water layer, a vapour layer, a power layer and a signal layer. Positions come from measurement K13. Until then, use the order below and mark the view "Layout not to scale".

```
 tank --> pump --> flow sensor --> water block --> hot syringe --+
  ^                                  [resistor]         |       |
  +-----------------------------------------------------|-------+
                                                   PTFE filter
                                                        |
                                                  cold syringe
                                                   [ Peltier ]
                                                   [sink + fan]
 ---------------------------------------------------------------
 Pi Zero 2 W -- driver 1 (pump, Peltier) -- driver 2 (resistor, fan)
      |-- ADS1115 (sound A0, level A1)   |-- 1-Wire probes
```

### R01 Base plate

**Placement.** Under everything.
**Collect.** Bench area dimensions from K13.
**Build.** Thin plate with a 50 mm grid etched as L6 lines and an origin triad at the corner used for measuring.
**Data.** None.
**Done when.** Every part sits on it at its measured position and none intersect.

### R02 Water tank

**Placement.** Start of the water loop.
**Collect.** K12, photograph, fill line.
**Build.** Open sectioned box, liquid face with short horizontal hatch, fill line marked.
**Data.** `water` raw value and its threshold.
**Behaviour.** The liquid level is drawn at a fixed height. A side gauge shows the raw sensor number against the threshold 200, with "Raw value, not a volume". Converting raw counts to height is not allowed until calibrated at two or more levels.
**Done when.** A raw value below threshold turns the gauge `--fault` and names the trip.

### R03 Level sensor

**Placement.** Inside the tank.
**Collect.** Depth of insertion.
**Build.** Flat board with the exposed tracks drawn as parallel lines, three leads.
**Data.** `water`, `calibrated.water`.
**Behaviour.** Selection shows wiring: supply 3.3 V, ground, signal to ADS1115 A1, and the commissioning note that it reads low.
**Done when.** The note comes from `status.json`, not from text hard coded in the scene.

### R04 Pump

**Placement.** After the tank.
**Collect.** K09, printed voltage, measured current.
**Build.** Motor cylinder and pump head, inlet and outlet stubs, a flow arrow.
**Data.** `duty.pump`.
**Behaviour.** Selection shows driver 1 channel A, GPIO18, duty limits 40 to 100 percent once implemented.
**Done when.** The arrow agrees with the real outlet.

### R05 Tubing runs

**Placement.** Between all water parts.
**Collect.** K11 and the route from photographs.
**Build.** `TubeGeometry` along Catmull-Rom curves, outline only, with an inner dashed `Line2` as the water.
**Data.** `flow`.
**Behaviour.** Dashes move with flow and stop with no flow. Each run has an id so a troubleshooting step can highlight "the tube between pump and sensor".
**Done when.** The loop is closed and every run connects two named ports.

### R06 Flow sensor

**Placement.** After the pump.
**Collect.** K10, datasheet pulse factor, minimum rated flow.
**Build.** Housing with a section window showing a six blade turbine and the Hall sensor above it. A direction arrow moulded on the body.
**Data.** `flow`, `calibrated.flow`.
**Behaviour.** Turbine rotates at a rate proportional to flow. The label shows pulses per second computed as `flow * 7.5`. At 1.87 L/min that is 14.0 Hz. A note states the rated minimum of about 1 L/min.
**Done when.** With zero pulses the turbine is still, and the commissioning note is visible.

### R07 Water block and resistor assembly

**Placement.** After the flow sensor.
**Build.** Reuse M07 and M08 geometry through the same factory functions. Never model a part twice.
**Data.** `hot`, `duty.heater`.
**Done when.** A change to the block geometry changes both views.

### R08 Hot syringe

**Placement.** After the block, returning to the tank.
**Build.** Full syringe body with in and out stubs, graduations, and the tip leading upward to the filter.
**Data.** `hot` tint.
**Behaviour.** Selection offers "Open section", which jumps to the membrane view.
**Done when.** The return tube is distinct from the vapour tip.

### R09 PTFE filter

**Placement.** On the syringe tip.
**Collect.** K03.
**Build.** Disc housing in two halves with the membrane visible in an exploded state.
**Data.** None.
**Behaviour.** Selection shows nominal pore size and links to inset M12.
**Done when.** The vapour path passes through it and nothing else crosses.

### R10 Cold syringe and Peltier stack

**Placement.** End of the vapour path.
**Build.** Syringe lying on the cold face, then ceramic, pellets, ceramic, sink, fan, exactly in that order. Reuse M21 and M22.
**Data.** `cold`, `duty.peltier`, `duty.fan`.
**Behaviour.** Explode separates the stack along its own axis, which is the one place in this view where a numbered sequence is correct.
**Done when.** The stack order matches the photograph.

### R11 Raspberry Pi Zero 2 W

**Placement.** At the front edge.
**Collect.** Board is 65 by 30 mm. Confirm against the datasheet.
**Build.** Board outline, the 40 pin header as 40 instanced pins, SoC block, USB power inlet. No logos.
**Data.** `sample_age_s` and link state.
**Behaviour.** Used pins are filled and labelled with BCM number and function. Unused pins are outline. Selection opens the pinout plot I08. A second label states "Powered from its own USB charger".
**Done when.** Pins 4, 17, 18, 13, 12, 19, 2 and 3 are on the correct physical positions. A test compares against a pin table.

### R12 Driver boards

**Placement.** Behind the Pi.
**Collect.** Exact module variant and its printed current rating.
**Build.** Board, black finned heat sink, screw terminals labelled OUT1 to OUT4, header labelled ENA, IN1, IN2, IN3, IN4, ENB.
**Data.** `duty` per channel.
**Behaviour.** An active channel outlines its terminals in `--water`. Selection shows the roughly 2 V drop and the 2 A rating with a source.
**Done when.** Driver 1 carries pump and Peltier, driver 2 carries resistor and fan.

### R13 ADS1115 module

**Placement.** Beside the Pi.
**Build.** Small board with ten pads, A0 and A1 wired.
**Data.** `sound`, `water`.
**Behaviour.** Selection shows address 0x48 and both raw values.
**Done when.** No unused analog channel shows a value.

### R14 Sound sensor

**Placement.** Near the pump.
**Build.** Board with microphone can.
**Data.** `sound`, `calibrated.sound`.
**Behaviour.** Shows raw counts. A decibel figure appears only with the word "Uncalibrated" until a comparison with a meter is recorded.
**Done when.** No screen shows a bare dB number.

### R15 Power supplies and fuse

**Placement.** At the back, outside the water area.
**Collect.** Labels of both adapters.
**Build.** Two adapter boxes and an inline fuse drawn as a standard symbol in a clear tube.
**Data.** None. Nothing measures the supply.
**Behaviour.** Selection states which load each supplies.
**Done when.** The drawing shows no live voltage, only nameplate values.

### R16 Thermal cutoff

**Placement.** In series with the resistor, touching the block.
**Collect.** The part once bought, with its trip temperature.
**Build.** Small disc thermostat symbol and body.
**Data.** None.
**Behaviour.** Until fitted it is drawn dashed with the label "Not fitted yet". This keeps a safety gap visible instead of hidden.
**Done when.** It turns solid only when a person sets `fitted: true` in `rig.json` after installing it.

### R17 Signal wiring layer

**Placement.** Toggle "Signals".
**Collect.** Wire colours as built.
**Build.** Orthogonal routes with 90 degree bends, one net per signal, junction dots, hop arcs where nets cross without joining.
**Data.** Pulse markers travel a net only when that signal is active.
**Behaviour.** Hovering a net highlights both ends and prints "GPIO18 to driver 1 ENA".
**Done when.** It can be used to wire the bench from scratch, checked by doing a wire by wire review against the real rig.

### R18 Power wiring layer

**Placement.** Toggle "Power".
**Build.** Heavier lines, solid for 12 V, chain for ground, with the single common ground point drawn as a star.
**Behaviour.** A caption states that the 12 V side never touches GPIO.
**Done when.** Every ground returns to the star point.

### R19 Protection components

**Placement.** On the signal layer.
**Build.** Standard symbols: 4.7 kΩ pull-up on 1-Wire, the flow signal divider from 5 V to 3.3 V, and 10 kΩ pull-downs on each driver enable pin.
**Collect.** Measured values as fitted.
**Behaviour.** Anything not yet fitted is dashed with "Not fitted yet".
**Done when.** The divider output computes to 3.3 V or less from the fitted values.

### R20 Explode and reset controls

**Placement.** Lower left of the view.
**Build.** A slider from 0 to 1 that translates parts along per-part vectors, with centre lines connecting each to its home. "Reset view" restores camera and slider.
**Done when.** At full explode no two parts overlap on a 1440 by 900 screen.


## Part 7. Element catalogue: instruments, plots and interface

These are SVG and DOM, not WebGL. Text and plots stay sharp, printable and accessible, and they keep working if the 3D view fails.

### I01 State machine diagram

**Placement.** Bench view, under the controls.
**Build.** Nodes `IDLE`, `RUNNING`, `FAULT` with labelled edges Start, Stop, Trip, Clear. Add `PRIMING` and `READY` only when the controller has them. The current node is filled.
**Data.** `state`, `fault`.
**Behaviour.** The last transition edge stays thick for 5 s. Nodes are not buttons.
**Done when.** The diagram is generated from the same transition table the Python tests use, exported as JSON.

### I02 Interlock ladder

**Placement.** Beside I01.
**Build.** One rung per condition: water temperature below 65, water level at or above 200, flow at or above 0.2 for heat, sensors answering. Each rung shows current value, limit and a contact symbol open or closed.
**Data.** `hot`, `water`, `flow`, `state`.
**Behaviour.** This is a mirror of the controller, not a second safety system, and says so: "Checks run on the Pi". Strike counters appear only if the API exposes them.
**Done when.** Each trip in the simulator opens exactly the matching rung.

### I03 Temperature strip chart

**Placement.** Full width at the bottom of the bench.
**Build.** 10 minute window, axis 15 to 70 °C, lines for hot, cold and target, a cutoff line at 65. Direct labels at the right end. Gaps over 3 s break the line. Faults are vertical L3 lines with the reason.
**Data.** A ring buffer of 600 samples.
**Behaviour.** A crosshair on hover or arrow keys reads exact values and time.
**Done when.** It never interpolates across missing data.

### I04 Saturation pressure plot

**Placement.** Drawer opened from M16, and a permanent panel on screens above 1400 px.
**Build.** Antoine curve from 10 to 70 °C, pressure axis 0 to 32 kPa, two operating points with drop lines to both axes, and a bracket for the difference.
**Data.** `hot`, `cold`.
**Behaviour.** A probe slider lets a reader ask "what at 40 degrees" without affecting the rig. The probe point is hollow, the real points are solid.
**Done when.** This single plot explains why a hotter warm side gives disproportionately more driving force.

### I05 Duty bars

**Placement.** Controls column.
**Build.** Four horizontal bars with tick marks every 10 percent, the configured limit marked, and the number at the end.
**Data.** `duty`, limits.
**Done when.** The Peltier bar shows its 30 percent ceiling.

### I06 Duty timeline

**Placement.** Runs view, sharing the x axis with I03.
**Build.** Four stacked step charts.
**Data.** CSV columns. The current log has heater and Peltier only, so pump and fan must be added to the logger.
**Done when.** Missing columns are labelled "Not logged in this run".

### I07 PWM waveform inset

**Placement.** On M07, and in the part inspector.
**Build.** Two periods of a 1 kHz square wave, 1 ms per period, on time shaded. Labelled "Commanded waveform, not an oscilloscope reading".
**Data.** `duty`.
**Done when.** The distinction is printed on the element.

### I08 Pinout map

**Placement.** Drawer from R11.
**Build.** Two columns of 20 pins with function names, used pins highlighted.
**Data.** `config.py` pins, exported by the server so the drawing cannot drift.
**Done when.** Changing a pin in config changes the map.

### I09 Power budget

**Placement.** Bench inspector and runs view.
**Build.** Stacked horizontal bar of electrical power per load. With the driver drop, a 10 Ω resistor on a 12 V supply sees about 10 V, so 10 W at full duty and 6 W at 0.6. Other loads use measured currents.
**Data.** Duties and `power.json`.
**Behaviour.** A second line shows the thermal ceiling on yield: heater power divided by the latent heat of water, about 2,370 J per gram. At 6 W that is at most about 9 mL per hour, with no losses at all. Real output will be much lower.
**Done when.** The line is labelled "Upper bound from heater power, not a prediction".

### I10 Link and freshness meter

**Placement.** Header.
**Build.** Text state, age in seconds, and a tick strip of the last 30 polls, each solid for success and open for failure.
**Done when.** Unplugging the network fills the strip with open ticks.

### I11 Raw data table

**Placement.** "Table view" on the bench.
**Build.** Every API field with value, unit, provenance and calibration.
**Done when.** It is complete enough to commission the bench with no 3D.

### I12 Run list and comparison

**Placement.** Runs view.
**Build.** Table of runs with start, duration, peak temperature, end reason, source, collected volume. Select two to overlay.
**Behaviour.** Simulated runs are hatched and cannot be overlaid with real ones.
**Done when.** No chart can mix the two.

### I13 Replay scrubber

**Placement.** Runs view above the plots.
**Build.** Play, pause, speed 1, 10 or 60 times, drag to any time. Drives the membrane scene from the log.
**Behaviour.** A permanent "Replay" banner. Start and Stop still act on the real rig and are kept in the header, separate from playback controls.
**Done when.** The same run replays identically twice.

### U01 Header

**Placement.** Top, fixed.
**Build.** Name, views (Bench, Rig, Runs, Hall), I10, theme switch, Stop.
**Done when.** Nothing ever covers it.

### U02 Stop

**Placement.** Header on desktop, fixed bottom bar on phones, 64 px tall.
**Build.** `--fault` fill, square stop icon and the word Stop. No confirmation.
**Behaviour.** Enabled whenever a token exists, even with stale data. Shows "Stopping", then "Stopped", or the error with "Cut the 12 V supply if the rig is still running".
**Done when.** It is the first control reached by keyboard after the skip link.

### U03 Start

**Placement.** Controls column.
**Behaviour.** Enabled only when data is fresh, state is idle and a token is set. The reason for disabling is written beside it.
**Done when.** Every disabled state has a sentence.

### U04 Clear fault

**Placement.** Replaces Start while faulted.
**Behaviour.** Reason printed above, with the matching check from the troubleshooting table.
**Done when.** Each fault string maps to advice, and unknown strings show the raw text.

### U05 Setpoint

**Placement.** Controls column.
**Build.** Slider 30 to 60, plus and minus 1 °C buttons, and a numeric field.
**Behaviour.** Sends on release, shows the server's clamped value.
**Done when.** The dashed target line in I03 matches the server, not the slider.

### U06 Temperature readings

**Placement.** Anchored to the probes, or stacked above the canvas on phones.
**Build.** 52 px value, unit, name, provenance.
**Done when.** Visible without scrolling on 390 by 844.

### U07 Provenance tag

**Build.** One of Live, Simulated, Modelled, Estimated, Replay, Stale, No signal. Text, with a distinct border pattern each.
**Done when.** It reads correctly in greyscale.

### U08 Token dialog

**Behaviour.** Asks once, keeps the token in `sessionStorage`, has "Forget token". Never put it in a URL or a log.
**Done when.** A screenshot of any view cannot reveal it.

### U09 Part inspector

**Placement.** Right panel on rig and bench, bottom sheet on phones.
**Build.** Name, id, role, wiring, limits, live value, calibration, commissioning note, source link.
**Done when.** Every part id has an entry in `parts.json`. A test fails on a missing one.

### U10 Parts list

**Placement.** Rig view.
**Build.** Grouped as water, vapour, electronics, power. Arrow keys move, Enter selects, the camera follows.
**Done when.** Every part is selectable without a pointer.

### U11 Layer switches

**Build.** Water, Vapour, Power, Signals, Dimensions, Labels. Checkboxes with their line pattern drawn beside each.
**Done when.** Any combination is legible.

### U12 Notices

**Placement.** Directly under the control that caused them.
**Behaviour.** Persist until the cause ends. No auto-dismissing popups.

### U13 Connection lost overlay

**Behaviour.** The scene freezes under a 45 percent ground-colour wash with "Cannot reach the rig" and the time of the last reading. Stop stays enabled.

### U14 No-WebGL drawing

**Build.** A static SVG of the membrane section generated from the same coordinates, with live text.
**Done when.** Disabling WebGL leaves a fully usable bench.

### U15 Keyboard help

**Build.** A dialog listing: S focuses Stop, T table view, L labels, D dimensions, E explode, 0 reset view, question mark opens this.
**Done when.** No shortcut triggers a command to the rig.

### U16 Loading screen

**Build.** `CondensationBackground` from ThreeUI behind the project name and a real progress line naming the stage: fonts, geometry, first reading.
**Behaviour.** Lazy loaded, skipped if the app is ready within 400 ms, static when reduced motion is set, unmounted before the main renderer starts so only one context is live.
**Done when.** No external request appears in the network log.

### U17 Screenshot export

**Build.** Renders the current drawing to PNG with title block, time and source burned in.
**Done when.** An exported image cannot lose its "Simulated" mark.

### U18 Legend

**Placement.** Collapsible, lower left of the bench.
**Build.** Line types, hatches, tracer, droplet and the three honesty sentences.
**Done when.** Nothing in the scene is absent from the legend.

## Part 8. Element catalogue: hall context

Optional, built last, cut first. Everything here is simulated and says so permanently.

### H01 Floor grid and footprint

**Build.** A grid with 600 mm tiles and a hall outline. State that the layout is invented for context.

### H02 Server racks

**Build.** 18 instanced racks in two rows with front and rear marked, L2 edges.
**Data.** Simulated load per rack sets a flat fill in ten steps, not a smooth glow.
**Done when.** One draw call for faces and one for edges.

### H03 Coolant distribution unit

**Build.** Cabinet with a pump symbol and a heat exchanger symbol visible in section.
**Data.** Scenario "pump stopped" stops its flow dashes.

### H04 Heat exchanger and pipework

**Build.** Supply and return pipes in two line patterns with arrows.
**Data.** Simulated temperatures at four tagged points, each marked "Simulated".

### H05 Dry cooler

**Build.** Coil box with fans.
**Data.** Cooling percentage.

### H06 The bench inset

**Build.** The real rig from the R elements, placed at true relative size with a leader and a magnified inset. Its readings keep their real provenance.
**Done when.** The difference in scale is obvious and honest.

### H07 Heat balance plot

**Build.** Loop temperature against time from the three relations in Part 10, with the sliders' effect.
**Done when.** Every constant is listed with a source or the word "assumed".

### H08 Recovery panel

**Behaviour.** Shows "No measured yield yet, so there is nothing to scale up" until a real run with collected volume exists. After that it shows the arithmetic, not just a result, labelled "Estimated".


## Part 9. View layouts and placement

### 9.1 Bench

```
+---------------------------------------------------------------------------------+
| U01 header: NeuraVapour | Bench Rig Runs Hall | I10 link | theme | U02 Stop     |
+-----------------------------------------------------------+---------------------+
| M02 frame                                                 | state sentence      |
|   M01 grid                                                | U05 setpoint        |
|   U06 hot          M12 inset                  U06 cold    | U03 Start / U04     |
|   M03 M04 M05 M06 | M10 M11 | M13 | M17 M18 | M21 M22     | I05 duty bars       |
|   M07 M08 M09       M16 bracket     M15       M20         | I01 state diagram   |
|   U18 legend                               title block    | I02 ladder          |
+-----------------------------------------------------------+---------------------+
| I03 temperature strip chart                               | I09 power budget    |
+-----------------------------------------------------------+---------------------+
```

At 1440 by 900 the drawing is about 960 by 600. Controls are a 360 px column. From 1400 px, I04 takes a fourth panel in the bottom row. From 900 to 1199 px the column moves below the drawing in two sub columns. Below 900 px everything is one column in this order: state sentence, U06 readings, drawing at 38 percent of viewport height, duty bars, setpoint, Start or Clear, interlock ladder, chart, power budget. Stop is fixed at the bottom.

### 9.2 Rig

```
+---------------------------------------------------------------------------------+
| header                                                                  Stop    |
+-------------+-----------------------------------------------------+-------------+
| U10 parts   |  R01 base, R02 to R19, isometric                    | U09         |
| U11 layers  |  leader labels in two columns                       | inspector   |
|             |  R20 explode slider          ViewHelper triad       |             |
+-------------+-----------------------------------------------------+-------------+
```

On phones the canvas fills the width at 56 percent of viewport height, the parts list sits below, and the inspector is a bottom sheet that never covers Stop.

### 9.3 Runs

```
+---------------------------------------------------------------------------------+
| header                                                                  Stop    |
+------------------------+--------------------------------------------------------+
| I12 run list           | I13 replay scrubber                                    |
|                        | I03 full run          (shared time axis)               |
|                        | I06 duty timeline     (shared time axis)               |
|                        | membrane scene, replaying, 40 percent height           |
|                        | collected water entry, CSV download, U17 export        |
+------------------------+--------------------------------------------------------+
```

### 9.4 Hall

The perspective scene H01 to H06 takes two thirds. H07, sliders, scenarios and H08 take one third. A full width band under the header reads "Everything on this view is simulated".

### 9.5 Selection behaviour, everywhere

Selecting a part does four things in the same order: thickens its edges to L1, fades other parts to 30 percent, shows its dimensions, and fills the inspector. Escape undoes all four. The selected id is kept in the address hash, for example `#rig-R06`, so a troubleshooting note can link to a part.

### 9.6 Guided walk

A "Walk the process" button steps through seven stops: heat in (M07), block and probe (M08), warm water (M04), membrane (M12), vapour (M13), condensation (M18), energy balance (M23). Each stop has two sentences of text and highlights its parts. It is a real sequence, so it is numbered. It never starts by itself and never sends a command. This is what you run for an evaluator.

## Part 10. Physics, numbers and data contract

### 10.1 Saturation pressure

```
P_mmHg = 10 ^ (8.07131 - 1730.63 / (233.426 + T))     T in Celsius, 1 to 100
P_kPa  = P_mmHg * 0.133322
```

| T | P kPa |
|---|---|
| 20 | 2.330 |
| 22 | 2.635 |
| 35 | 5.609 |
| 55 | 15.702 |
| 60 | 19.870 |

The scene's reference difference is P(60) minus P(20), 17.54 kPa. Emission is `180 * clamp(dp / 17.54, 0, 1)` tracers per second. Tracer count is not flux. The membrane coefficient is unknown until measured, and the block temperature is higher than the membrane surface temperature.

### 10.2 Worked values to print in the documentation

At 55 °C hot and 22 °C cold the difference is 13.07 kPa. At 35 °C and 22 °C it is 2.97 kPa. A 20 °C rise in the warm side multiplies the driving force by about 4.4. That is the single most useful sentence about why temperature matters here.

Resistor power with about 10 V across 10 Ω is 10 W at full duty and 6 W at 0.6. The current README quotes 14.4 W and 8.6 W, which assumes the full 12 V reaches the resistor and contradicts its own note about the driver drop. Measure the voltage across the resistor and correct whichever is wrong.

Yield ceiling: 6 W for one hour is 21,600 J. Divided by about 2,370 J per gram this is about 9 g of water. At 10 W it is about 15 g. This assumes all heat becomes vapour and all vapour is collected, which will not happen. Any reported yield above the ceiling for the measured power means a measurement error, a leak from the warm side into the cold side, or stored heat being counted.

### 10.3 Energy per litre

`energy_Wh_per_L = total_electrical_Wh / litres_collected`, counting heater, Peltier, pump and fan. Report a second figure for heater only, clearly named, because the heater stands in for waste heat. Never report only the second.

### 10.4 Status response, version 2

```json
{
  "api_version": 2, "source": "sim", "seq": 4182,
  "sample_age_s": 0.4, "fresh": true,
  "run_id": "2026-12-22T10:14:03",
  "state": "RUNNING", "fault": "",
  "time": "2026-12-22T10:21:40",
  "hot": 54.8, "cold": 21.9, "flow": 1.87, "flow_ok": true,
  "water": 800, "sound": 112, "target": 55.0,
  "duty": {"pump": 0.8, "peltier": 0.3, "heater": 0.6, "fan": 1.0},
  "limits": [30.0, 60.0], "max_hot": 65.0,
  "collected_ml": null,
  "calibrated": {"hot": false, "cold": false, "flow": false, "water": false, "sound": false}
}
```

New fields against today's code: `api_version`, `source`, `seq`, `sample_age_s`, `fresh`, `run_id`, `collected_ml`, `calibrated`. `source` is set by the server from `MD_SIMULATE`. Missing readings are `null`, never zero.

New endpoints: `GET /api/runs`, `GET /api/runs/<id>.csv`, `GET /api/meta` (pins, limits, transition table), `POST /api/collected` with `{"ml": 12}` accepting 0 to 1000 finite values, `POST /api/collected/reset`. All need `X-Token`. Run ids are matched against a fixed pattern before a file is opened.

### 10.5 Data files

| File | Content | Who edits |
|---|---|---|
| `rig.dimensions.json` | Measured millimetres by K id | You, with calipers |
| `parts.json` | Id, name, role, wiring, source links | You |
| `rig.json` | Which protections are fitted | You, after fitting |
| `power.json` | Measured currents and voltages with date and meter | You |
| `status.json` | Commissioning notes per sensor | You, dated |
| `transitions.json` | State machine edges | Generated from the controller |

Each file has a JSON schema and CI validates it.

### 10.6 Calibration procedures

**Temperature probes.** Put both in the same stirred cup of water for ten minutes. Record both readings at room temperature and at about 50 °C beside a reference thermometer. Store the offsets with the date.

**Flow.** Run the pump into a measuring jug for 60 s, three times. Count pulses in the same window. Pulses per second divided by litres per minute gives the factor. If no pulses arrive, check supply voltage, divider output and direction, then accept that the flow may be below the sensor's minimum.

**Level.** Record raw counts dry, at a quarter, half and full. Set the threshold between dry and the lowest safe level. Only with all four points may the tank drawing show a height.

**Sound.** Compare with a phone meter at three pump duties. A phone app is a rough reference, so write "approximate" after calibrating.

### 10.7 Experiment protocol

Setpoints 35, 40, 45, 50 and 55 °C. Three runs each, 60 minutes each, in shuffled order. Same starting tank volume and temperature. Record room temperature and humidity. Weigh the collected water on a scale that reads 0.01 g, not by syringe graduations. Run a blank with the heater off to measure any drip or humidity condensation on the cold side, because a cold surface in a humid room collects water from the air. Subtract the blank and report it. Report mean and spread, never a best run.

## Part 11. Architecture, safety, tests and repository


### 11.1 Software architecture

```
neuravapour/
├── controller/
│   ├── __init__.py
│   ├── app.py              Flask routes, static serving
│   ├── control.py          State machine and interlocks
│   ├── hardware.py         RealHW and SimHW
│   ├── logger.py           CSV runs
│   └── config.py
├── web/
│   ├── src/
│   │   ├── main.tsx
│   │   ├── app/            Shell, routing, header
│   │   ├── data/           api.ts, store.ts, types.ts, freshness.ts
│   │   ├── physics/        antoine.ts
│   │   ├── scene/          membrane/, rig/, hall/, params.ts, rng.ts, tokens.ts
│   │   ├── views/          Bench, Rig, Runs, Hall
│   │   ├── ui/             Elements from Part 7
│   │   └── styles/         tokens.css, base.css
│   ├── index.html
│   └── package.json
├── web_dist/               Built files, committed only on release tags
├── scripts/                Bench scripts, each with a guard
├── tests/                  Python tests
├── docs/
├── deploy/
├── Makefile
├── requirements.txt
├── LICENSE
└── README.md
```

Data flow:

```
sensors -> control.tick() -> snapshot (locked) -> GET /api/status
                                                      |
                                               api.ts (1 s poll)
                                                      |
                                        store: latest, history, freshness
                                             /                  \
                                     DOM readings          scene uniforms
```

The scene reads the store through refs inside the frame loop. React does not re-render on each frame.

Build on a laptop with `npm run build`, copy `web_dist/` to the Pi or download it from the release. The Pi needs Python only.

Makefile targets: `make setup`, `make sim` (simulator plus Vite dev server with a proxy to port 8000), `make test`, `make build`, `make deploy PI=user@host`.

### 11.2 Controller and safety work

The interface never adds a safety feature. These belong in the controller and hardware.

1. **Reject bad readings.** Non-finite or out of range values count as sensor failures. Range for water temperatures: 0 to 100 °C. A DS18B20 returning exactly 85.0 right after power up is treated as invalid.
2. **Switch heat off on the first failed read**, not after three. Trip after three.
3. **Watch temperature in every state**, not only while running, and trip if it is at or above the limit.
4. **Reject non-numeric setpoints**, including NaN and infinity, with status 400.
5. **Hardware thermal cutoff.** Add a thermal fuse or thermostat switch in series with the resistor, rated a little above the software limit. Software on a single board is not enough for a heater next to water.
6. **Process watchdog.** Configure systemd `WatchdogSec` and have the control loop notify it. Pull-downs on the driver enable pins keep outputs off while the Pi restarts. Verify this with a multimeter.
7. **Guard the test scripts.** They require typing `12V IS OFF` or an explicit duty and time limit, and always switch off in a `finally` block.
8. **Measure Peltier current** before raising its duty. A TEC1-12706 class part can draw more than an L298 channel is rated for, and PWM does not reduce the peak.
9. **Never expose the Pi to the internet.** Use Tailscale.

Bench mode, priming and noise-adaptive control are features, not safety fixes. Build them only after items 1 to 7, and only if the flow sensor still needs a workaround.

### 11.3 Testing

#### 11.3.1 Python

- State machine transitions, table driven.
- Each trip: over temperature, low water, no flow after grace and three strikes, sensor failure.
- Outputs are all zero after any trip and after Stop.
- Auth: missing, wrong, unset token.
- Setpoint clamping and rejection.
- CSV header and row match.

#### 11.3.2 Web

- `antoine.ts` against the table in Part 10, tolerance 0.01 kPa.
- Freshness logic with a fake clock.
- Seeded random: the same run id gives the same first 100 values.
- Emission is zero for each of: idle, fault, stale, flow not confirmed, cold missing.
- Hall bundle does not import command functions.

#### 11.3.3 End to end (Playwright against the simulator)

- Enter token, press Start, see "Running", see temperature rise, press Stop, see "Idle".
- Stop the server, see "No signal" within 6 s.
- Phone viewport 390 × 844: Stop is visible without scrolling on all four views.
- Screenshots of bench idle, running, fault and stale, in both themes.

#### 11.3.4 On the rig

The existing order in `docs/TESTING.md`, then the planned experiments: yield at 35, 40, 45, 50 and 55 °C, three repeats each, energy per litre, and membrane coefficient fit. Record what you see, including failures. No result goes in the README without its CSV in `docs/data/`.

### 11.4 The repository as a product

#### 11.4.1 README shape

1. Name and one sentence.
2. One real screen recording of the simulator, labelled as simulated, under 6 MB.
3. What works today, in a short table. Honest and dated.
4. Run it in three commands.
5. How it works, with one diagram.
6. Safety, short, with a link.
7. Hardware and wiring links.
8. Results. Until measured: "No yield measured yet."
9. Team, guide, licence, credits.

Write it in your own voice. No emoji headings, no wall of badges, no slogans. Keep it under 150 lines and move detail into `docs/`.

#### 11.4.2 Docs

`SETUP.md`, `WIRING.md`, `TESTING.md`, `REMOTE.md`, `SAFETY.md`, `ARCHITECTURE.md`, `API.md`, `HALL_MODEL.md`, `DECISIONS.md` (one short entry per choice, with the reason).

#### 11.4.3 Hygiene

- MIT `LICENSE`, plus `THIRD_PARTY.md` listing Three.js, ThreeUI Community, React and both fonts with their licences.
- GitHub Actions: Python tests, type check, web tests, build.
- Small commits with plain messages. Never commit `.env`, logs or tokens.
- Tag `v0.1.0` when the simulator path works end to end, `v1.0.0` only after a measured run.
- Fill the team, guide and institution placeholders with real names.

### 11.5 Accessibility and input

- WCAG 2.2 AA for text and controls.
- Every function works by keyboard. Visible focus ring 3 px `--cold`, offset 2 px.
- The canvas has `role="img"` and a label that is rebuilt from data, for example: "Membrane cross-section. Running. Warm water 54.8 degrees, cold surface 21.9 degrees. Vapour crossing."
- A polite live region announces state changes. An assertive one announces faults. Temperatures are not announced on every tick.
- `S` focuses Stop. It does not press it, to avoid accidental input, and Enter or Space then presses.
- Zoom to 200 percent keeps all controls usable.
- A "Table view" switch on the bench replaces the scene with a plain table of every value.

### 11.6 Performance budgets and fallbacks

| Measure | Budget |
|---|---|
| First load JavaScript, compressed | 250 KB excluding the 3D chunk |
| 3D chunk, compressed | 350 KB |
| Total `dist/` | Under 3 MB |
| Frame rate, mid phone | 45 fps or better |
| Draw calls, bench | Under 40 |
| Device pixel ratio | Capped at 1.75 |
| Status poll | 1 s visible, paused when the tab is hidden |

Quality tiers are chosen at start and can step down at run time if the median frame time over 3 s exceeds 24 ms.

| Tier | Tracers | Droplet sites | Grid | Selection outline pass | Section caps |
|---|---|---|---|---|---|
| High | 1,200 | 160 | Full | On | On |
| Medium | 600 | 100 | Full | Off, thicker edges instead | On |
| Low | 250 | 50 | Off | Off | Flat fill |
| None | No WebGL | | | | SVG drawing U14 |

Render on demand when nothing is moving. Dispose geometries and materials on view change. Handle `webglcontextlost` by showing the SVG fallback and offering "Reload the 3D view".

The Pi Zero 2 W never renders anything. It serves static files with long cache headers for hashed assets, and JSON.

### 11.7 Scene file layout

One file per element, named by id, so review comments map directly to code.

```
web/src/scene/
├── core/        renderer.ts, loop.ts, clock.ts, rng.ts, tokens.ts
├── draw/        lines.ts, edges.ts, hatch.ts, tone.ts, caps.ts, dimension.ts, leader.ts
├── membrane/    M01_grid.ts ... M24_cut.ts, index.ts
├── rig/         R01_base.ts ... R20_explode.ts, index.ts
├── hall/        H01_floor.ts ... H06_inset.ts, index.ts
├── sim/         tracers.ts, droplets.ts, poisson.ts, curl.ts
└── params.ts
```

### 11.8 Core code the agent must follow

These sketches fix the approach. They are starting points to be tested, not finished modules.

Edges with real width:

```ts
export function edgeLines(geo: THREE.BufferGeometry, color: THREE.Color, width = 1.5) {
  const e = new THREE.EdgesGeometry(geo, 25);
  const g = new LineSegmentsGeometry().fromEdgesGeometry(e);
  e.dispose();
  const m = new LineMaterial({ color, linewidth: width });
  return new LineSegments2(g, m);
}
```

Screen-space hatch for cut faces:

```glsl
uniform vec3 uInk;
uniform vec3 uFill;
uniform float uAngle;
uniform float uSpacing;
uniform float uDpr;
void main() {
  vec2 p = gl_FragCoord.xy / uDpr;
  float d = p.x * cos(uAngle) + p.y * sin(uAngle);
  float line = 1.0 - step(1.0, mod(d, uSpacing));
  gl_FragColor = vec4(mix(uFill, uInk, line), 1.0);
  #include <colorspace_fragment>
}
```

Three-tone faces:

```glsl
varying vec3 vN;
uniform vec3 uBase;
uniform vec3 uShade;
void main() {
  float l = dot(normalize(vN), normalize(vec3(-0.4, 0.8, 0.45)));
  float t = l > 0.6 ? 0.0 : (l > 0.15 ? 0.5 : 1.0);
  gl_FragColor = vec4(mix(uBase, uShade, t), 1.0);
  #include <colorspace_fragment>
}
```

Label column layout:

```ts
export function spread(labels: { y: number; h: number }[], gap = 28, min = 0, max = 600) {
  labels.sort((a, b) => a.y - b.y);
  let cursor = min;
  for (const l of labels) { l.y = Math.max(l.y, cursor); cursor = l.y + Math.max(l.h, gap); }
  let limit = max;
  for (let i = labels.length - 1; i >= 0; i--) {
    const l = labels[i];
    l.y = Math.min(l.y, limit - l.h); limit = l.y;
  }
  return labels;
}
```

Deterministic randomness:

```ts
export function fnv1a(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
```

### 11.9 Failure walkthroughs

Each of these is an end to end test and a demonstration you can give.

| You do this | Controller | Screen must show |
|---|---|---|
| Block the loop in the simulator | Three low samples after grace, then `FAULT` | M05 flat, M06 dashes stopped, I02 flow rung open, I03 fault marker, U04 advice |
| Stop the Flask process | Nothing, it is gone | U13 within 6 s, scene frozen, Stop still enabled with its fallback sentence |
| Remove `COLD_ID` | Runs, `cold` is null | M17 hatched with "No cold probe", M13 empty, M16 absent |
| Force the sensor read to raise | Heat off at once after the safety fix, fault at three | I02 sensor rung open, probe marked |
| Set level below 200 | `FAULT` | R02 gauge in fault colour |
| Enter a wrong token | 401 | U08 message, all commands disabled |
| Disable WebGL | Unaffected | U14 drawing with live values |
| Switch the OS to reduced motion | Unaffected | Static trails, no loading animation |

The first and fourth need a test hook in `SimHW`. Add hooks only in the simulator class, never in `RealHW`.

### 11.10 Element acceptance matrix

For every element id, the pull request records six answers: does it appear in the right place at 390, 900 and 1440 px; does it read in both themes; does it read in greyscale; does each of its values show provenance; does it behave correctly with null data; is it in the legend or self-explanatory. An element with any "no" is not done. Keep the matrix in `docs/ACCEPTANCE.md` with one row per id.

## Part 12. Build prompts

Paste the standing rules once at the start of a session, then one step prompt. Do not paste several steps together.

### 12.0 Standing rules

```
You are rebuilding the interface of NeuraVapour, a lab-scale membrane
distillation rig on a Raspberry Pi Zero 2 W. docs/SPEC.md is the
specification. Read Parts 1, 2 and 4 now, and the parts each step names.

Trust the code, never the README. Never invent a measurement, a
dimension, a yield or a test result. If you did not run it, say so.
Never weaken an interlock. Do not drive real GPIO: use MD_SIMULATE=1.
Every value on screen carries provenance; missing is never zero.
The style is engineering drawing: edges, hatches, dimensions, leaders.
No bloom, glass, glow, gradients or decorative data.
No remote assets at run time. No ThreeUI Pro source.
Pin exact versions, skipping releases under 14 days old.

For each step: say the plan in five lines at most, build, run the checks,
then report what is wrong or unfinished first, what you ran with its real
output second, what changed third. Commit. Stop and wait.
```

### 12.1 Audit

```
Step 1. Read Part 1. List every file in the repository. Run the
controller with MD_SIMULATE=1 and call every endpoint the README
documents. Write docs/AUDIT.md as a table of claimed, found and evidence
(command and output). Ask me whether a newer codebase exists. Change no
code. When I confirm, tag the commit "original".
```

### 12.2 Restructure

```
Step 2. Read 11.1. Move the controller into controller/ (app, control,
hardware, logger, config) with no behaviour change. Before moving, record
the JSON from /api/status and the CSV header. After moving, record them
again and show both. Update the service file, install script and bench
scripts for the new paths. Add requirements.txt and a Makefile with
setup, sim and test targets.
```

### 12.3 Tests and safety

```
Step 3. Read 11.2 and 11.3. First write tests for the interlocks as they
are now, using a fake clock and a fake hardware class. Show that deleting
each trip makes a test fail, then restore it. Then make safety fixes 1,
2, 3, 4, 6 and 7, each in its own commit with its own test. Write items
5, 8 and 9 into docs/SAFETY.md as tasks for me with the reason for each.
```

### 12.4 API version 2

```
Step 4. Read Part 10.4 and 10.5. Add the new status fields, run records,
collected water and /api/meta. Add JSON schemas and contract tests. The
logger must record pump, fan, noise and collected_ml. Old CSV files must
still open.
```

### 12.5 Web shell

```
Step 5. Read 2.5, 2.6, 9.1 and elements U01 to U08 and I10. Create the
Vite, React and TypeScript app with tokens, bundled fonts, hash routes,
the store and the freshness function. Start, Stop, Clear and setpoint
work against the simulator from a 390 px viewport. No 3D yet. Show
screenshots at 390x844 and 1440x900 in both themes.
```

### 12.6 Instruments

```
Step 6. Read Part 7 and Part 10. Build I01, I02, I03, I04, I05, I07, I09
and I11 as SVG and DOM, with the Antoine module and its tests. The bench
must now be complete enough to commission the rig with no 3D at all.
Check each against the failure walkthroughs in 11.9.
```

### 12.7 Drawing engine

```
Step 7. Read Part 4 and 11.8. Build the renderer, loop, token reader,
line, edge, tone, hatch, cap, dimension and leader modules, plus a
developer route #parts that shows one part by id on a plain sheet. Prove
it with one test part: a sectioned box with a dimension and a leader.
Show that lines keep their width after resizing and at device pixel
ratio 1 and 2.
```

### 12.8 Membrane section, static

```
Step 8. Read Part 5 and 9.1. Build M01 to M11, M15, M17, M19, M20, M21,
M22 and U18, one file each. Use measurements from rig.dimensions.json and
omit dimensions that are missing. Screenshot at three widths in both
themes and in greyscale. List every overlapping label and fix them.
```

### 12.9 Membrane section, live

```
Step 9. Read elements M04 to M09, M12 to M14, M16, M18 and Part 10. Wire
telemetry into the drawing. Add tracers, droplets and the pore inset with
the seeded generator. Test the five conditions that force zero emission,
that no tracer crosses solid membrane, and that one run id gives one
droplet pattern. An idle scene must render zero frames per second.
```

### 12.10 Bad states

```
Step 10. Read 11.5, 11.6, 11.9, U13 and U14. Implement fault, stale, no
signal, missing probe, reduced motion, quality tiers, context loss and
the SVG fallback. Produce one screenshot per row of the walkthrough table.
```

### 12.11 Rig assembly

```
Step 11. Read Part 6, 9.2 and 9.5. Build R01 to R14 from the same part
factory, reusing M07, M08, M21 and M22 geometry. Add U09, U10, selection
in the hash and the explode slider. Every part id needs an entry in
parts.json, enforced by a test.
```

### 12.12 Wiring layers

```
Step 12. Read elements R15 to R19 and U11. Draw power, signal and
protection layers with line patterns. Generate pin positions from
/api/meta. Print the net list as a table so I can check it wire by wire
against the bench. Draw unfitted protections dashed.
```

### 12.13 Runs and walk

```
Step 13. Read I06, I12, I13, U17 and 9.6. Build the runs view, replay,
overlay, collected water, PNG export and the seven stop guided walk. Show
that two replays of one run match.
```

### 12.14 Loader, hall

```
Step 14. Read 3.6 and U16. Add CondensationBackground from
@designcodeio/threeui to the loading screen only, lazy loaded, and
unmount it before the main renderer starts. Grep the build for http and
report every match. Then, only if I say "build the hall", do Part 8.
```

### 12.15 Publish

```
Step 15. Read 11.4. Write the README in a plain human voice from what
tests and recordings show, the docs, licence, third-party notices and CI.
Remove personal names from paths and documents. Then give me the
commissioning checklist. I run it on the bench.
```

## Part 13. Review, risks and viva

### 13.1 Order of importance if time runs short

1. Audit, tests and safety fixes (12.1 to 12.3).
2. API and a working control page with instruments (12.4 to 12.6).
3. Membrane section (12.7 to 12.9).
4. Bad states (12.10).
5. Rig assembly.
6. Wiring layers, runs, walk.
7. Loader and hall.

The first four make a finished project. Everything after them deepens it. A half built hall view in front of an untested interlock is the worst outcome.

### 13.2 Risks

| Risk | Early sign | Response |
|---|---|---|
| Newer code exists and is overwritten | A teammate has files you lack | Audit before anything |
| Drawing looks busy | Leaders cross, labels collide | Layers off by default, label only selection |
| Lines look wrong on phones | Hairlines or fat strokes | Check `LineMaterial.resolution` and pixel ratio |
| Cap artefacts at cut | Holes in hatching | Ensure meshes are closed and one stencil pass per material |
| Flow sensor never pulses | Zero counts after checks | Lower range sensor. Never synthesise flow on a live source |
| Peltier overloads driver | Hot driver, sagging supply | MOSFET or BTS7960 driver |
| Room humidity inflates yield | Water collects with heater off | Run the blank and subtract |

### 13.3 Questions you will be asked

**Is this animation or data?** Temperatures, flow and duties come from the rig or the simulator, and the label says which. Tracers are a model driven by two temperatures. Droplets are illustrative.

**Why is the line flat in the water?** Because the flow sensor reads zero. The drawing shows what is measured.

**How much water?** Give the measured figure with its blank and spread, or say it is not measured yet. Then give the ceiling from heater power and explain why the real number is lower.

**Is this direct contact membrane distillation?** Vapour crosses a filter and condenses on a separate cold surface, which is not direct contact. Agree the name with your guide beforehand.

**Why not photoreal?** A drawing states what is known and marks what is not. A rendered product would imply a finished one.

**What stops the heater if the software dies?** Say what is fitted and tested: the pull-downs, the service restart, and the thermal cutoff once installed. Do not claim what you have not tried.

**What did you take from libraries?** Three.js for rendering, React for the interface, one ThreeUI Community background on the loading screen. The drawing system, parts, physics and controller are the project's own. Say which parts were written with an AI agent if your course requires it.

### 13.4 Final check before showing anyone

Open the bench with the simulator stopped. Then with it running. Then with a fault. Read every word on each screen aloud. Delete any that claim something you cannot demonstrate on the spot.

## Part 14. State by element matrix

This table removes guesswork about what each live element does in each condition. "Hold" means keep the last value and apply the stale wash. "Clear" means draw no value and say why.

| Id | Idle | Running, flow ok | Running, no flow yet | Fault | Stale | No signal | Cold probe absent |
|---|---|---|---|---|---|---|---|
| M02 title block | Source and run id | Same | Same | Adds fault word | Adds "Stale" | Adds "No signal" | Same |
| M04 water | Temperature tint | Temperature tint | Temperature tint | Tint, 40 percent saturation | Hold | Outline only | Unchanged |
| M05 surface | Flat unless flow | Waves by flow | Flat | Flat | Hold frozen | Clear | Unchanged |
| M06 streamlines | Still | Moving | Still, caution | Still | Hold frozen | Clear | Unchanged |
| M07 resistor | Cold ink | Tint by duty | Cold ink | Cold ink | Hold, hatched | Outline | Unchanged |
| M09 heat arrows | Hidden | Shown | Hidden | Hidden | Hold frozen | Hidden | Unchanged |
| M12 pore inset | Still | Animated | Still | Still | Still | Still | Still with note |
| M13 tracers | None | Emitting | None, existing fade | Removed | Frozen | Removed | None |
| M16 bracket | Values | Values | Values | Values | Hold, caution | Clear | Hidden |
| M17 surface | Cold tint | Cold tint | Cold tint | Cold tint | Hold | Outline | Caution hatch and words |
| M18 droplets | Stay | Grow and fall | Stay | Frozen | Frozen | Hidden | Stay, no growth |
| M19 probes | Values | Values | Values | Values, tripping one marked | Hold with age | "No reading" | Cold says "No cold probe" |
| M20 trough | Entered level | Entered level | Entered level | Entered level | Hold | Clear | Unchanged |
| M21 Peltier | No current path | Path and heat arrow | No path | No path | Hold, hatched | Outline | Unchanged |
| M22 fan | Still | Turning | Turning, fan runs on Start | Still | Frozen | Still | Unchanged |
| R02 tank gauge | Raw value | Raw value | Raw value | Marked if it tripped | Hold | Clear | Unchanged |
| R04 pump | Still | Active | Active | Still | Hold | Outline | Unchanged |
| R06 turbine | Still | Turning | Still | Still | Frozen | Still | Unchanged |
| R11 board | Pins labelled | Active pins filled | Active pins filled | Output pins empty | Caution outline | Dashed outline | 1-Wire note |
| R12 drivers | No outline | Active channels | Active channels | No outline | Hold, hatched | Outline | Unchanged |
| I01 diagram | Idle filled | Running filled | Running filled | Fault filled | Hold, caution | No fill | Unchanged |
| I02 ladder | Live contacts | Live contacts | Flow rung open | Tripping rung marked | Hold, "Stale" | All unknown | Unchanged |
| I03 chart | Draws | Draws | Draws | Fault marker | Gap | Gap | Hot and target only |
| I05 duty bars | Zero | Values | Values, heater zero | Zero | Hold, caution | Clear | Unchanged |
| I09 budget | Zero | Computed | Computed | Zero | Hold | Clear | Unchanged |
| U02 Stop | Enabled | Enabled | Enabled | Enabled | Enabled | Enabled | Enabled |
| U03 Start | Enabled | Hidden | Hidden | Replaced by U04 | Disabled with reason | Disabled with reason | Enabled |
| U05 setpoint | Enabled | Enabled | Enabled | Enabled | Disabled | Disabled | Enabled |

Priority when conditions overlap: no signal, then stale, then fault, then flow not confirmed, then running, then idle. Implement this as one function that returns a single visual state, and let every element read only that.

## Part 15. Copy deck

Every string the interface can show lives in `web/src/copy.ts` under these keys. No element writes its own sentences.

| Key | Text |
|---|---|
| `state.idle` | Idle. All outputs off. |
| `state.running` | Running, flow confirmed. |
| `state.running.noflow` | Running, waiting for flow. Heater and Peltier are off. |
| `state.fault` | Fault. All outputs off. |
| `link.live` | Live |
| `link.stale` | Last reading {age} s ago. Commands other than Stop are locked. |
| `link.nosignal` | Cannot reach the rig. Last reading at {time}. |
| `auth.missing` | Enter the access token to control the rig. |
| `auth.wrong` | That token was not accepted. Check MD_TOKEN on the Pi. |
| `auth.unset` | Remote control is off. Set MD_TOKEN on the Pi and restart. |
| `stop.sending` | Stopping |
| `stop.done` | Stopped |
| `stop.failed` | Stop did not reach the rig. Cut the 12 V supply if it is still running. |
| `start.blocked.fault` | Clear the fault first. |
| `start.blocked.stale` | Waiting for fresh readings. |
| `fault.overtemp` | Water reached {value} °C. Let it cool before clearing. |
| `fault.noflow` | No water movement. Check priming, kinks and the sensor direction. |
| `fault.level` | Water level low at {value} raw. Refill before clearing. |
| `fault.sensor` | A sensor stopped answering. Check probe wiring. |
| `fault.other` | The controller reported: {text} |
| `value.none` | No reading |
| `value.nocold` | No cold probe. Vapour is not drawn. |
| `value.uncal` | Not calibrated |
| `prov.live` | Live |
| `prov.sim` | Simulated |
| `prov.model` | Modelled |
| `prov.est` | Estimated |
| `prov.replay` | Replay |
| `legend.tracers` | Vapour tracers are modelled from temperatures. They do not measure yield. |
| `legend.drops` | Droplets are illustrative. |
| `legend.scale` | Not to scale. |
| `trough.empty` | Nothing entered yet. Weigh the water and add it here. |
| `runs.empty` | No runs yet. Press Start on the bench view, or run the simulator. |
| `hall.banner` | Everything on this view is simulated. |
| `hall.noyield` | No measured yield yet, so there is nothing to scale up. |
| `webgl.lost` | The 3D view stopped. Readings and controls still work. Reload the 3D view. |

### 15.1 Guided walk text

| Stop | Text |
|---|---|
| 1 Heat in | The resistor stands in for a server rack. Its heat goes through a sink and block into the water. |
| 2 Measure | The probe reads the block temperature. The membrane surface is somewhat cooler. |
| 3 Warm water | Water loops past the membrane and back to the pump. |
| 4 Membrane | The membrane repels liquid water. Vapour can pass through its pores. |
| 5 Vapour | Vapour moves toward the colder surface because its pressure is lower there. |
| 6 Condensation | On the cold surface vapour turns back into water. We collect and weigh it. |
| 7 Cost | The Peltier and pump use electricity. We count it in the energy per litre. |

## Part 16. Test catalogue

Name each test with its id.

### 16.1 Controller

| Id | Given | Expect |
|---|---|---|
| C01 | Idle, Start | Running, pump and fan on, heater off until flow |
| C02 | Running, flow ok, hot below target | Heater at configured duty |
| C03 | Running, flow ok, hot above target | Heater zero |
| C04 | Running, hot equals 65.0 | Fault, all outputs zero |
| C05 | Idle, hot 70 | Fault after the safety fix |
| C06 | Running, level 199 | Fault |
| C07 | Running, level 200 | No fault |
| C08 | No flow during grace | No strikes counted |
| C09 | No flow after grace, two samples | Still running |
| C10 | No flow after grace, three samples | Fault |
| C11 | Flow returns after two strikes | Strikes reset |
| C12 | One failed read | Heater and Peltier off at once |
| C13 | Three failed reads | Fault |
| C14 | Reading NaN | Treated as failure |
| C15 | Reading 85.0 as first sample | Treated as invalid |
| C16 | Start while faulted | Refused with 409 |
| C17 | Stop while running | Idle, outputs zero |
| C18 | Stop while faulted | Stays faulted, outputs zero |
| C19 | Clear while running | No change |
| C20 | Setpoint 90 | Clamped to 60 |
| C21 | Setpoint NaN | 400 |
| C22 | Setpoint string "abc" | 400 |
| C23 | No token configured | 503 on every API call |
| C24 | Wrong token | 401 |
| C25 | Exception inside tick | Fault, outputs zero |
| C26 | SIGTERM | Outputs zero before exit |

### 16.2 API and data

| Id | Check |
|---|---|
| A01 | Status matches the JSON schema before the first tick, with nulls |
| A02 | `seq` increases by one per tick |
| A03 | `source` follows `MD_SIMULATE` and ignores request input |
| A04 | `fresh` turns false when the loop is paused in a test |
| A05 | Run id with path characters is rejected |
| A06 | Collected value -1, 1001, NaN and text are rejected |
| A07 | An old CSV without new columns still loads |
| A08 | `/api/meta` pins equal `config.py` |
| A09 | `transitions.json` equals the controller's table |
| A10 | No response body or log line contains the token |

### 16.3 Scene and interface

| Id | Check |
|---|---|
| S01 | Antoine values match Part 10 within 0.01 kPa |
| S02 | Emission zero when idle |
| S03 | Emission zero when faulted |
| S04 | Emission zero when stale |
| S05 | Emission zero when flow unconfirmed |
| S06 | Emission zero when cold is null |
| S07 | Emission rate at 60 and 20 °C equals 180 per second |
| S08 | No tracer position inside the membrane slab outside a pore, over 10,000 steps |
| S09 | Same seed, same first 100 random values |
| S10 | Same run, same droplet positions after 600 steps |
| S11 | Frame count stays zero for 5 s when idle and untouched |
| S12 | Label spread never overlaps for 50 random inputs that fit |
| S13 | Water pixel colour at 20 and 60 °C equals the tokens |
| S14 | Every part id has a `parts.json` entry |
| S15 | Every dimension key used exists or the dimension is absent |
| S16 | Hall bundle imports no command function |
| S17 | No scene file contains `Math.random` or a hex colour literal |
| S18 | Built output contains no remote URL that is fetched at run time |
| S19 | Geometry and material counts return to baseline after ten view switches |
| S20 | Keyboard can reach and press Stop on every view |

### 16.4 Screenshots

For bench idle, running, running without flow, fault, stale, no signal, cold absent, reduced motion, WebGL off, and rig with a selection: capture at 390 × 844 and 1440 × 900, both themes. Review them side by side in each pull request. Do not auto accept changed images.

## Part 17. Bench troubleshooting trees

The inspector (U09) shows the matching tree for a selected part. Every step is done with the 12 V supply off unless it says otherwise.

### 17.1 Flow reads zero

```
Pump audibly running?
├── no  -> check driver 1 channel A, GPIO18 duty, 12 V at the driver, common ground
└── yes -> water visibly moving?
           ├── no  -> air lock: prime, keep pump below the tank level, check kinks
           └── yes -> 5 V at the sensor red wire?
                      ├── no  -> fix supply
                      └── yes -> signal at divider output toggles when the wheel turns?
                                 ├── no  -> check arrow direction, measure flow in a jug
                                 │          below about 1 L/min the sensor may not turn
                                 └── yes -> check GPIO17 wiring and run flow_test.py
```

### 17.2 Water level reads low

```
Raw value dry about 45?
├── no, zero or fixed -> check 3.3 V, ground, signal on A1, run i2cdetect
└── yes -> dip the sensor: does the value rise clearly?
           ├── no  -> sensor faulty or coated
           └── yes -> set WATER_MIN between dry and lowest safe value
                      note that mineral content changes the reading
```

### 17.3 Cold probe missing

```
ls /sys/bus/w1/devices shows two 28- entries?
├── no  -> swap the two probes to find whether the probe or the wiring fails
│          check the 4.7 kΩ pull-up and all three wires
└── yes -> copy the second id without 28- into COLD_ID and restart
```

### 17.4 Peltier side not cold

```
Fan spinning and hot-side sink getting warm?
├── no  -> stop at once. Check the sink contact and fan before any further power
└── yes -> which face gets cold?
           ├── wrong face -> swap OUT3 and OUT4
           └── right face but weak -> measure current and voltage at the module
                                      30 percent duty and the driver drop limit cooling
```

### 17.5 Water not collecting

```
Hot block at setpoint and cold face clearly colder?
├── no  -> fix temperatures first
└── yes -> vapour path sealed? (leak test without heat)
           ├── leaks -> reseal, wait 24 h
           └── sealed -> is the membrane wetted through or blocked?
                         run longer, weigh the result, run the heater-off blank
```

## Part 18. Commissioning record

Copy this into `docs/COMMISSIONING.md`. Fill it in by hand. A row is done only with a date, initials and the observed value.

| Step | Action | Pass condition | Observed | Date |
|---|---|---|---|---|
| 1 | Visual check, 12 V off | No loose strands, electronics above and away from water | | |
| 2 | Continuity, 12 V to ground | Open circuit on both drivers | | |
| 3 | Fuse fitted | Rating recorded | | |
| 4 | Thermal cutoff fitted in series | Continuity at room temperature | | |
| 5 | Enable pull-downs | 0 V on all four during Pi boot | | |
| 6 | Divider output | 3.3 V or less with 5 V input | | |
| 7 | Probes | Both found, offsets recorded | | |
| 8 | Level sensor | Four calibration points | | |
| 9 | Leak test, 15 minutes pump | No drops on any joint | | |
| 10 | Pump current | Recorded, within driver rating | | |
| 11 | Fan current | Recorded | | |
| 12 | Peltier current at 10, 20, 30 percent | Under 2 A or driver changed | | |
| 13 | Resistor current and voltage | Recorded, power computed | | |
| 14 | Flow calibration, three trials | Factor recorded | | |
| 15 | Over temperature test with a lowered limit | Trips and outputs read 0 V | | |
| 16 | Low water test | Trips | | |
| 17 | No flow test | Trips within about 16 s | | |
| 18 | Kill the process during a run | Outputs read 0 V, service restarts idle | | |
| 19 | Pull Wi-Fi during a run | Cutoffs still act, page shows no signal | | |
| 20 | First supervised 30 minute run | CSV saved, notes written | | |

Set `SENSOR_CALIBRATED` flags to true only for sensors with a recorded calibration row. Do not set `MD_AUTO_START=1` until every row passes.

## Part 19. Demonstration script

Five minutes, simulator ready as a fallback, and the banner will show which one you are using.

1. Open the bench idle. Say what the drawing is and that it is still because nothing is running.
2. Run the guided walk, stops 1 to 4.
3. Press Start. Point at the water line, then the tracers as temperature rises. Open the pressure plot and show the two points.
4. Open the rig view. Select the flow sensor and say honestly what its status is.
5. Back on the bench, create a fault in the simulator. Show the ladder, the reason and the outputs at zero.
6. Finish with the results table, or with the sentence that yield has not been measured and the protocol you will use.

## Part 20. Glossary

| Term | Meaning here |
|---|---|
| Membrane distillation | Separating water by letting vapour, not liquid, pass a water-repelling membrane |
| Hydrophobic | Repels liquid water |
| Vapour pressure | Pressure of water vapour in balance with water at a given temperature |
| Flux | Water passing per membrane area per unit time. Not yet measured on this rig |
| Temperature polarisation | The membrane surface differs in temperature from the bulk water |
| PWM | Switching a load fully on and off quickly, so the on fraction sets average power |
| Duty | The on fraction, 0 to 1 |
| Interlock | A rule that forces outputs off |
| Latched fault | A fault that stays until a person clears it |
| Provenance | Where a displayed value came from |
| Leader | The line joining a label to its part |
| Section | A drawing of an object cut open |
| Cap | The hatched surface drawn where the cut passes through solid material |
| Blank run | A run with no heating, to measure water that did not come through the membrane |

## Part 21. Drawing schedule: where everything goes

This is the placement reference for the membrane section. Positions are centres in diagram units (x, y, z) and sizes are width by height by depth. They are a starting layout chosen for legibility, not bench measurements. Adjust them in `membrane/layout.ts`, never inside element files.

| Id | Centre | Size | Edge | Hatch or fill | Colour token | Label side | Lowest tier |
|---|---|---|---|---|---|---|---|
| M01 | 0, 0, -1.4 | 8.0 × 4.5 | L6, L3 | None | `--ink` faint | None | Medium |
| M02 | 0, 0, 0 | 7.8 × 4.3 | L2 | None | `--ink` | Lower right | SVG |
| M03 | -1.96, 0, 0 | 3.69 × 3.2 × 2.0 | L1 | Polymer 135° | `--ink` | Left | Low |
| M04 | -1.96, -0.1, 0 | 3.45 × 2.8 × 1.8 | None | Two tone | `--cold` to `--hot` | None | Low |
| M05 | -1.96, 1.3, 0.9 | 3.45 line | L2 | None | `--water` | None | Low |
| M06 | inside M04 | 5 paths | L3 dashed | None | `--water` | Left | Low |
| M07 | -2.1, -2.0, 0 | 1.4 × 0.3 × 0.8 | L2 | Ceramic | `--hot` by duty | Left | Low |
| M08 | -2.1, -1.72, 0 | 1.8 × 0.24 × 1.2 | L2 | Metal 45° | `--ink` | Left | Low |
| M09 | -2.1, -1.65, 1.0 | 3 arrows | 1 to 2.5 px | Solid head | `--hot` | None | Low |
| M10 | 0, -0.05, 0 | 0.22 × 2.7 × 2.0 | L1 | Stipple | `--ink` | Upper centre | Low |
| M11 | 0, -0.05, 0 | 12 pore rows | L2 | Gap | `--ground` | None | Low |
| M12 | 1.4, 1.45, 1.1 | radius 0.6 | L2 | Magnified | `--ink` | Leader to M11 | Medium |
| M13 | x 0.11 to 3.0 | points | 3 px ring | None | `--water` | Legend | Low |
| M14 | with M13 | 40 lines | L3 fading | None | `--water` | Legend | Medium |
| M15 | 1.55, -1.75, 1.0 | 2.9 span | L3 | Arrowheads | `--ink-soft` | On line | Low |
| M16 | 1.55, 0.95, 1.0 | 2.9 span | L3 | None | `--ink-soft` | On line | Low |
| M17 | 3.1, -0.05, 0 | 0.2 × 2.7 × 1.8 | L1 | Polymer | `--cold` 40 percent | Right | Low |
| M18 | 2.98, -0.05, 0 | 160 sites | L2 ring | Flat | `--cold` | Legend | Low |
| M19 | -2.1, -1.55, 1.1 and 3.35, 0.8, 1.0 | 0.14 × 0.4 | L2 | Metal | `--ink` | Outer sides | Low |
| M20 | 2.75, -1.75, 0 | 0.9 × 0.5 × 1.2 | L2 | Water dashes | `--water` | Right | Low |
| M21 | 3.42, -0.05, 0 | 0.4 × 1.8 × 1.4 | L1 | Crossed | `--ink` | Right | Low |
| M22 | 3.8, -0.05, 0 | 0.36 × 2.2 × 1.6 | L2 | Metal | `--ink` | Right | Low |
| M23 | 0, -0.1, 1.2 | 7.6 × 3.9 | L5 | None | `--ink-soft` | On arrows | Medium |
| M24 | right edge DOM | slider | | | | | SVG |

Draw order, back to front: M01, hidden edges, faces, caps, water, liquids dashes, visible edges, tracers and droplets, dimensions and leaders, DOM labels. Assign each a `renderOrder` constant in one file so nobody tunes it locally.

## Part 22. Net list

The wiring layers R17 to R19 are generated from this list. Verify every row against the bench before trusting the drawing.

| Net | From | To | Layer | Pattern | Note |
|---|---|---|---|---|---|
| PWM_PUMP | GPIO18 | Driver 1 ENA | Signal | Solid | 10 kΩ pull-down |
| PWM_PELT | GPIO13 | Driver 1 ENB | Signal | Long dash | 10 kΩ pull-down |
| PWM_HEAT | GPIO12 | Driver 2 ENA | Signal | Short dash | 10 kΩ pull-down |
| PWM_FAN | GPIO19 | Driver 2 ENB | Signal | Dot | 10 kΩ pull-down |
| FLOW | Sensor yellow, divider | GPIO17 | Signal | Dash dot | Divider required |
| ONEWIRE | Both probe data | GPIO4 | Signal | Solid with ticks | 4.7 kΩ to 3.3 V |
| SDA | ADS1115 | GPIO2 | Signal | Solid | I²C |
| SCL | ADS1115 | GPIO3 | Signal | Long dash | I²C |
| SOUND | Sensor AO | ADS1115 A0 | Signal | Solid | |
| LEVEL | Sensor S | ADS1115 A1 | Signal | Dash | |
| 3V3 | Pi | IN1, IN3, probes, ADS, sensors | Power | Solid thin | Logic only |
| 5V_FLOW | Pi 5 V | Flow sensor red | Power | Solid thin | |
| GND | All | Star point | Power | Chain | One point |
| 12V_LOAD | Adapter through fuse | Drivers | Power | Solid heavy | Never to GPIO |
| 12V_HEAT | Second adapter | Driver 2 heater side | Power | Double line | Confirm how it is really wired |
| OUT_PUMP | Driver 1 OUT1, OUT2 | Pump | Power | Solid heavy | |
| OUT_PELT | Driver 1 OUT3, OUT4 | Peltier | Power | Solid heavy | Polarity matters |
| OUT_HEAT | Driver 2 OUT1, OUT2 | Resistor through cutoff | Power | Solid heavy | |
| OUT_FAN | Driver 2 OUT3, OUT4 | Fan | Power | Solid heavy | |

The 12V_HEAT row is a real open question. The README says one adapter is used only for the resistor, yet a driver board has a single motor supply input for both of its channels. Trace the actual wiring before drawing it, and correct whichever document is wrong.

## Part 23. Part register for the inspector

These become `parts.json`. Each has a role sentence, a "check this" sentence, and what it must not be confused with.

| Id | Role | Check this | Do not confuse with |
|---|---|---|---|
| R01 | Holds every part at its measured place | Parts sit flat and dry | A to-scale plan before K13 is done |
| R02 | Holds the loop water | Fill line before every run | The collected product water |
| R03 | Watches that the loop has water | Reading rises when dipped | A volume gauge |
| R04 | Moves water round the loop | Primed, never dry | A metering pump with known flow |
| R05 | Carries the water | No kinks, no drips | The vapour path |
| R06 | Confirms water is moving | Arrow matches flow | A precise flow meter at low flow |
| R07 | Puts heat into the water | Block warm only with flow | A real server heat load |
| R08 | Presents hot water to the vapour outlet | Seals at stubs and tip | A membrane contactor |
| R09 | Stops liquid, passes vapour | Membrane dry on the outlet side | A drinking water filter rating |
| R10 | Condenses the vapour | Cold face touches the syringe | A refrigerator with known capacity |
| R11 | Runs control, safety and the server | Own USB supply | The load power source |
| R12 | Switch the 12 V loads | Sinks not too hot to touch | Lossless switches |
| R13 | Reads analog sensors | Address 0x48 appears | A calibrated instrument |
| R14 | Estimates noise | Responds to a clap | A sound level meter |
| R15 | Supply the loads | Ratings exceed summed current | A measured power reading |
| R16 | Cuts the heater if software fails | Fitted and continuity checked | The software limit |

## Part 24. Dimension and label plan

Show at most six dimensions at once. Each view has its own list, in priority order.

| View state | Dimensions shown | Labels shown |
|---|---|---|
| Membrane, nothing selected | M15 gap | Temperatures, warm water, membrane, cold surface |
| Membrane, M03 selected | Syringe diameter, length, stub spacing | Selected part and both temperatures |
| Membrane, M10 selected | Membrane diameter, thickness | Membrane, pore note |
| Membrane, M21 selected | Module side, thickness | Ceramic, pellets, heat direction |
| Rig, nothing selected | Base width and depth | Part names only |
| Rig, part selected | That part's up to three | That part and its two neighbours |
| Exploded | None | All part ids |
| Phone, any | One, for the selection | Selection and temperatures |

Label text is the part name from `parts.json`, never a second wording. Values sit on a second line under the name. A label is at most 22 characters per line.

## Part 25. API examples and error shapes

```
GET /api/status              X-Token: <token>
200  { ...version 2 object... }
401  {"error": "wrong token"}
503  {"error": "remote control disabled: set MD_TOKEN in .env"}

POST /api/setpoint           {"value": 72}
200  {"ok": true, "msg": 60.0}

POST /api/setpoint           {"value": "abc"}
400  {"error": "send {\"value\": number}"}

POST /api/start              while faulted
409  {"error": "clear the fault first"}

POST /api/collected          {"ml": -1}
400  {"error": "ml must be between 0 and 1000"}

GET /api/runs
200  [{"id": "2026-12-22T10:14:03", "source": "sim", "seconds": 1860,
       "peak_hot": 55.2, "end": "stopped", "collected_ml": null}]
```

The client shows the server's message only for unknown cases, and maps known ones to the copy deck. A network failure and an HTTP error are different states: the first counts toward "No signal", the second does not.

### 25.1 Security notes

- The token travels over plain HTTP on the local network. Anyone on that network who can capture traffic can read it. Use Tailscale for anything beyond a trusted bench network, and say so in `docs/REMOTE.md`.
- Never port forward the Pi.
- Rotate the token after a public demonstration.
- Limit request bodies to 1 KB and reject unknown content types.
- Do not enable cross origin access. In development the Vite proxy makes it unnecessary.
- Serve only the built directory. Never serve the project root, which holds `.env` and logs.

## Part 26. Interaction and responsive rules per group

| Group | Mouse | Touch | Keyboard | Under 600 px | Reduced motion |
|---|---|---|---|---|---|
| M parts | Hover thickens, click selects | Tap selects, tap away clears | Tab through labels, Enter selects | Labels only for selection | Static |
| M13, M14 | No picking | No picking | None | Fewer tracers by tier | Static streamlines |
| M24 cut | Drag | Drag with 48 px thumb | Arrows, 10 steps | Hidden, fixed centre cut | Unchanged |
| Rig camera | Drag orbit, wheel zoom when canvas focused | One finger scrolls page, two fingers orbit and zoom | Arrows orbit, plus and minus zoom | Fit to selection | Cuts, no easing |
| R20 explode | Slider | Slider | Arrows | Kept | Jumps |
| I03 chart | Crosshair | Press and drag | Arrows step samples | 5 minute window | Unchanged |
| I04 plot | Drag probe | Drag probe | Arrows 1 °C | Drawer, full width | Unchanged |
| Controls | Click | 48 px targets | Native elements | Stop fixed at bottom | Unchanged |

The wheel never zooms unless the canvas has been clicked, so scrolling the page is never hijacked. A small line says "Click the drawing to zoom".

## Part 27. Per step exit checklists

Do not start a step until the one before passes.

| Step | Exit evidence you should see yourself |
|---|---|
| 12.1 | `docs/AUDIT.md` with command output, and an answer about the newer codebase |
| 12.2 | Two identical status outputs, before and after |
| 12.3 | A failing test with a trip removed, then passing |
| 12.4 | Schema test output |
| 12.5 | Start and Stop from your own phone against the simulator |
| 12.6 | All instruments live, with the canvas not yet present |
| 12.7 | `#parts` route with constant line width at two pixel ratios |
| 12.8 | Screenshots in colour and greyscale with no overlaps |
| 12.9 | Test output for emission, pores and determinism |
| 12.10 | One screenshot per walkthrough row |
| 12.11 | Every part reachable by keyboard |
| 12.12 | Net list checked wire by wire by you |
| 12.13 | Two replays matching |
| 12.14 | Grep output for remote URLs, explained line by line |
| 12.15 | A classmate clones and runs it without your help |

"The agent says it passes" is not evidence. Ask for the command and its output.

## Part 28. Review guide: the fact each element carries

Use this in code review. For each element, ask a person who did not build it what it tells them. If their answer does not match the second column, revise. The third column is the mistake most likely to be made while building it, so check for it by name.

| Id | Fact the viewer should get | Mistake to check for |
|---|---|---|
| M01 | Where things are relative to each other | Grid brighter than the parts it sits behind |
| M02 | Which run this is and whether it is real | Source text missing from screenshots |
| M03 | The warm side is a sealed vessel with an inlet and outlet | Drawing it as an open tank |
| M04 | How warm the water is | Animating a temperature change that has not been sampled |
| M05 | Whether water is moving | Keeping ripples on for liveliness |
| M06 | Which way the loop runs | Suggesting measured velocity fields |
| M07 | How hard the heater is commanded | Glow that reads as measured temperature |
| M08 | Where the hot temperature is measured | Moving the probe into the syringe because it looks tidier |
| M09 | Heat goes from resistor to water | Arrows left on after Stop |
| M10 | A barrier separates liquid from vapour | Gap between water and membrane face |
| M11 | Crossing happens only through pores | Tracers clipping through solid |
| M12 | Why liquid stays and vapour passes | Claiming a pore size that was never checked |
| M13 | Driving force is higher when the temperature gap is larger | Treating dot count as millilitres |
| M14 | Direction of travel in a still image | Trails so dense they become fog |
| M15 | How far vapour travels in air | A made up millimetre value |
| M16 | The size of the driving force | Hiding the word Modelled |
| M17 | Condensation happens away from the membrane | Merging it with the membrane |
| M18 | Vapour becomes liquid on the cold face | Droplets filling the trough by themselves |
| M19 | Which physical points are measured | Readings floating with no leader |
| M20 | What was actually collected | Auto filling from the model |
| M21 | The cold side costs electricity and moves heat to the other face | Heat arrow pointing the wrong way |
| M22 | The hot face must be cooled | Printing a fan speed with no tachometer |
| M23 | Energy in exceeds anything gained for free | Leaving the Peltier out of the balance |
| M24 | What is inside | Caps that leave holes |
| R01 | Layout of the bench | Parts snapped to a tidy grid that is not real |
| R02 | Source of loop water | Showing a height from uncalibrated counts |
| R03 | The low water trip has a sensor | Calling the raw number litres |
| R04 | What drives the loop | Spinning with zero duty |
| R05 | The path to check for kinks | An open loop in the drawing |
| R06 | Flow confirmation is the gate for heat | Turbine turning while pulses are zero |
| R07 | Where rack heat is imitated | A second differing model of the block |
| R08 | Where water meets the vapour outlet | Confusing return tube and vapour tip |
| R09 | The selective element on this bench | Implying it has been integrity tested |
| R10 | Order of the cold stack | Sink and fan omitted for clarity |
| R11 | Which pins do what | Pins placed by appearance |
| R12 | Which channel drives which load | Swapping the two drivers |
| R13 | Analog signals arrive digitally over I²C | Showing values on unused channels |
| R14 | Noise is estimated, not measured in dB | A bare decibel figure |
| R15 | Loads have separate power | Inventing a live voltage |
| R16 | Whether independent thermal protection exists | Drawing it solid before it is fitted |
| R17 | Signal connections | Crossings that look like junctions |
| R18 | Common ground | Grounds ending in mid air |
| R19 | Protection for the Pi and safe boot | Assuming pull downs that were never added |
| R20 | How parts stack | Explode vectors that cause overlap |
| I01 | What the controller can do next | States the controller does not have |
| I02 | Why heat is or is not on | Presenting the mirror as the safety system |
| I03 | What happened over time | Smoothing or interpolating gaps |
| I04 | Why the gap matters non linearly | Mixing probe points with real points |
| I05 | Commanded power per load | Hiding configured limits |
| I06 | Which outputs were on during a run | Plotting columns that were not logged |
| I07 | What PWM means | Passing it off as a measured waveform |
| I08 | The pin assignment | Hard coding it away from config |
| I09 | Where energy goes and the yield ceiling | Reading the ceiling as a prediction |
| I10 | Whether to trust the screen now | A green light that never changes |
| I11 | Every raw value | Rounding away diagnostic detail |
| I12 | Which runs exist and how they ended | Mixing simulated and real runs |
| I13 | Replay of a past run | Replay that looks live |

## Part 29. Collection checklist on one page

Print this and tick it at the bench.

- [ ] Newer codebase located or confirmed absent
- [ ] K01 to K06: syringes, filter, water block, resistor sink, resistor, with calipers and a multimeter
- [ ] K07 to K08: Peltier part number, sink and fan counts
- [ ] K09 to K12: pump, flow sensor, tubing lengths, tank
- [ ] K13: top view positions from one corner
- [ ] Photographs: top, front, each part with a ruler, both drivers' terminals
- [ ] Datasheets saved with access dates
- [ ] Currents and voltages under load, with meter model
- [ ] Both adapter labels
- [ ] Actual wiring of the second adapter traced
- [ ] Probe ids read from the Pi
- [ ] Level sensor raw values: dry, quarter, half, full
- [ ] Flow pulses against a measured volume, three trials
- [ ] Team names, registration numbers, guide and institution for the README
- [ ] Decision on the licence and whether the repository is public
- [ ] Evaluation date and slot length
