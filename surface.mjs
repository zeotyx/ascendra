export const mod = (a, b) => a - b * Math.round(a / b);
export function surface(loc) {
  const pr = loc.kind === 0,
    lake = loc.kind === 1,
    jp = loc.kind === 2,
    city = pr || jp || loc.city,
    river = pr || loc.river,
    water = river || lake;
  const spacing = jp ? 66 : city ? 106 : 350,
    span = lake ? 620 : 212;
  const street = (x) =>
    water && x < -span / 2 ? mod(x + span, spacing) : mod(x, spacing);
  const cross = (x, z) => Math.abs(mod(z + 58, spacing)) < 5.4;
  const bridge = (z) => river && Math.abs(mod(z + 58, spacing * 4)) < 4.96;
  const valid = (x, z) =>
    water && x < -5.3 && x > -span + 5.3
      ? bridge(z)
      : Math.abs(street(x)) < 5.35 || cross(x, z);
  const grade = city || water ? 0 : loc.kind === 3 ? 1.9 : 2.9;
  const height = (x, z) =>
    grade *
    (Math.sin(z / 89) + 0.42 * Math.sin(z / 45) + 0.78 * Math.sin(x / 92));
  const clear = (x, z, h) => {
    let c = Math.cos(h),
      s = Math.sin(h);
    for (let a of [-0.97, 0.97])
      for (let b of [-2.26, 0, 2.26])
        if (!valid(x + c * a - s * b, z + s * a + c * b)) return false;
    return true;
  };
  return { spacing, span, street, cross, valid, bridge, clear, height, grade };
}
export function suspension(p, ground, dt, accel) {
  let s = Math.sin(p.h),
    c = Math.cos(p.h),
    sum = 0,
    roll = 0,
    pitch = 0;
  let wheels = (p.contacts ??= [0, 0, 0, 0]),
    i = 0;
  for (let a of [-0.846, 0.846])
    for (let b of [-1.33, 1.33]) {
      let x = p.x + c * a - s * b,
        z = p.z + s * a + c * b;
      let y =
        ground(x, z) +
        0.002 * Math.sin(x * 3 + z * 2) +
        0.0015 * Math.sin(z * 4.4);
      wheels[i++] = y;
      sum += y;
      roll += y * Math.sign(a);
      pitch -= y * Math.sign(b);
    }
  let target = sum / 4;
  p.y ??= target;
  p.vy ??= 0;
  p.vy += ((target - p.y) * 224 - 23 * p.vy) * dt;
  p.y += p.vy * dt;
  p.pitch ??= 0;
  p.roll ??= 0;
  p.pitch +=
    (pitch / 5.32 + accel * 0.002 - p.pitch) * (1 - Math.exp(-dt * 11));
  p.roll +=
    (roll / 3.384 + p.steer * p.v * 0.006 - p.roll) * (1 - Math.exp(-dt * 10));
  return pitch / 5.32;
}
