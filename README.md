<div align="center">

<a href="#what-drives-the-vapour"><img width="100%" src="assets/dewline.svg" alt="NeuraVapor · Dewline simulator. A cross-section of the membrane distillation bench. Designed and built with love by Dharmi."></a>

# NeuraVapor

**Can heat from a server rack help recover water?**

In the cooling hall, 18 racks release heat into circulating water. On the bench, a small resistor stands in for that heat source. **Dewline** lets you explore both scales, down to a single membrane pore.

[**Watch the 18-second demo**](docs/simulated.mp4)　·　[Launch](#run-locally)　·　[Tour](#explore-four-views)　·　[Physics](#what-drives-the-vapour)　·　[Experiments](#three-experiments)　·　[Controls](#inside-the-controller)

[![Simulated bench in motion, followed by the 3D rig and cooling hall. Open the full recording.](assets/demo.gif)](docs/simulated.mp4)

<sub>Recorded in the simulator · <a href="https://raw.githubusercontent.com/DharmiSapariya/NeuraVapor/main/docs/simulated.mp4">Full-resolution MP4</a> · <a href="docs/screens/1440Light.png">Still image</a></sub>

</div>

> [!IMPORTANT]
> This release runs locally with simulated sensors and actuators. Real GPIO is disabled. No water yield has been measured.

## What we built

We wanted to answer two questions. How does a warmer feed change the driving force for evaporation? And what should the controller do when cooling or circulation fails?

The first question led to the **membrane drawing and thermal model**. The second led to the **simulated controller, fault scenarios and replay tools**. The bench and hall run separate models. Changing the rack load affects the hall plot. It never changes the bench heater.

| Follow the heat | Follow the water | Follow the evidence |
|---|---|---|
| [Compare two cooling scenarios](#1-stop-the-hall-pump) | [Look inside a pore](#what-drives-the-vapour) | [Replay a recorded run](#3-replay-a-run) |

## Run locally

Use Python 3.12, Node.js 24 or newer, npm and Make. The first setup downloads dependencies. The running interface uses local assets.

```bash
git clone https://github.com/DharmiSapariya/NeuraVapor.git
cd NeuraVapor
make setup && make build && make sim
```

Open [the bench](http://127.0.0.1:8000/#bench), enter the default simulation token `test`, and select **Start**. Use **Stop** to end the run and **Ctrl+C** in the terminal to shut down the server. On macOS, you can also open [Start Dewline.command](Start%20Dewline.command) from the cloned folder.

<details>
<summary><strong>First visit? Try the seven-stop guided walk</strong></summary>

On **Bench**, choose **Walk the process**. Use **Next** and **Back** to follow the highlighted parts. The walk works with the controller idle.

| Stop | What to look for |
|---|---|
| 01 · Heat input | The resistor represents heat that a rack would otherwise reject. |
| 02 · Block and probe | The probe reads the block. The membrane surface can be cooler. |
| 03 · Warm loop | The arrows show confirmed circulation. The liquid returns to the loop. |
| 04 · Membrane | The enlarged pore shows where the liquid surface stops. |
| 05 · Vapour | A pressure difference drives vapour across the gap. |
| 06 · Condensation | The cold plate and collection trough illustrate where water would collect. |
| 07 · Energy balance | Heater duty alone cannot establish electrical consumption or yield. |

</details>

## Explore four views

Select a screenshot to enlarge it. The view names open the corresponding screen once the simulator is running.

| [01　Bench](http://127.0.0.1:8000/#bench) | [02　Rig](http://127.0.0.1:8000/#rig) |
|---|---|
| [![Cut through the heater, water, membrane and cooling stack](docs/screens/cutaway.png)](docs/screens/cutaway.png) | [![Assembly with the Raspberry Pi selected](docs/screens/rig.png)](docs/screens/rig.png) |
| Choose **3D cutaway**. Move the depth slider to reveal the narrow passages through the membrane. | Orbit the assembly, press **E** to separate parts and select **R11** to inspect the 40-pin header. |
| **[03　Runs](http://127.0.0.1:8000/#runs)** | **[04　Hall](http://127.0.0.1:8000/#hall)** |
| [![A recorded run with duty strips and replay controls](docs/screens/runs.png)](docs/screens/runs.png) | [![Two rows of racks and a cooling circuit](docs/screens/hall.png)](docs/screens/hall.png) |
| Replay a CSV at 1×, 10× or 60×. Compare two runs to see when the heater switched off. | Set each of 18 racks to 8 kW. The hall receives 144 kW. Select **Pump stopped** and follow the temperature curve. |

<details>
<summary><strong>Open the mobile and dark-mode gallery</strong></summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screens/1440Dark.png">
  <img src="docs/screens/1440Light.png" alt="Bench dashboard in your preferred colour scheme">
</picture>

[Phone · light](docs/screens/390Light.png) · [Phone · dark](docs/screens/390Dark.png) · [Tablet](docs/screens/1024Light.png) · [Hall · phone](docs/screens/hall-mobile.png) · [Stopped pump](docs/screens/stopped.png)

</details>

### Two ways to look inside

| Change the cut depth | Separate the assembly |
|---|---|
| [![Animated section with adjustable depth and tilt](assets/cut.gif)](docs/screens/cutaway.png) | [![Animated rig separating into component groups](assets/rig.gif)](docs/screens/rig.png) |
| **Bench → 3D cutaway.** The hatched faces show where the section passes through solid material. The openings in the membrane stay visible as the depth changes. | **Rig → Explode assembly.** Separate the pump, filter, thermal stack and electronics. Reset before comparing their relative positions. |

<details>
<summary><strong>Jump straight to a component in the running simulator</strong></summary>

| Part | What it does | What to inspect |
|---|---|---|
| [R04 · Pump](http://127.0.0.1:8000/#rig/R04) | Moves the feed water | Compare commanded duty with confirmed flow. |
| [R06 · Flow sensor](http://127.0.0.1:8000/#rig/R06) | Detects circulation | Find the flow input in the pin register. |
| [R09 · PTFE filter](http://127.0.0.1:8000/#rig/R09) | Separates the warm and cold chambers | Switch to [part study](http://127.0.0.1:8000/#parts/R09) to isolate the filter. |
| [R10 · Cold stack](http://127.0.0.1:8000/#rig/R10) | Represents the cooled condensing side | Trace the path from the plate to the fins and fan. |
| [R11 · Raspberry Pi](http://127.0.0.1:8000/#rig/R11) | Represents the controller | Compare the 40-pin header with the [configured pins](controller/config.py). |

The coloured routes illustrate proposed connections. Check the [net list](docs/WIRING.md) and [part register](data/parts.json) for the design references. Dimensions and wiring await physical inspection.

</details>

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

## Three experiments

### 1. Stop the hall pump

Open [Hall](http://127.0.0.1:8000/#hall). Set **8 kW per rack**, **75% cooling**, **22 °C ambient** and **20 minutes**. Both scenarios start at 30 °C. Before you select **Pump stopped**, predict what will happen to the temperature tags.

<details>
<summary><strong>Reveal the two runs side by side</strong></summary>

| Circulating | Pump stopped |
|---|---|
| [![Hall with circulation enabled at minute 20](docs/screens/circulating.png)](docs/screens/circulating.png) | [![Same hall settings with the pump stopped](docs/screens/pump-off.png)](docs/screens/pump-off.png) |
| **33.8 °C** bulk temperature | **50.7 °C** bulk temperature |
| 12 kg/s modelled flow · 133.3 kW rejected | 0 kg/s modelled flow · 0 kW rejected |

The racks still supply **18 × 8 = 144 kW**. With the pump stopped, the model stores that energy in 2,000 kg of water. The four pipe readings disappear because there is no circulating stream to describe.

The time slider evaluates each scenario from the same initial state. Selecting **Pump stopped** at minute 20 shows twenty minutes without circulation. The model does not switch the pump off halfway through an existing trace.

[Check the assumptions](docs/HALL_MODEL.md) · [Inspect the calculation](web/src/heat.ts)

</details>

### 2. Block the bench loop

Start the bench and wait for **Flow** to show **Pass**. Open **Simulation scenarios**, choose **Blocked flow**, then watch the heater and Peltier duty bars.

<details>
<summary><strong>Reveal the expected response and fault captures</strong></summary>

The next low-flow sample switches both thermal loads off. After the startup grace period, three consecutive low-flow samples latch a fault and shut down all outputs. Restore **Normal**, wait for a valid sample and select **Clear fault**. Starting again requires a separate command.

[![Controller after a simulated flow blockage](docs/screens/blocked.png)](docs/screens/blocked.png)

| Scenario | What to check |
|---|---|
| [No cold probe](docs/screens/missing.png) | The cold reading is missing and vapour tracers stop. |
| [Sensor failure](docs/screens/failure.png) | Heating stops on the first failed read. The third consecutive failure trips the running controller. |
| [Connection lost](docs/screens/lost.png) | The interface marks the data unavailable. Stop remains visible, but delivery requires a working connection. |

</details>

### 3. Replay a run

1. In **Bench**, start a run. Wait for confirmed flow and a few temperature samples.
2. Change the setpoint to 35 °C. Watch the heater duty as the hot probe approaches the target.
3. Stop the run. In **Runs**, select its ID and drag the scrubber across the duty change.
4. Repeat at 45 °C. Select the other recording in **Compare with**. The dotted trace is the comparison run.

[![Run replay with logged samples and commanded duty](docs/screens/runs.png)](docs/screens/runs.png)

<details>
<summary><strong>Read the CSV like a lab notebook</strong></summary>

| Field | How to read it |
|---|---|
| `time`, `seq` | Timestamp and sample sequence. A collection entry can share a sequence with the last sensor sample. |
| `hot_C`, `cold_C`, `target` | Compare both probes with the requested hot-side temperature. A blank probe is missing data. |
| `flow_Lmin`, `flow_ok` | Compare the numerical reading with the controller decision. |
| `heater_duty`, `peltier_duty`, `pump_duty`, `fan_duty` | Each command is a fraction of full duty. A value of 0.6 means 60%. |
| `state`, `fault` | Match the transition to the recorded reason. |
| `collected_ml` | An entered volume. A simulation entry cannot establish physical yield. |

The electrical panel waits for voltage and current readings in [power.json](data/power.json). The hall recovery panel separately requires a verified physical run. [See the measurement contract](docs/API.md).

</details>

## Inside the controller

The browser requests a command. The Python controller checks the state and applies its interlocks. The next sample updates the drawing and the log.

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

## For contributors

Run `make test` after setup and `cd web && npm test` for the model tests. The recorded checks cover [30 Python tests](docs/python-checks.txt) and [17 web tests](docs/web-checks.txt). [Browser checks](docs/TESTING.md) exercise the four views separately.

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
