"""Rebuild street label segments for the two bundled ODbL extracts only.

Run at the repo root with Python 3 and mapbox-vector-tile 2.x.
The Web Mercator tile edition and local projection match streets.py.
"""
import json
import math
from pathlib import Path
from subprocess import check_output

import mapbox_vector_tile
from shapely.geometry import box, shape

SOURCE = "https://tiles.openfreemap.org/planet/20261122_124456_pt/14"
ROADS = {"minor", "primary", "secondary", "tertiary", "trunk", "motorway",
         "service", "residential", "living_street"}
ROOT = Path("public/maps")


def segments(city):
    data = json.loads((ROOT / f"{city}.json").read_text())
    phi = math.radians(data["lat"])
    x = (data["lon"] + 180) / 360 * 16384
    y = (1 - math.asinh(math.tan(phi)) / math.pi) * 8192
    scale = 40075016.686 * math.cos(phi) / 16384
    radius = 1680 / scale
    extent = box(-1680, -1680, 1680, 1680)
    lines = set()
    for i in range(math.floor(x-radius), math.floor(x+radius)+1):
        for j in range(math.floor(y-radius), math.floor(y+radius)+1):
            raw = check_output(["curl", "--compressed", "-fsSL", "--max-time", "30",
                                f"{SOURCE}/{i}/{j}.pbf"])
            tile = mapbox_vector_tile.decode(raw, default_options={
                    "y_coord_down": True,
                    "transformer": lambda u, v: ((i+u/4096-x)*scale, (j+v/4096-y)*scale)
                })
            clip = extent.intersection(box((i-x)*scale, (j-y)*scale,
                                           (i+1-x)*scale, (j+1-y)*scale))
            for feature in tile.get("transportation_name", {}).get("features", []):
                props = feature["properties"]
                name = props.get("name")
                if not name or props.get("class") not in ROADS or props.get("brunnel") == "tunnel":
                    continue
                g = shape(feature["geometry"]).intersection(clip)
                for part in getattr(g, "geoms", [g]):
                    if part.geom_type != "LineString" or part.length < 1:
                        continue
                    coords = [(round(u, 1), round(v, 1)) for u, v in part.coords]
                    for a, b in zip(coords, coords[1:]):
                        if a != b:
                            lines.add((name, *min(a, b), *max(a, b)))
    return sorted(lines)


if __name__ == "__main__":
    for city in (0, 4):
        rows = segments(city)
        assert len(rows) > 100
        print(city, len(rows), len({r[0] for r in rows}), flush=True)
        (ROOT / f"{city}-streets.json").write_text(
            json.dumps(rows, ensure_ascii=False, separators=(",", ":"))+"\n")
