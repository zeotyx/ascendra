export const wrap = (x) => ((((x + 540) % 360) + 360) % 360) - 180;
export function geo(lat, lon, x, z) {
  let s = Math.sin((lat * Math.PI) / 180),
    q = 1 - 0.00669438 * s * s,
    n = 6378137 / Math.sqrt(q);
  let y = lat - (z * 180) / Math.PI / ((n * 0.99330562) / q);
  return [
    Math.abs(y) > 90 ? Math.sign(y) * (180 - Math.abs(y)) : y,
    wrap(
      lon +
        (x * 180) /
          Math.PI /
          n /
          Math.max(0.00001, Math.cos((lat * Math.PI) / 180)) +
        (Math.abs(y) > 90 ? 180 : 0),
    ),
  ];
}
export function step(p, gas, turn, hand, grip, dt, valid, slope = 0) {
  let { v, h } = p;
  p.steer +=
    ((turn * 0.57) / (1 + v * v * 0.002) - p.steer) * (1 - Math.exp(-9 * dt));
  let a = gas * v < 0 ? 14 : gas < 0 ? 5 : 9;
  v += dt * (gas * a * grip - 0.00093 * v * Math.abs(v) - slope * 9.81);
  v =
    Math.sign(v) *
    Math.max(0, Math.abs(v) - dt * (hand ? 10 : gas ? 0.15 : 1.55));
  v = Math.max(-17, Math.min(91, v));
  let yaw =
    Math.min(
      (11 * grip) / Math.max(1, Math.abs(v)),
      Math.abs((v * Math.tan(p.steer)) / 2.66),
    ) * Math.sign(p.steer * v);
  h += yaw * dt * (hand ? 1.55 : 1);
  p.slip +=
    ((-yaw * Math.abs(v) * (hand ? 0.58 : 0.055)) / grip - p.slip) *
    (1 - Math.exp(-dt * (hand ? 2 : 8)));
  let x = p.x + (v * Math.sin(h) + p.slip * Math.cos(h)) * dt,
    z = p.z + (-v * Math.cos(h) + p.slip * Math.sin(h)) * dt;
  if (valid(x, z, h)) {
    Object.assign(p, { x, z, h, v });
  } else {
    p.v = -v * 0.16;
    p.slip = 0;
  }
}
