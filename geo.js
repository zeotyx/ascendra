let data = fetch("/geo.json").then((r) => r.json());
function inside(a, x, y) {
  let b = false,
    j = a.at(-1);
  for (let p of a) {
    if (
      p[1] > y != j[1] > y &&
      x < ((j[0] - p[0]) * (y - p[1])) / (j[1] - p[1]) + p[0]
    )
      b = !b;
    j = p;
  }
  return b;
}
function lookup({ grid, shapes }, y, x) {
  let flags = {};
  for (let i of grid[Math.floor(x) + "," + Math.floor(y)] || []) {
    let [k, a] = shapes[i];
    if (k == "rivers") {
      for (let p of a[0])
        if (Math.hypot(p[0] - x, p[1] - y) < 0.03) flags.river = true;
    } else if (inside(a[0], x, y) && !a.slice(1).some((r) => inside(r, x, y)))
      flags[k] = true;
  }
  return flags;
}
onmessage = async ({ data: [id, y, x, candidates] }) => {
  let db = await data,
    flags = lookup(db, y, x);
  if ((candidates && !flags.land) || (candidates && flags.lakes))
    flags.near = candidates.find((a) => {
      let f = lookup(db, a[2], a[3]);
      return f.land && !f.lakes;
    });
  postMessage([id, flags]);
};
