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
// Approximate early V12 coupe driveline, SI units. Ratios and losses are
// simulation tuning. The same shaft speed drives the HUD, sound and wheels.
const ratios = [3.09, 2.105, 1.565, 1.241, 1.065, 0.939];
const mass = 1650,
  radius = 0.34,
  finalDrive = 3.36;
const shaftSpeed = (v, ratio) =>
  (Math.abs(v) * ratio * finalDrive * 30) / (Math.PI * radius);
export function driveline(p) {
  const ratio = p.v < 0 ? 2.85 : ratios[p.ratioIndex ?? 0];
  const rpm = Math.round(Math.max(870, Math.min(8200, shaftSpeed(p.v, ratio))));
  const gear =
    Math.abs(p.v) < 0.1 ? "N" : p.v < 0 ? "R" : (p.ratioIndex ?? 0) + 1;
  return { gear, rpm };
}
function engine(p, dt) {
  let index = p.ratioIndex ?? 0;
  p.shift = Math.max(0, (p.shift ?? 0) - dt);
  if (p.v <= 0) index = 0;
  else if (!p.shift) {
    if (index < 5 && shaftSpeed(p.v, ratios[index]) > 7800) {
      index++;
      p.shift = 0.19;
    } else if (index > 0 && shaftSpeed(p.v, ratios[index - 1]) < 6450) {
      index--;
      p.shift = 0.09;
    }
  }
  p.ratioIndex = index;
  const ratio = ratios[index];
  const rpm = Math.max(2700, shaftSpeed(p.v, ratio));
  // Clutch slip at launch, peak torque near 5400, then power-limited.
  const torque = Math.max(
    0,
    Math.min(
      650 - 0.00001 * (rpm - 5400) ** 2,
      (426000 * 30) / (Math.PI * rpm),
    ),
  );
  const coupling = 0.83 + 0.17 * Math.min(1, Math.abs(p.v) / 21);
  return (
    ((coupling * torque * ratio * finalDrive * 0.85) / (mass * radius)) *
    (p.shift ? 0.18 : 1)
  );
}
export function step(p, gas, turn, hand, grip, dt, valid, slope = 0) {
  let { v, h } = p;
  const speed = Math.abs(v),
    traction = 11 * grip;
  p.steer +=
    ((turn * 0.57) / (1 + v * v * 0.002) - p.steer) * (1 - Math.exp(-9 * dt));
  const engineAcceleration = engine(p, dt);
  const braking = gas * v < 0;
  const request = hand
    ? -Math.sign(v) * 8.5
    : gas * (braking ? 12.4 : gas < 0 ? 5 : engineAcceleration);
  // Reserve lateral authority under heavy braking. Limit simultaneous tire
  // demands to the friction circle, including on wet roads.
  const lateral = (speed * speed * Math.tan(p.steer)) / 2.66;
  const corner = Math.min(1, Math.abs(lateral) / traction);
  const limit =
    traction * Math.sqrt(1 - (corner * (braking ? 0.52 : 0.72)) ** 2);
  const applied = Math.max(-limit, Math.min(limit, request));
  const remaining = Math.sqrt(
    Math.max(0, traction * traction - applied * applied),
  );
  const drag = (0.5 * 1.225 * 0.7 * speed * speed) / mass;
  const rolling = 0.15 + (!gas && !hand ? Math.min(1.45, speed * 0.056) : 0);
  v += dt * (applied - slope * 9.81);
  v = Math.sign(v) * Math.max(0, Math.abs(v) - dt * (drag + rolling));
  if ((braking || hand) && v * p.v <= 0) v = 0;
  v = Math.max(-17, Math.min(91, v));
  const yaw =
    Math.sign(p.steer * v) *
    Math.min(
      remaining / Math.max(1, speed),
      Math.abs((v * Math.tan(p.steer)) / 2.66),
    );
  h += yaw * dt * (hand ? 1.55 : 1);
  p.slip +=
    ((-yaw * Math.abs(v) * (hand ? 0.58 : 0.055)) / grip - p.slip) *
    (1 - Math.exp(-dt * (hand ? 2 : 8)));
  if (hand && Math.abs(v) < 0.05) p.slip = 0;
  const dx = (v * Math.sin(h) + p.slip * Math.cos(h)) * dt;
  const dz = (-v * Math.cos(h) + p.slip * Math.sin(h)) * dt;
  // Sweep in substeps at high speed. Never commit a rejected pose.
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.28));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (!valid(p.x + dx * t, p.z + dz * t, p.h + (h - p.h) * t)) {
      p.v = Math.abs(v) < 1 ? 0 : -v * 0.12;
      p.slip = 0;
      p.acceleration = 0;
      return;
    }
  }
  p.acceleration = (v - p.v) / dt;
  p.x += dx;
  p.z += dz;
  p.h = h;
  p.v = v;
}
