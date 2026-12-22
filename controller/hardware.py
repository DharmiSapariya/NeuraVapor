import csv, hmac, os, random, signal, sys, threading, time
from datetime import datetime
from . import config

OUTS = ("pump", "peltier", "heater", "fan")


class RealHW:
    def __init__(self):
        import board, busio
        from gpiozero import PWMOutputDevice, Button
        from w1thermsensor import W1ThermSensor, Sensor
        from adafruit_ads1x15.ads1115 import ADS1115
        from adafruit_ads1x15.analog_in import AnalogIn

        self.hot_s = W1ThermSensor(Sensor.DS18B20, config.HOT_ID)
        self.cold_s = (
            W1ThermSensor(Sensor.DS18B20, config.COLD_ID) if config.COLD_ID else None
        )
        ads = ADS1115(busio.I2C(board.SCL, board.SDA))
        self.sound_ch = AnalogIn(ads, 0)
        self.water_ch = AnalogIn(ads, 1)
        self._pulses = 0
        self.flow = Button(config.PIN_FLOW)
        self.flow.when_pressed = self._tick
        pins = dict(
            pump=config.PIN_PUMP,
            peltier=config.PIN_PELTIER,
            heater=config.PIN_HEATER,
            fan=config.PIN_FAN,
        )
        self.dev = {
            n: PWMOutputDevice(p, frequency=config.PWM_HZ) for n, p in pins.items()
        }

    def _tick(self):
        self._pulses += 1

    def take_pulses(self, dt):
        n, self._pulses = self._pulses, 0
        return n

    def read_temps(self):
        hot = self.hot_s.get_temperature()
        cold = self.cold_s.get_temperature() if self.cold_s else None
        return hot, cold

    def water(self):
        return self.water_ch.value

    def sound(self):
        return self.sound_ch.value

    def set(self, name, duty):
        self.dev[name].value = duty

    def all_off(self):
        for d in self.dev.values():
            d.off()


class SimHW:
    """Fake hardware so the page and interlocks can be tried on a laptop."""

    def __init__(self):
        self.scenario = "normal"
        self.t, self.c = 25.0, 22.0
        self.duty = {n: 0.0 for n in OUTS}
        self.flow_ok = True  # set False to simulate a blocked loop

    def take_pulses(self, dt):
        lmin = (
            2.5 * self.duty["pump"]
            if self.flow_ok and self.scenario != "blocked"
            else 0
        )
        return int(lmin * config.FLOW_FACTOR * dt)

    def read_temps(self):
        self.t += self.duty["heater"] * 1.5 - 0.03 * (self.t - 25)
        if self.scenario == "failure":
            raise ValueError("simulated failure")
        return (68 if self.scenario == "overheat" else self.t), (
            None if self.scenario == "missing" else self.c
        )

    def water(self):
        return 50 if self.scenario == "low" else 800

    def sound(self):
        return 100 + random.randint(0, 20)

    def set(self, name, duty):
        self.duty[name] = duty

    def all_off(self):
        for n in OUTS:
            self.duty[n] = 0.0
