<div align="center">

<img src="web/src/mark.svg" alt="" width="48">

# NeuraVapor

**Can heat from a server cooling loop help recover water?**

**[Open the live simulator](https://neuravapor.vercel.app/)** · [Watch the 63-second film](docs/frontend/preview/journey.mp4) · [Run locally](#run-locally) · [Try an experiment](#three-experiments) · [Explore the model](#what-drives-the-vapour)

[![NeuraVapor interactive bench and water recovery study](docs/gallery/story-1440.jpg)](https://neuravapor.vercel.app/)

</div>

NeuraVapor follows water through two scales of the same problem. In the cooling hall, 18 simulated racks release heat into a water loop. On the bench, a resistor stands in for the heat source. A pump carries warm water to a membrane, where vapour can cross an air gap and condense on a cooler plate.

**What we know so far.** The simulator calculates heat balance and vapour pressure. The physical bench has no verified measurements of water yield, energy per litre or water quality. The animations illustrate the process.

## Run locally

Use Node.js 24 and npm. From the repository root, run

```sh
cd web
npm ci
npm run build:site
npm exec vite -- preview --host 127.0.0.1 --port 4190 --strictPort
```

Open [NeuraVapor](http://127.0.0.1:4190/) and choose **Follow one drop**. Scroll to move from the rack loop into a membrane pore. Drag the warm-side slider to change the pressure difference. Pull the lamp to switch themes, or use the header switch on a phone.

<details>
<summary><strong>Run the Python controller with simulated hardware</strong></summary>

From a fresh terminal at the repository root, use Python 3.12 and Make.

```sh
make setup
make build
make sim
```

Open [the local controller](http://127.0.0.1:8000/#bench) with the default simulation token `test`. The server binds to loopback. Both builds write to `web/dist`, so rebuild with `npm run build:site` from `web` before serving the standalone website again.

</details>

## Deploy the browser simulator

Import this repository into Vercel with the project root set to `.`. The [root configuration](vercel.json) installs the locked dependencies in `web`, runs the standalone build and publishes only `web/dist`. Keep the repository root available during the build because the simulator imports the part register, process diagram and film from shared folders.

For another static host, run `npm --prefix web ci` and `npm --prefix web run build:site` from the repository root. Publish the contents of `web/dist` at the domain root. The browser version needs no API token or Python server. Saved runs stay in the browser.

## Inside the laboratory

Select a screenshot for the full-size view. Select a view name to open it in the live simulator.

| [01 · Bench](https://neuravapor.vercel.app/#bench) | [02 · Rig atlas](https://neuravapor.vercel.app/#rig/R06) |
|:--|:--|
| [![Bench cutaway, controls and temperature readings](docs/gallery/bench-1440.jpg)](docs/gallery/bench-1440.jpg) | [![Flow sensor selected in the rig](docs/gallery/rig-1440.jpg)](docs/gallery/rig-1440.jpg) |
| Adjust the setpoint and check which interlocks permit heating. | Explode the assembly and trace the flow sensor to its input. |
| **[03 · Cooling hall](https://neuravapor.vercel.app/#hall)** | **[04 · Run archive](https://neuravapor.vercel.app/#runs?sample=clean)** |
| [![Rack cooling circuit and heat balance](docs/gallery/hall-1440.jpg)](docs/gallery/hall-1440.jpg) | [![Sample run with temperature and duty traces](docs/gallery/runs-1440.jpg)](docs/gallery/runs-1440.jpg) |
| Change rack load, ambient temperature and pump state. | Scrub a saved run, compare two traces or download CSV. |
| **[05 · Methodology](https://neuravapor.vercel.app/#about)** | **[06 · Night view](docs/redesign/lamp-night.jpg)** |
| [![Working principle and experimental plan](docs/gallery/about-1440.jpg)](docs/gallery/about-1440.jpg) | [![NeuraVapor in dark mode](docs/redesign/lamp-night.jpg)](docs/redesign/lamp-night.jpg) |

### Two views of the same bench

<table>
<tr><th width="50%">Section depth and tilt</th><th width="50%">Exploded assembly</th></tr>
<tr><td align="center"><img src="assets/cut.gif" width="390" height="400" alt="Changing the membrane section depth and camera tilt"></td><td align="center"><img src="assets/rig.gif" width="390" height="400" alt="Separating the rig into component groups"></td></tr>
</table>

<details>
<summary><strong>Open the mobile gallery</strong></summary>

| Journey | Bench | Inspector |
|:--|:--|:--|
| ![Mobile journey](docs/gallery/story-390.jpg) | ![Mobile controls](docs/gallery/bench-390.jpg) | ![Mobile rig inspector](docs/gallery/rig-390.jpg) |

</details>

## Three experiments

| Experiment | What to change | What to watch |
|:--|:--|:--|
| [Stop the hall pump](https://neuravapor.vercel.app/#hall?pump=off) | Set 8 kW per rack, 75% cooling and 22 °C ambient. | Compare the circulating and stopped curves at 20 minutes. |
| [Block the bench loop](https://neuravapor.vercel.app/#bench?scenario=blocked) | Press **Start** with blocked flow selected. | Watch the flow interlock and fault latch. Restore **Normal** before clearing the fault. |
| [Replay the clean sample](https://neuravapor.vercel.app/#runs?sample=clean) | Select the blocked sample for comparison. | Compare heater duty and flow confirmation against the temperature trace. |

## What drives the vapour?

A resistor represents waste heat from a rack. A pump circulates warm water past a hydrophobic PTFE membrane. Water vapour can pass through the pores and condense on the cooler plate. The moving dots illustrate the pressure difference that drives this process.

```mermaid
flowchart LR
    A[Heat input] --> B[Warm water]
    B -->|Vapour| C[PTFE pores]
    C --> D[Cold plate]
    D --> E[Collection trough]
    B -->|Liquid returns| F[Pump]
    F --> B
```

<details>
<summary><strong>What changes if the hot side rises from 35 to 55 °C?</strong></summary>

Keep the cold side at 22 °C. The [Antoine model](web/src/model.ts) estimates the saturation pressure at each temperature.

| Hot side | Hot pressure | Cold pressure | Difference |
|---|---:|---:|---:|
| 35 °C | 5.61 kPa | 2.63 kPa | 2.97 kPa |
| 55 °C | 15.70 kPa | 2.63 kPa | 13.07 kPa |

The pressure difference grows by about **4.4×**. Values are rounded after calculation. Actual collection also depends on membrane properties, surface temperatures and heat losses. The hall keeps recovery blank until a verified physical run is supplied.

[Read the hall equations and assumptions](docs/HALL_MODEL.md)

</details>

## Inside the controller

The standalone site runs a [TypeScript controller](web/src/data/browser/controller.ts) in the browser. The optional Python build uses the following command and telemetry path.

```mermaid
flowchart LR
    UI["React interface"] -->|Command| API["Flask API"]
    API -->|Token checked| C["Controller"]
    C -->|Duty commands| H["Simulated hardware"]
    H -->|Sensor samples| C
    C -->|Run records| CSV["CSV archive"]
    C -->|Snapshot| API
    API -->|Status| UI
    CSV -->|Replay via API| UI
```

<details>
<summary><strong>Why does Stop leave a fault on screen?</strong></summary>

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> RUNNING : Start
    RUNNING --> IDLE : Stop
    RUNNING --> FAULT : Trip
    IDLE --> FAULT : Overtemperature
    FAULT --> FAULT : Stop keeps outputs off
    FAULT --> IDLE : Clear fault
```

**Stop** turns off the outputs. The latched state preserves the fault for inspection. Restore normal readings and clear the fault before starting again.

| Default simulation setting | Value |
|---|---:|
| Controller sample interval | 2 seconds |
| Minimum confirmed flow | 0.2 L/min |
| Startup grace before counting low-flow samples | 10 seconds |
| Consecutive low-flow samples to trip after grace | 3 |
| Hot-side cutoff | 65 °C |

[Controller logic](controller/control.py) · [Configuration](controller/config.py) · [Fault tests](tests/test_catalogue.py)

</details>

<details>
<summary><strong>Keyboard controls and accessible alternatives</strong></summary>

| Key | Action |
|---|---|
| **?** | Open keyboard help |
| **S** | Focus Stop. Press Enter or Space to activate it. |
| **T** | Switch the bench between drawing and raw table |
| **L** / **D** | Toggle drawing labels or the gap dimension |
| **E** / **0** | Explode or reset the rig |
| **Escape** | Close help or clear the rig selection |

Move focus outside input fields before using shortcuts. Use **Pause motion** to hold the illustration, **Table view** for the raw values and **Save PNG** to export the section with its timestamp and source.

</details>

## Verification

The local checks passed **37 frontend tests** and **30 Python tests**. The browser checks cover the controller, fault recovery, replay, export, keyboard navigation, reduced motion and WebGL fallback. See [testing instructions](docs/TESTING.md).

```sh
make setup test
cd web
npm ci
npm test
npm run build:site
```

| I want to… | Start here |
|---|---|
| Follow a sample from sensor to screen | [Architecture](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Controller](controller/control.py) |
| Modify the drawings or thermal model | [Web source](web/src) · [Part register](data/parts.json) · [Specification](docs/SPEC.md) |
| Review the proposed physical bench | [Limits](docs/DECISIONS.md) · [Safety](docs/SAFETY.md) · [Wiring](docs/WIRING.md) · [Commissioning record](docs/COMMISSIONING.md) |

---

<div align="center">

**Designed and built with love by [Dharmi](https://github.com/DharmiSapariya) ♥**

<sub>Engineering Clinics Capstone · Hardware Engineering · NeuraVapor</sub>

</div>

[MIT licence](LICENSE) · [Third-party credits](THIRD_PARTY.md) · [Back to top](#neuravapor)
