"""Generate original antialiased egg icons using only Python's standard library."""
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def color_at(x, y):
    # Terracotta tile, an asymmetric oval white, and a golden yolk.
    if max(abs(x), abs(y)) > 1:
        return (0, 0, 0, 0)
    if abs(x) > .72 and abs(y) > .72 and (abs(x) - .72) ** 2 + (abs(y) - .72) ** 2 > .28 ** 2:
        return (0, 0, 0, 0)
    if (x / (.47 - .09 * -y)) ** 2 + ((y + .01) / .72) ** 2 < 1:
        if (x / .255) ** 2 + ((y - .21) / .27) ** 2 < 1:
            return (239, 168, 34, 255)
        return (255, 250, 232, 255)
    return (153, 69, 38, 255)


def chunk(kind, data):
    return struct.pack('!I', len(data)) + kind + data + struct.pack('!I', zlib.crc32(kind + data))


for size in (16, 32, 48, 128):
    # The store's 128px icon uses 96px artwork plus 16px transparent padding.
    padding = 16 if size == 128 else 0
    artwork_size = size - padding * 2
    rows = bytearray()
    for py in range(size):
        rows.append(0)
        for px in range(size):
            samples = [color_at(2 * (px - padding + (sx + .5) / 4) / artwork_size - 1,
                                2 * (py - padding + (sy + .5) / 4) / artwork_size - 1)
                       for sx in range(4) for sy in range(4)]
            rows.extend(round(sum(p[c] for p in samples) / 16) for c in range(4))
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('!IIBBBBB', size, size, 8, 6, 0, 0, 0))
    png += chunk(b'IDAT', zlib.compress(rows)) + chunk(b'IEND', b'')
    (ROOT / 'extension' / 'icons' / f'egg-{size}.png').write_bytes(png)
