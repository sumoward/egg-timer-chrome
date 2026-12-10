"""Generate an original three-note looping bell, with no external audio assets."""
import math
import struct
import wave
from pathlib import Path

destination = Path(__file__).resolve().parents[1] / 'extension' / 'audio' / 'alarm.wav'
rate = 22050
with wave.open(str(destination), 'wb') as output:
    output.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
    samples = []
    for index in range(rate * 4):
        time = index / rate
        note = int(time / .7)
        local = time - note * .7
        sample = 0
        if note < 3 and local < .6:
            frequency = (880, 1108.73, 1318.51)[note]
            envelope = min(1, local / .012) * math.exp(-5 * local)
            sample = .55 * envelope * (math.sin(2 * math.pi * frequency * local)
                                      + .2 * math.sin(4 * math.pi * frequency * local))
        samples.append(struct.pack('<h', round(sample * 32767)))
    output.writeframes(b''.join(samples))
