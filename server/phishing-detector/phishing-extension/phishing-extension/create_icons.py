"""
create_icons.py
Run this once to generate placeholder icons for the Chrome extension.
Requires Pillow: pip install Pillow

Usage: python create_icons.py
"""

import os

try:
    from PIL import Image, ImageDraw, ImageFont
    PIL_AVAILABLE = True
except ImportError:
    PIL_AVAILABLE = False

def make_icon(size, path):
    """Create a simple shield icon at the given size."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Background circle
    margin = size // 8
    draw.ellipse(
        [margin, margin, size - margin, size - margin],
        fill=(35, 134, 54),   # green
    )

    # Shield letter
    font_size = size // 2
    try:
        font = ImageFont.truetype("arial.ttf", font_size)
    except Exception:
        font = ImageFont.load_default()

    text = "🛡" if size >= 48 else "S"
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    x = (size - tw) // 2
    y = (size - th) // 2
    draw.text((x, y), text, fill="white", font=font)

    img.save(path, "PNG")
    print(f"  Created {path} ({size}x{size})")


def make_svg_icon():
    """Create a simple SVG icon as fallback."""
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <circle cx="64" cy="64" r="58" fill="#238636"/>
  <text x="64" y="82" font-size="64" text-anchor="middle" fill="white"
        font-family="Arial, sans-serif" font-weight="bold">S</text>
</svg>"""
    with open("extension/icons/icon.svg", "w") as f:
        f.write(svg)
    print("  Created extension/icons/icon.svg")


if __name__ == "__main__":
    os.makedirs("extension/icons", exist_ok=True)

    if PIL_AVAILABLE:
        for size in [16, 48, 128]:
            make_icon(size, f"extension/icons/icon{size}.png")
        print("\n✅ Icons created successfully!")
    else:
        # Create minimal 1x1 PNG placeholders if Pillow not available
        import struct, zlib

        def minimal_png(size, path):
            """Create a minimal valid green PNG."""
            # PNG signature
            sig = b'\x89PNG\r\n\x1a\n'
            # IHDR chunk
            ihdr_data = struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)
            ihdr_crc  = zlib.crc32(b'IHDR' + ihdr_data) & 0xffffffff
            ihdr = struct.pack('>I', 13) + b'IHDR' + ihdr_data + struct.pack('>I', ihdr_crc)
            # IDAT chunk (green pixels)
            raw = b''
            for _ in range(size):
                row = b'\x00'  # filter type
                row += b'\x23\x86\x36' * size  # RGB green #238636
                raw += row
            compressed = zlib.compress(raw)
            idat_crc = zlib.crc32(b'IDAT' + compressed) & 0xffffffff
            idat = struct.pack('>I', len(compressed)) + b'IDAT' + compressed + struct.pack('>I', idat_crc)
            # IEND chunk
            iend_crc = zlib.crc32(b'IEND') & 0xffffffff
            iend = struct.pack('>I', 0) + b'IEND' + struct.pack('>I', iend_crc)

            with open(path, 'wb') as f:
                f.write(sig + ihdr + idat + iend)
            print(f"  Created {path} ({size}x{size})")

        for size in [16, 48, 128]:
            minimal_png(size, f"extension/icons/icon{size}.png")

        print("\n✅ Placeholder icons created!")
        print("   Install Pillow for better icons: pip install Pillow")

    make_svg_icon()
