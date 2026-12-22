# Commissioning record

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


# Collection checklist on one page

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
