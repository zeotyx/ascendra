import * as T from "three/webgpu";
import { uniform, texture, positionLocal, bumpMap, vec2 } from "three/tsl";

export const saturation = uniform(0),
  precipitation = uniform(0);
const fade = (x: number, y: number, rate: number, dt: number) =>
  T.MathUtils.lerp(x, y, 1 - Math.exp(-rate * dt));

// Reuse a bounded set of physical lights. The wide-area baked irradiance
// remains beyond the local lights' reach. Fade out before reassigning slots.
export function streetLights(scene: T.Scene) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext("2d"),
    halo = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [t, a] of [
    [0, 1],
    [0.06, 0.47],
    [0.24, 0.14],
    [0.6, 0.035],
    [1, 0],
  ])
    halo.addColorStop(t, "rgba(255,255,255," + a + ")");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 96, 96);
  const map = new T.CanvasTexture(canvas);
  const slots = Array.from({ length: 6 }, (_, i) => {
    const lamp = new T.PointLight(0xffcf92, 0, i < 4 ? 23 : 9, 2);
    const mist = new T.Sprite(
      new T.SpriteMaterial({
        map,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    mist.scale.setScalar(4.6);
    lamp.add(mist);
    return { lamp, mist, site: null, shop: i >= 4 };
  });
  let owner,
    sites = [],
    last = new T.Vector3(Infinity, 0, 0);
  return (group, eye, night, dt) => {
    if (group !== owner) {
      owner = group;
      last.x = Infinity;
      sites = group.userData.sources || [];
      for (const slot of slots) {
        slot.site = null;
        slot.lamp.intensity = 0;
        slot.lamp.removeFromParent();
        if (night && sites.length) scene.add(slot.lamp);
      }
    }
    if (!night || !sites.length) return;
    if (last.distanceToSquared(eye) > 4) {
      last.copy(eye);
      for (const site of sites) site.score = site.point.distanceToSquared(eye);
      sites.sort((a, b) => a.score - b.score);
      for (const shop of [false, true]) {
        const wanted = sites
          .filter((site) => site.shop === shop && site.score < 60 ** 2)
          .slice(0, shop ? 2 : 4);
        for (const slot of slots.filter((s) => s.shop === shop)) {
          if (!wanted.includes(slot.site)) slot.site = null;
        }
        for (const site of wanted) {
          if (slots.some((s) => s.site === site)) continue;
          const slot = slots.find((s) => s.shop === shop && !s.site);
          slot.site = site;
        }
      }
    }
    for (const { lamp, mist, site, shop } of slots) {
      const changed = site && !lamp.position.equals(site.point);
      if (changed && lamp.intensity < 1) {
        lamp.position.copy(site.point);
        lamp.color.setHex(site.color);
        mist.material.color.copy(lamp.color);
      }
      lamp.intensity = fade(
        lamp.intensity,
        !site || !lamp.position.equals(site.point) ? 0 : shop ? 38 : 235,
        changed ? 14 : 6,
        dt,
      );
      mist.visible = !shop;
      mist.material.opacity =
        lamp.intensity * (0.0011 + 0.002 * precipitation.value);
    }
  };
}

// World-locked falling drops. Recycle the volume around the eye, skip the
// cabin and stop particles at the terrain. Long axes follow wind and velocity.
export function weather(scene, car) {
  // Beads in object space keep their registration as the vehicle turns.
  const beads = document.createElement("canvas");
  beads.width = beads.height = 512;
  const brush = beads.getContext("2d");
  brush.fillStyle = "#000";
  brush.fillRect(0, 0, 512, 512);
  let state = 92;
  const random = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 1150; i++) {
    const x = random() * 512,
      y = random() * 512,
      r = 0.9 + random() ** 4 * 4.9;
    const spot = brush.createRadialGradient(x, y, 0, x, y, r);
    spot.addColorStop(0, "#fff");
    spot.addColorStop(0.7, "#aaa");
    spot.addColorStop(1, "#0000");
    brush.fillStyle = spot;
    brush.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const beadMap = new T.CanvasTexture(beads);
  beadMap.wrapS = beadMap.wrapT = T.RepeatWrapping;
  const layer = texture(
    beadMap,
    vec2(
      positionLocal.x.add(positionLocal.y.mul(0.48)),
      positionLocal.z.add(positionLocal.y.mul(1.38)),
    ).mul(2.6),
  );
  for (const [index, strength] of [
    [0, 0.00048],
    [1, 0.0011],
  ]) {
    const material = car.reflective[index];
    material.clearcoatNormalNode = bumpMap(layer.r, saturation.mul(strength));
    if (index === 1)
      material.opacityNode = layer.r
        .mul(saturation)
        .mul(0.49)
        .add(material.opacity);
  }
  const count = 3400,
    spray = 970;
  const geo = new T.BufferGeometry(),
    positions = new Float32Array((count + spray) * 12),
    uv = [],
    idx = [],
    colors = new Float32Array((count + spray) * 16);
  let seed = 34171;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const drops = Array.from({ length: count + spray }, (_, i) => {
    const v = i * 4;
    idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    const brightness = 0.17 + rand() ** 3 * 0.83;
    return [rand() * 40, rand() * 13, rand() * 40, rand(), brightness];
  });
  const pos = new T.BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute("position", pos);
  geo.setIndex(idx);
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const tint = new T.BufferAttribute(colors, 4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute("color", tint);
  const c = document.createElement("canvas");
  c.width = 16;
  c.height = 64;
  const g = c.getContext("2d");
  g.scale(8, 32);
  const grad = g.createRadialGradient(1, 1, 0, 1, 1, 1);
  grad.addColorStop(0, "white");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 2, 2);
  const mat = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(c),
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    blending: T.AdditiveBlending,
  });
  mat.forceSinglePass = true;
  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const wrap = (v, m) => v - m * Math.floor(v / m);
  let clock = 0;
  return (wet, dt, cam, p, land, cx, cz, night) => {
    clock += dt;
    precipitation.value = fade(precipitation.value, wet ? 1 : 0, 1.9, dt);
    saturation.value = fade(
      saturation.value,
      wet ? 1 : 0,
      wet ? 0.84 : 0.088,
      dt,
    );
    const film = saturation.value,
      rain = precipitation.value;
    car.reflective[0].clearcoatRoughness = 0.072 - 0.046 * film;
    car.reflective[0].roughness = 0.235 - 0.104 * film;
    mesh.visible = rain > 0.004 || (film > 0.01 && Math.abs(p.v) > 2);
    if (!mesh.visible) return;
    const wind = 2.3 + Math.sin(clock * 0.69) * 0.76;
    mat.opacity = (night ? 0.36 : 0.52) * Math.max(rain, film * 0.62);
    const { x: X, y: Y, z: Z } = cam.position,
      rx = cam.matrixWorld.elements[0],
      rz = cam.matrixWorld.elements[2];
    const cos = Math.cos(p.h),
      sin = Math.sin(p.h);
    let n = 0;
    for (let i = 0; i < drops.length; i++) {
      const [a, b, c, q, brightness] = drops[i];
      let alpha = 1;
      let x, y, z, w, h, dx, dz;
      if (i < count) {
        if (q > rain) continue;
        y = wrap(b - clock * (8 + q * 4), 13);
        x = wrap(a - y * wind * 0.1 - X - cx + 20, 40) - 20 + X;
        z = wrap(c - y * 0.057 - Z - cz + 20, 40) - 20 + Z;
        const u = x + cx - p.x,
          v = z + cz - p.z;
        if (
          y < 1.38 &&
          Math.abs(u * cos + v * sin) < 1.07 &&
          Math.abs(v * cos - u * sin) < 2.39
        )
          continue;
        y += p.y || 0;
        if (y < Y - 0.25 && y < land.height(x + cx, z + cz) + 0.025) continue;
        const d = Math.hypot(X - x, Y - y, Z - z);
        if (d < 1.35) continue;
        w = 0.002 + 0.00083 * d;
        h = 0.071 + 0.126 * q;
        dx = -h * wind * 0.1;
        dz = -0.057 * h;
      } else {
        const speed = Math.min(1, Math.abs(p.v) / 20);
        if (speed < 0.1 || q > film) continue;
        const age = wrap(clock * 3.1 + b, 1),
          u = (i % 2 ? 1 : -1) * (0.84 + (a / 40 - 0.35) * age),
          v = 1.6 + age * speed * 3.8;
        x = p.x - cx + u * cos - v * sin;
        z = p.z - cz + u * sin + v * cos;
        y = (p.y || 0) + 0.07 + age * (1 - age) * speed * c * 0.055;
        w = 0.022 + age * 0.068;
        h = w * 0.96;
        alpha = 0.061 * speed * (1 - age) ** 1.85;
        dx = -sin * w * 2.7;
        dz = cos * w * 2.7;
      }
      for (const sign of [-1, 1, 1, -1]) {
        tint.setXYZW(
          n / 3,
          brightness * 0.76,
          brightness * 0.86,
          brightness,
          alpha,
        );
        const top = n % 12 >= 6;
        positions[n++] = x + sign * w * rx + (top ? dx : 0);
        positions[n++] = y + (top ? h : 0);
        positions[n++] = z + sign * w * rz + (top ? dz : 0);
      }
    }
    geo.setDrawRange(0, n / 2);
    pos.needsUpdate = tint.needsUpdate = true;
  };
}
