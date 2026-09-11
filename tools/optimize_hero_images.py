from __future__ import print_function

from PIL import Image
from pathlib import Path


SOURCE_DIR = Path("tools/hero-source")
OUTPUT_DIR = Path("wml_static/assets/images")
SOURCES = (
    "hero-calibration-hd-v2.png",
    "hero-metals-hd.png",
    "hero-power-hd.png",
    "hero-water-hd.png",
)


for name in SOURCES:
    source = SOURCE_DIR / name
    target = OUTPUT_DIR / source.with_suffix(".webp").name
    with Image.open(str(source)) as image:
        image.convert("RGB").save(str(target), "WEBP", quality=88, method=6)
        print("Optimized {0} ({1}x{2})".format(target, image.width, image.height))
