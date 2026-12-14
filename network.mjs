const cities = new Map();
export function resolveCity(l) {
  if (l.legacy) return;
  for (let [kind, lat, lon] of [
    [0, 50.0755, 14.4142],
    [4, 50.037, 15.779],
  ]) {
    let dx = (l.lon - lon) * 71600,
      dz = (lat - l.lat) * 111230;
    if (Math.max(Math.abs(dx), Math.abs(dz)) < 1660) {
      Object.assign(l, {
        kind,
        lat,
        lon,
        dx: l.dx ?? dx,
        dz: l.dz ?? dz,
        city: true,
      });
      return kind;
    }
  }
}
const pending = new Map();
async function fetchCity(k) {
  const base = "/maps/" + k;
  const responses = await Promise.all(
    [".json", ".bin", "-roofs.json"].map((s) => fetch(base + s)),
  );
  if (responses.some((r) => !r.ok)) throw new Error("Map download failed");
  const [data, dem, roofs] = await Promise.all([
    responses[0].json(),
    responses[1].arrayBuffer(),
    responses[2].json(),
  ]);
  if (dem.byteLength !== 181 * 181 * 2 || roofs.length !== data.b?.length)
    throw new Error("Incomplete city data");
  data.roofs = roofs;
  cities.set(k, network(data, new Int16Array(dem)));
}
export async function loadCity(l) {
  const k = resolveCity(l);
  if (k == null || cities.has(k)) return;
  if (!pending.has(k))
    pending.set(
      k,
      fetchCity(k).finally(() => pending.delete(k)),
    );
  await pending.get(k);
}
// Heading and distance to the verified lane relative to the selected pin.
export function laneOffset(l, pose) {
  const x = pose.x - (l.dx ?? 0),
    z = pose.z - (l.dz ?? 0);
  return {
    metres: Math.round(Math.hypot(x, z)),
    bearing: (Math.round((Math.atan2(x, -z) * 180) / Math.PI) + 360) % 360,
  };
}
export const cityFor = (l) => !l.legacy && cities.get(l.kind);
export function network(data, dem) {
  const cells = new Map(),
    edges = [];
  const key = (x, z) => Math.floor(x / 32) * 1024 + Math.floor(z / 32);
  for (const [w, one, line] of data.r)
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, v] = line[i],
        len = Math.hypot(u - x, v - z);
      if (len < 0.1) continue;
      const a = (u - x) / len,
        b = (v - z) / len,
        e = { x, z, a, b, w, len, one };
      edges.push(e);
      for (
        let X = Math.floor((Math.min(x, u) - 8) / 32);
        X <= Math.floor((Math.max(x, u) + 8) / 32);
        X++
      )
        for (
          let Z = Math.floor((Math.min(z, v) - 8) / 32);
          Z <= Math.floor((Math.max(z, v) + 8) / 32);
          Z++
        ) {
          let k = X * 1024 + Z;
          if (!cells.has(k)) cells.set(k, []);
          cells.get(k).push(e);
        }
    }
  const walls = new Map();
  for (const [, r, ...holes] of data.b)
    for (const ring of [r, ...holes])
      for (let i = 0; i < ring.length; i++) {
        const [x, z] = ring[i],
          [u, v] = ring[(i + 1) % ring.length],
          len = Math.hypot(u - x, v - z);
        if (len < 0.1) continue;
        const e = { x, z, a: (u - x) / len, b: (v - z) / len, len };
        for (
          let X = Math.floor((Math.min(x, u) - 2) / 32);
          X <= Math.floor((Math.max(x, u) + 2) / 32);
          X++
        )
          for (
            let Z = Math.floor((Math.min(z, v) - 2) / 32);
            Z <= Math.floor((Math.max(z, v) + 2) / 32);
            Z++
          ) {
            let k = X * 1024 + Z;
            if (!walls.has(k)) walls.set(k, []);
            walls.get(k).push(e);
          }
      }
  function clearance(x, z, r) {
    for (let e of walls.get(key(x, z)) || []) {
      let u = x - e.x,
        v = z - e.z,
        t = Math.max(0, Math.min(e.len, u * e.a + v * e.b));
      if ((u - t * e.a) ** 2 + (v - t * e.b) ** 2 < r * r) return false;
    }
    return true;
  }
  // Terrace the DEM along each roadway to temper roof and riverbank artifacts.
  const filtered = Float32Array.from(dem);
  for (let j = 1; j < 180; j++)
    for (let i = 1; i < 180; i++) {
      let x = (i - 90) * 20,
        z = (j - 90) * 20,
        k = i + 181 * j;
      let q = 0,
        sum = 0;
      for (let v = -4; v <= 4; v++)
        for (let u = -4; u <= 4; u++) {
          if (i + u < 0 || i + u > 180 || j + v < 0 || j + v > 180) continue;
          let w = Math.exp(-(u * u + v * v) / 10);
          q += w;
          sum += dem[k + u + 181 * v] * w;
        }
      const weight =
        data.lon === 14.4142
          ? Math.exp(
              -((Math.abs(x - 0.13 * z) / 178) ** 2) - (Math.abs(z) / 670) ** 4,
            )
          : 0;
      // Reduce crossfall near the Vltava where mixed water and urban DEM pixels create false banks.
      filtered[k] = (sum / q) * (1 - weight * 0.86) + weight * 0.86 * 1940;
    }
  dem = filtered;
  function elevation(x, z) {
    let u = Math.max(0, Math.min(179.99, x / 20 + 90)),
      v = Math.max(0, Math.min(179.99, z / 20 + 90)),
      i = Math.floor(u),
      j = Math.floor(v),
      k = i + j * 181;
    u -= i;
    v -= j;
    return (
      ((dem[k] * (1 - u) + dem[k + 1] * u) * (1 - v) +
        (dem[k + 181] * (1 - u) + dem[k + 182] * u) * v) /
      10
    );
  }
  const zero = elevation(0, 0),
    height = (x, z) => elevation(x, z) - zero;
  function valid(x, z) {
    if (Math.max(Math.abs(x), Math.abs(z)) > 1675) return false;
    for (let e of cells.get(key(x, z)) || []) {
      let u = x - e.x,
        v = z - e.z,
        t = Math.max(0, Math.min(e.len, u * e.a + v * e.b));
      if ((u - t * e.a) ** 2 + (v - t * e.b) ** 2 < (e.w * 0.5 + 0.19) ** 2)
        return true;
    }
    return false;
  }
  function clear(x, z, h) {
    let a = Math.sin(h),
      b = -Math.cos(h);
    for (let i of [-1.7, 0, 1.7])
      if (!clearance(x + i * a, z + i * b, 1.38)) return false;
    for (let i of [-1.76, 0, 1.76])
      for (let s of [-0.94, 0.94])
        if (!valid(x + i * a - s * b, z + i * b + s * a)) return false;
    return true;
  }
  function spawn(dx = 0, dz = 0) {
    if (!dx && !dz && data.lon === 14.4142) dz = -115;
    let best = Infinity,
      pose;
    for (const e of edges) {
      if (e.len < 9) continue;
      let t = Math.max(
          4,
          Math.min(e.len - 4, (dx - e.x) * e.a + (dz - e.z) * e.b),
        ),
        off = e.one ? 0 : e.w * 0.205;
      let x = e.x + t * e.a - off * e.b,
        z = e.z + t * e.b + off * e.a,
        h = Math.atan2(e.a, -e.b);
      let score =
        Math.hypot(x - dx, z - dz) +
        Math.max(0, 42 - e.len) * 0.65 +
        (e.w < 5 ? 22 : 0);
      if (
        score < best &&
        clear(x, z, h) &&
        clearance(x, z, 3) &&
        clearance(x - 6 * e.a, z - 6 * e.b, 1.65)
      ) {
        pose = { x, z, h, y: height(x, z) };
        best = score;
      }
    }
    return pose;
  }
  return { data, edges, clearance, height, elevation, clear, valid, spawn };
}
