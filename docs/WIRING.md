# Proposed connections

Unverified design reference from the master specification. No connections were tested. See the commissioning record.

Net list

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

