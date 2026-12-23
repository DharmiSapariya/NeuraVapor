# NeuraVapor engineering reference

This catalogue describes the design intent and proposed bench. See [implementation limits](DECISIONS.md) and [commissioning status](COMMISSIONING.md) before interpreting any dimensions or procedures. Original part numbers are retained for the inspector.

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

<a id="R01"></a>

### R01 Base plate

**Placement.** Under everything.
**Collect.** Bench area dimensions from K13.
**Build.** Thin plate with a 50 mm grid etched as L6 lines and an origin triad at the corner used for measuring.
**Data.** None.
**Done when.** Every part sits on it at its measured position and none intersect.

<a id="R02"></a>

### R02 Water tank

**Placement.** Start of the water loop.
**Collect.** K12, photograph, fill line.
**Build.** Open sectioned box, liquid face with short horizontal hatch, fill line marked.
**Data.** `water` raw value and its threshold.
**Behaviour.** The liquid level is drawn at a fixed height. A side gauge shows the raw sensor number against the threshold 200, with "Raw value, not a volume". Converting raw counts to height is not allowed until calibrated at two or more levels.
**Done when.** A raw value below threshold turns the gauge `--fault` and names the trip.

<a id="R03"></a>

### R03 Level sensor

**Placement.** Inside the tank.
**Collect.** Depth of insertion.
**Build.** Flat board with the exposed tracks drawn as parallel lines, three leads.
**Data.** `water`, `calibrated.water`.
**Behaviour.** Selection shows wiring: supply 3.3 V, ground, signal to ADS1115 A1, and the commissioning note that it reads low.
**Done when.** The note comes from `status.json`, not from text hard coded in the scene.

<a id="R04"></a>

### R04 Pump

**Placement.** After the tank.
**Collect.** K09, printed voltage, measured current.
**Build.** Motor cylinder and pump head, inlet and outlet stubs, a flow arrow.
**Data.** `duty.pump`.
**Behaviour.** Selection shows driver 1 channel A, GPIO18, duty limits 40 to 100 percent once implemented.
**Done when.** The arrow agrees with the real outlet.

<a id="R05"></a>

### R05 Tubing runs

**Placement.** Between all water parts.
**Collect.** K11 and the route from photographs.
**Build.** `TubeGeometry` along Catmull-Rom curves, outline only, with an inner dashed `Line2` as the water.
**Data.** `flow`.
**Behaviour.** Dashes move with flow and stop with no flow. Each run has an id so a troubleshooting step can highlight "the tube between pump and sensor".
**Done when.** The loop is closed and every run connects two named ports.

<a id="R06"></a>

### R06 Flow sensor

**Placement.** After the pump.
**Collect.** K10, datasheet pulse factor, minimum rated flow.
**Build.** Housing with a section window showing a six blade turbine and the Hall sensor above it. A direction arrow moulded on the body.
**Data.** `flow`, `calibrated.flow`.
**Behaviour.** Turbine rotates at a rate proportional to flow. The label shows pulses per second computed as `flow * 7.5`. At 1.87 L/min that is 14.0 Hz. A note states the rated minimum of about 1 L/min.
**Done when.** With zero pulses the turbine is still, and the commissioning note is visible.

<a id="R07"></a>

### R07 Water block and resistor assembly

**Placement.** After the flow sensor.
**Build.** Reuse M07 and M08 geometry through the same factory functions. Never model a part twice.
**Data.** `hot`, `duty.heater`.
**Done when.** A change to the block geometry changes both views.

<a id="R08"></a>

### R08 Hot syringe

**Placement.** After the block, returning to the tank.
**Build.** Full syringe body with in and out stubs, graduations, and the tip leading upward to the filter.
**Data.** `hot` tint.
**Behaviour.** Selection offers "Open section", which jumps to the membrane view.
**Done when.** The return tube is distinct from the vapour tip.

<a id="R09"></a>

### R09 PTFE filter

**Placement.** On the syringe tip.
**Collect.** K03.
**Build.** Disc housing in two halves with the membrane visible in an exploded state.
**Data.** None.
**Behaviour.** Selection shows nominal pore size and links to inset M12.
**Done when.** The vapour path passes through it and nothing else crosses.

<a id="R10"></a>

### R10 Cold syringe and Peltier stack

**Placement.** End of the vapour path.
**Build.** Syringe lying on the cold face, then ceramic, pellets, ceramic, sink, fan, exactly in that order. Reuse M21 and M22.
**Data.** `cold`, `duty.peltier`, `duty.fan`.
**Behaviour.** Explode separates the stack along its own axis, which is the one place in this view where a numbered sequence is correct.
**Done when.** The stack order matches the photograph.

<a id="R11"></a>

### R11 Raspberry Pi Zero 2 W

**Placement.** At the front edge.
**Collect.** Board is 65 by 30 mm. Confirm against the datasheet.
**Build.** Board outline, the 40 pin header as 40 instanced pins, SoC block, USB power inlet. No logos.
**Data.** `sample_age_s` and link state.
**Behaviour.** Used pins are filled and labelled with BCM number and function. Unused pins are outline. Selection opens the pinout plot I08. A second label states "Powered from its own USB charger".
**Done when.** Pins 4, 17, 18, 13, 12, 19, 2 and 3 are on the correct physical positions. A test compares against a pin table.

<a id="R12"></a>

### R12 Driver boards

**Placement.** Behind the Pi.
**Collect.** Exact module variant and its printed current rating.
**Build.** Board, black finned heat sink, screw terminals labelled OUT1 to OUT4, header labelled ENA, IN1, IN2, IN3, IN4, ENB.
**Data.** `duty` per channel.
**Behaviour.** An active channel outlines its terminals in `--water`. Selection shows the roughly 2 V drop and the 2 A rating with a source.
**Done when.** Driver 1 carries pump and Peltier, driver 2 carries resistor and fan.

<a id="R13"></a>

### R13 ADS1115 module

**Placement.** Beside the Pi.
**Build.** Small board with ten pads, A0 and A1 wired.
**Data.** `sound`, `water`.
**Behaviour.** Selection shows address 0x48 and both raw values.
**Done when.** No unused analog channel shows a value.

<a id="R14"></a>

### R14 Sound sensor

**Placement.** Near the pump.
**Build.** Board with microphone can.
**Data.** `sound`, `calibrated.sound`.
**Behaviour.** Shows raw counts. A decibel figure appears only with the word "Uncalibrated" until a comparison with a meter is recorded.
**Done when.** No screen shows a bare dB number.

<a id="R15"></a>

### R15 Power supplies and fuse

**Placement.** At the back, outside the water area.
**Collect.** Labels of both adapters.
**Build.** Two adapter boxes and an inline fuse drawn as a standard symbol in a clear tube.
**Data.** None. Nothing measures the supply.
**Behaviour.** Selection states which load each supplies.
**Done when.** The drawing shows no live voltage, only nameplate values.

<a id="R16"></a>

### R16 Thermal cutoff

**Placement.** In series with the resistor, touching the block.
**Collect.** The part once bought, with its trip temperature.
**Build.** Small disc thermostat symbol and body.
**Data.** None.
**Behaviour.** Until fitted it is drawn dashed with the label "Not fitted yet". This keeps a safety gap visible instead of hidden.
**Done when.** It turns solid only when a person sets `fitted: true` in `rig.json` after installing it.

<a id="R17"></a>

### R17 Signal wiring layer

**Placement.** Toggle "Signals".
**Collect.** Wire colours as built.
**Build.** Orthogonal routes with 90 degree bends, one net per signal, junction dots, hop arcs where nets cross without joining.
**Data.** Pulse markers travel a net only when that signal is active.
**Behaviour.** Hovering a net highlights both ends and prints "GPIO18 to driver 1 ENA".
**Done when.** It can be used to wire the bench from scratch, checked by doing a wire by wire review against the real rig.

<a id="R18"></a>

### R18 Power wiring layer

**Placement.** Toggle "Power".
**Build.** Heavier lines, solid for 12 V, chain for ground, with the single common ground point drawn as a star.
**Behaviour.** A caption states that the 12 V side never touches GPIO.
**Done when.** Every ground returns to the star point.

<a id="R19"></a>

### R19 Protection components

**Placement.** On the signal layer.
**Build.** Standard symbols: 4.7 kΩ pull-up on 1-Wire, the flow signal divider from 5 V to 3.3 V, and 10 kΩ pull-downs on each driver enable pin.
**Collect.** Measured values as fitted.
**Behaviour.** Anything not yet fitted is dashed with "Not fitted yet".
**Done when.** The divider output computes to 3.3 V or less from the fitted values.

<a id="R20"></a>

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
