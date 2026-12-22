<div align="center">

# NeuraVapor

**Can heat from a server rack help recover water?**

Dewline is a membrane distillation simulator. Follow heat from a cooling loop to a membrane pore, then interrupt the flow and watch the controller respond.

[**Watch the 18-second demo**](docs/simulated.mp4)　·　[Run locally](#run-locally)　·　[Explore four views](#explore-four-views)　·　[Try a fault](#try-a-fault)

[![Simulated bench in motion, followed by the 3D rig and cooling hall. Open the full recording.](assets/demo.gif)](docs/simulated.mp4)

<sub>Recorded in the simulator · <a href="https://raw.githubusercontent.com/DharmiSapariya/NeuraVapor/main/docs/simulated.mp4">Full-resolution MP4</a> · <a href="docs/screens/1440Light.png">Still image</a></sub>

</div>

> [!IMPORTANT]
> This release runs locally with simulated sensors and actuators. Real GPIO is disabled. No water yield has been measured.

## Run locally

Use Python 3.12, Node.js 24 or newer, npm and Make. The first setup downloads dependencies. The running interface uses local assets.

```bash
git clone https://github.com/DharmiSapariya/NeuraVapor.git
cd NeuraVapor
make setup && make build && make sim
```

Open [the bench](http://127.0.0.1:8000/#bench), enter the default simulation token `test`, and select **Start**. Use **Stop** to end the run and **Ctrl+C** in the terminal to shut down the server. On macOS, you can also open [Start Dewline.command](Start%20Dewline.command) from the cloned folder.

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

## Try a fault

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

## For contributors

Run `make test` after setup and `cd web && npm test` for the model tests. The recorded checks cover [30 Python tests](docs/python-checks.txt) and [17 web tests](docs/web-checks.txt). [Browser checks](docs/TESTING.md) exercise the four views separately.

| I want to… | Start here |
|---|---|
| Follow a sample from sensor to screen | [Architecture](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Controller](controller/control.py) |
| Modify the drawings or thermal model | [Web source](web/src) · [Part register](data/parts.json) · [Specification](docs/SPEC.md) |
| Review the proposed physical bench | [Limits](docs/DECISIONS.md) · [Safety](docs/SAFETY.md) · [Wiring](docs/WIRING.md) · [Commissioning record](docs/COMMISSIONING.md) |

[MIT licence](LICENSE) · [Third-party credits](THIRD_PARTY.md) · [Back to top](#neuravapor)
