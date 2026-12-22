# Cooling hall

Everything in this view is simulated. The layout is invented. The rack grid is spaced at 600 mm. The model contains two rows of nine racks, one distribution unit, a three-fan dry cooler and the same bench geometry used by the Rig view. The assumed bench footprint is 840 × 480 mm. The inset is magnified independently. No physical survey has been supplied.

## Scenario controls

Rack load applies equally to 18 racks. Cooling sets effective conductance. Ambient air sets the sink temperature. The time slider evaluates a new scenario from the initial conditions. Changing a slider recomputes the entire curve. Pump stopped makes the flow and heat rejection zero and removes temperature tags for the pipes. The bulk curve in that case illustrates stored heat under a lumped assumption. It cannot predict local temperatures in stagnant pipes.

## Thermal model

Part 8 references three equations in Part 10 which are absent in the supplied text. The following assumptions are explicit additions for the simulator. See web/src/heat.ts.

1. Heat input Q = 18 × rack load in kW. All electrical rack load is assumed to enter the coolant.
2. Heat rejection R = UA × (T − ambient air temperature). UA at full cooling is assumed to be 15 kW/K and varies linearly with percentage. With hotter ambient air the model permits heat gain.
3. Storage obeys M cp dT/dt = Q − R. M is assumed to be 2,000 kg. cp is assumed to be 4.18 kJ/(kg K). Initial temperature is assumed to be 30 °C.

For positive UA the solution is T = ambient + Q/UA + (30 − ambient − Q/UA) exp(−UA t/(M cp)). At zero conductance the solution is 30 + Q t/(M cp). Samples are one minute apart, with t in seconds. The temperature range above 95 °C is flagged because the model omits phase change.

Rack supply is T. The return rise is Q/(flow × cp). The cooler inlet is assumed to be 2 K below the rack return. The cooler outlet is lower by R/(flow × cp). Both loops assume 12 kg/s when circulating. The four temperatures are snapshots from a simplified bulk balance. Pipe delays, efficiency maps and fluid properties versus temperature are omitted.

## Recovery

No measured yield yet. The simulated collection field cannot supply recovery data. To display the arithmetic after an independently verified physical run, data/recovery.json accepts a single record with source set to live and positive ml, hours and watts. Use a blank-corrected volume and mean heater power. Rebuild the web app after editing data. Source provenance must be checked by the operator. This projection assumes proportional scaling with 50 percent usable heat. It does not establish plant performance.
