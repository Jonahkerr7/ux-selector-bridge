#!/bin/bash
# Generate placeholder icons for the Chrome extension
# These are simple colored squares - replace with real icons later

ICON_DIR="/Users/jonah.kerr/ux-selector-bridge/packages/chrome-extension/icons"
mkdir -p "$ICON_DIR"

# Use built-in macOS sips or create minimal PNGs with python
python3 << 'PYEOF'
import struct
import zlib
import os

def create_png(width, height, color=(25, 118, 210)):
    """Create a minimal PNG with a colored square and a crosshair."""
    r, g, b = color

    # Build raw pixel data (RGBA)
    raw_data = b''
    for y in range(height):
        raw_data += b'\x00'  # filter byte
        for x in range(width):
            # Draw border and crosshair
            is_border = x < 2 or x >= width-2 or y < 2 or y >= height-2
            is_cross_h = abs(y - height//2) < 1 and x > width//4 and x < 3*width//4
            is_cross_v = abs(x - width//2) < 1 and y > height//4 and y < 3*height//4

            if is_border or is_cross_h or is_cross_v:
                raw_data += struct.pack('BBBB', 255, 255, 255, 255)
            else:
                raw_data += struct.pack('BBBB', r, g, b, 255)

    # PNG signature
    sig = b'\x89PNG\r\n\x1a\n'

    # IHDR chunk
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    ihdr_crc = zlib.crc32(b'IHDR' + ihdr_data)
    ihdr = struct.pack('>I', 13) + b'IHDR' + ihdr_data + struct.pack('>I', ihdr_crc & 0xffffffff)

    # IDAT chunk
    compressed = zlib.compress(raw_data)
    idat_crc = zlib.crc32(b'IDAT' + compressed)
    idat = struct.pack('>I', len(compressed)) + b'IDAT' + compressed + struct.pack('>I', idat_crc & 0xffffffff)

    # IEND chunk
    iend_crc = zlib.crc32(b'IEND')
    iend = struct.pack('>I', 0) + b'IEND' + struct.pack('>I', iend_crc & 0xffffffff)

    return sig + ihdr + idat + iend

icon_dir = "/Users/jonah.kerr/ux-selector-bridge/packages/chrome-extension/icons"
os.makedirs(icon_dir, exist_ok=True)

for size in [16, 48, 128]:
    png_data = create_png(size, size)
    path = os.path.join(icon_dir, f"icon{size}.png")
    with open(path, 'wb') as f:
        f.write(png_data)
    print(f"Created {path} ({len(png_data)} bytes)")

PYEOF
