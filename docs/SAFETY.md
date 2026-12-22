# Simulation boundary

The launcher accepts simulation only. Bench scripts exit before importing hardware drivers. The watchdog heartbeat has a mocked socket test only. No equipment was commissioned.

## Outstanding bench review from Part 11.2

5. **Hardware thermal cutoff.** Add a thermal fuse or thermostat switch in series with the resistor, rated a little above the software limit. Software on a single board is not enough for a heater next to water.

8. **Measure Peltier current** before raising its duty. A TEC1-12706 class part can draw more than an L298 channel is rated for, and PWM does not reduce the peak.

9. **Never expose the Pi to the internet.** Use Tailscale.

Verify driver pull-downs during restart. Use the blank commissioning record.
