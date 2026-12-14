// Named OSM centreline segments in the same east/south metre grid as streets.py.
// Label the nearest aligned road only, never infer an address from a city name.
const cell = (x, z) => x * 1024 + z;
export function streetIndex(rows, lat, lon, city) {
  const tiles = new Map(),
    longest = new Map();
  for (const [name, x, z, u, v] of rows) {
    const len = Math.hypot(u - x, v - z);
    if (!len) continue;
    const edge = { name, x, z, len, a: (u - x) / len, b: (v - z) / len };
    for (
      let i = Math.floor((Math.min(x, u) - 10) / 40);
      i <= Math.floor((Math.max(x, u) + 10) / 40);
      i++
    )
      for (
        let j = Math.floor((Math.min(z, v) - 10) / 40);
        j <= Math.floor((Math.max(z, v) + 10) / 40);
        j++
      ) {
        const key = cell(i, j);
        if (!tiles.has(key)) tiles.set(key, []);
        tiles.get(key).push(edge);
      }
    const dx = (x + u) / 2,
      dz = (z + v) / 2;
    if (
      Math.max(Math.abs(dx), Math.abs(dz)) > 1650 ||
      len < (longest.get(name)?.len ?? 1)
    )
      continue;
    longest.set(name, { dx, dz, len });
  }
  const options = Array.from(longest, ([name, { dx, dz }]) => [
    name,
    city,
    lat - dz / 111230,
    lon + dx / 71600,
    1,
  ]);
  function nearby(x, z, h) {
    const edges = tiles.get(cell(Math.floor(x / 40), Math.floor(z / 40)));
    if (!edges) return "";
    let best = 9,
      label = "";
    const east = Math.sin(h),
      south = -Math.cos(h);
    for (const e of edges) {
      const alignment = Math.abs(e.a * east + e.b * south);
      if (alignment < 0.7) continue;
      const t = Math.max(0, Math.min(e.len, (x - e.x) * e.a + (z - e.z) * e.b));
      const d =
        Math.hypot(x - e.x - t * e.a, z - e.z - t * e.b) + 8 * (1 - alignment);
      if (d < best) {
        best = d;
        label = e.name;
      }
    }
    return label;
  }
  return { options, nearby };
}
