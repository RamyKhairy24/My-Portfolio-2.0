"""
Fetches Sentinel-2 cloudless (2016) satellite tiles around Alexandria for the Earth-zoom ad and stitches
one mosaic per zoom level into public/earth/z{level}.jpg (+ z{level}.json with the pixel position of the city).

Imagery: "Sentinel-2 cloudless - https://s2maps.eu by EOX IT Services GmbH
(Contains modified Copernicus Sentinel data 2016)", licensed CC BY 4.0 — credit it on screen.

usage: python tools/fetch-tiles.py
"""
import io
import json
import math
import os
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

from PIL import Image

LAT, LON = 31.2001, 29.9187  # Alexandria
LEVELS = [6, 8, 10, 12, 14]
COLS, ROWS = 7, 12  # tiles per mosaic (portrait)
URL = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg"
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "earth")
UA = {"User-Agent": "ramys-universe-video/1.0"}


def world_px(lat, lon, z):
    n = 256 * 2 ** z
    x = (lon + 180) / 360 * n
    s = math.sin(math.radians(lat))
    y = (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n
    return x, y


def fetch(z, x, y):
    for k in range(5):
        try:
            data = urllib.request.urlopen(urllib.request.Request(URL.format(z=z, x=x, y=y), headers=UA), timeout=60).read()
            return Image.open(io.BytesIO(data)).convert("RGB")
        except Exception:
            time.sleep(2 * (k + 1))
    return Image.new("RGB", (256, 256), (8, 20, 40))


os.makedirs(OUT, exist_ok=True)
for z in LEVELS:
    px, py = world_px(LAT, LON, z)
    tx0 = int(px // 256) - COLS // 2
    ty0 = int(py // 256) - ROWS // 2
    jobs = [(z, tx0 + c, ty0 + r, c, r) for r in range(ROWS) for c in range(COLS)]
    mosaic = Image.new("RGB", (COLS * 256, ROWS * 256))
    with ThreadPoolExecutor(4) as pool:
        for (zz, x, y, c, r), tile in zip(jobs, pool.map(lambda j: fetch(*j[:3]), jobs)):
            mosaic.paste(tile, (c * 256, r * 256))
    mosaic.save(os.path.join(OUT, f"z{z}.jpg"), quality=90)
    meta = {"z": z, "width": COLS * 256, "height": ROWS * 256, "cx": px - tx0 * 256, "cy": py - ty0 * 256}
    json.dump(meta, open(os.path.join(OUT, f"z{z}.json"), "w"))
    print("level", z, meta)
