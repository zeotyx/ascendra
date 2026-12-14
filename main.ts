import { prepareSquare } from "./civic";
import { optics } from "./optics";
import { streetLights, weather, precipitation } from "./climate";
import { streetProbe } from "./probe";
import { prepareGrove } from "./grove";
import { CSMShadowNode } from "three/addons/csm/CSMShadowNode.js";
import { arrivalMap } from "./town";
import { streetIndex } from "./streets.mjs";
import { cityFor, loadCity, laneOffset } from "./network.mjs";
import { globe, localRelief, loadRegion } from "./relief";
import * as T from "three/webgpu";
import {
  positionWorld,
  texture,
  time,
  vec2,
  cameraPosition,
  normalWorld,
  vec3,
  mix,
  uniform,
} from "three/tsl";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { instruments } from "./instruments";
import { vehicle } from "./car";
import { world, mod } from "./world";
import { suspension } from "./surface.mjs";
import { geo, step, driveline } from "./drive.mjs";
const $ = (id): any => document.getElementById(id),
  V = T.Vector3,
  D = Math.PI / 180;
const forcedGL = new URLSearchParams(location.search).has("gl");
let interrupted = false;
function retryWebGL(reason) {
  if (interrupted) return;
  if (forcedGL) return error(reason);
  interrupted = true;
  console.warn("WebGPU unavailable, restarting in WebGL 2", reason);
  const retry = new URL(location.href);
  retry.searchParams.set("gl", "1");
  location.replace(retry.href);
}
function error(e) {
  if (
    !forcedGL &&
    /instance dropped|GPUDevice was lost/i.test(String(e?.message ?? e))
  ) {
    retryWebGL(e);
    return;
  }
  if (interrupted) return;
  interrupted = true;
  console.error(e);
  $("msg").hidden = false;
  $("msg").innerHTML =
    'Rendering interrupted. <a style="color:white" href="?gl">Retry in WebGL 2</a>';
}
window.onunhandledrejection = (e) => error(e.reason);
window.onerror = error;
async function start() {
  let renderer = new T.WebGPURenderer({
    antialias: true,
    forceWebGL: forcedGL,
  });
  try {
    await renderer.init();
  } catch (reason) {
    retryWebGL(reason);
    return;
  }
  let backend = (renderer.backend as any).isWebGPUBackend ? "WebGPU" : "WebGL2";
  console.log(backend);
  renderer.onDeviceLost = backend === "WebGPU" ? retryWebGL : error;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.88;
  let canvas = renderer.domElement;
  document.body.append(canvas);
  let scene = new T.Scene(),
    space = new T.Scene(),
    cam = new T.PerspectiveCamera(62, 1, 0.045, 4000),
    orbit = new T.PerspectiveCamera(40, 1, 0.001, 80);
  const planting = prepareGrove().catch(() =>
    console.warn("Using procedural fallback foliage"),
  );
  let env = await new HDRLoader().loadAsync("/pbr/sky.hdr");
  env.mapping = T.EquirectangularReflectionMapping;
  scene.environment = env;
  scene.environmentRotation.y = 1.6;
  let sun = new T.DirectionalLight(0xffdeac, 3),
    skyLight = new T.HemisphereLight(0xdceaff, 0x867969, 1.6);
  sun.castShadow = true;
  sun.shadow.autoUpdate = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, {
    left: -42,
    right: 42,
    top: 42,
    bottom: -42,
    near: 0.1,
    far: 240,
  });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00009;
  sun.shadow.radius = 2.25;
  // Split the frustum, rather than moving one small square with the chassis.
  const cascades = new CSMShadowNode(sun, {
    cascades: 2,
    maxFar: 148,
    mode: "practical",
    lightMargin: 85,
  });
  const splitShadows = !new URLSearchParams(location.search).has("single");
  if (splitShadows) sun.shadow.shadowNode = cascades;
  else sun.shadow.autoUpdate = false;
  scene.add(sun, sun.target, skyLight);
  let dir = uniform(new V()),
    zen = uniform(new T.Color()),
    horizon = uniform(new T.Color());
  let skyMat = new T.MeshBasicNodeMaterial({ side: T.BackSide, fog: false }),
    ray = positionWorld.sub(cameraPosition).normalize(),
    dot = ray.dot(dir).max(0);
  skyMat.colorNode = mix(horizon, zen, ray.y.max(0).pow(0.48)).add(
    vec3(1, 0.66, 0.32).mul(dot.pow(32).mul(0.42).add(dot.pow(27000).mul(8))),
  );
  // Optical depth increases towards the horizon. Henyey-Greenstein forward scattering near sunlight.
  let mu = ray.dot(dir),
    depth = ray.y.max(0.01).add(0.12).reciprocal();
  let extinction = vec3(0.058, 0.113, 0.218).mul(depth).negate().exp();
  let mie = mu.mul(-1.48).add(1.5476).pow(-1.5).mul(0.043);
  let airLight = uniform(1);
  skyMat.colorNode = skyMat.colorNode
    .mul(extinction)
    .add(
      extinction
        .oneMinus()
        .mul(vec3(0.75, 0.89, 1.16))
        .mul(mu.mul(mu).add(1).mul(0.45))
        .mul(airLight),
    )
    .add(vec3(1, 0.73, 0.47).mul(mie).mul(airLight));
  const wind = new T.TextureLoader().load("/wind.png");
  wind.wrapS = wind.wrapT = T.RepeatWrapping;
  let haze = uniform(0.52),
    brightness = uniform(1);
  let flow = ray.xz
    .div(ray.y.max(0.065))
    .mul(0.066)
    .add(vec2(time.mul(0.002), time.mul(0.0004)));
  let cloud = texture(wind, flow)
    .r.mul(0.78)
    .add(texture(wind, flow.mul(2.4)).r.mul(0.22));
  // Sample a second, displaced stratum towards the sun for self-shading.
  const cover = texture(
    wind,
    flow
      .mul(0.57)
      .add(vec2(0.26, 0.65))
      .sub(vec2(time.mul(0.00077), 0)),
  ).r;
  const sunward = texture(wind, flow.add(dir.xz.mul(0.012))).r;
  const relief = cloud.sub(sunward).mul(1.7).add(0.9).clamp(0.47, 1.42);
  const ozone = vec3(0.012, 0.024, 0.002).mul(depth).negate().exp();
  skyMat.colorNode = mix(
    skyMat.colorNode.mul(ozone),
    vec3(0.99, 0.967, 0.94)
      .mul(cloud.mul(1.65).mul(relief).add(dot.pow(7)))
      .mul(brightness),
    cloud
      .mul(0.84)
      .add(cover.mul(0.16))
      .sub(haze)
      .mul(5)
      .clamp()
      .mul(ray.y.smoothstep(0.025, 0.16)),
  );
  let sky = new T.Mesh(new T.SphereGeometry(2900, 48, 32), skyMat);
  scene.add(sky);
  const fittings = prepareSquare().catch((e) => console.warn(e));
  let [wheels, places, panels, grille] = await Promise.all(
    ["wheel", "places", "body", "grille"].map((x) =>
      fetch("/" + x + ".json").then((r) => r.json()),
    ),
  );
  await Promise.all([planting, fittings]);
  let car = vehicle(wheels, { ...panels, grille });
  scene.add(car.root);
  const probe = streetProbe(renderer, sky, car);
  let oc = document.createElement("canvas");
  oc.width = oc.height = 128;
  let sh = oc.getContext("2d");
  // Wide chassis penumbra plus much tighter tyre contact patches.
  function shadowLobe(x, z, w, h, opacity) {
    sh.save();
    sh.translate(x, z);
    sh.scale(w, h);
    const g = sh.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "rgba(0,0,0," + opacity + ")");
    g.addColorStop(0.55, "rgba(0,0,0," + opacity * 0.64 + ")");
    g.addColorStop(1, "rgba(0,0,0,0)");
    sh.fillStyle = g;
    sh.fillRect(-1, -1, 2, 2);
    sh.restore();
  }
  for (const z of [29, 52, 76, 99]) {
    shadowLobe(64, z, 62, 29, 0.77);
    if (z === 29 || z === 99)
      for (const x of [26, 102]) shadowLobe(x, z, 14, 10, 0.89);
  }
  let contact = new T.Mesh(
    new T.PlaneGeometry(2.84, 5.48),
    new T.MeshBasicMaterial({
      transparent: true,
      map: new T.CanvasTexture(oc),
      depthWrite: false,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.044;
  car.root.add(contact);
  let loader = new T.TextureLoader(),
    base = loader.load("/boot.jpg");
  base.colorSpace = T.SRGBColorSpace;
  let planet = new T.Mesh(
    new T.SphereGeometry(1, 128, 80),
    new T.MeshStandardMaterial({ map: base, roughness: 0.72 }),
  );
  space.add(planet);
  planet.scale.y = 0.996647;
  loader.load("/earth.jpg", (t) => {
    t.colorSpace = T.SRGBColorSpace;
    planet.material.map = t;
    planet.material.needsUpdate = true;
  });
  const planetReady = globe(planet).catch(error);
  const mist = new T.MeshLambertNodeMaterial({
    transparent: true,
    depthWrite: false,
  });
  const q = positionWorld.normalize(),
    ab = q.abs().pow(4);
  const windTime = uniform(0);
  let coverage = texture(wind, q.xz.mul(1.43).add(windTime))
    .r.mul(ab.y)
    .add(texture(wind, q.xy.mul(1.8).add(windTime)).r.mul(ab.z))
    .add(texture(wind, q.zy.mul(1.73).add(windTime)).r.mul(ab.x))
    .div(ab.x.add(ab.y).add(ab.z));
  mist.opacityNode = coverage.smoothstep(0.35, 0.91).mul(0.49);
  let clouds = new T.Mesh(new T.SphereGeometry(1.007, 96, 64), mist);
  space.add(clouds);
  let limb = new T.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  limb.colorNode = vec3(0.17, 0.48, 1);
  limb.opacityNode = normalWorld
    .dot(cameraPosition.sub(positionWorld).normalize())
    .abs()
    .oneMinus()
    .pow(5);
  space.add(new T.Mesh(new T.SphereGeometry(1.017, 128, 80), limb));
  let solar = new T.DirectionalLight(0xfff7e9, 3.8);
  space.add(solar, new T.AmbientLight(0xacc5ff, 0.35));
  space.background = new T.Color(0x030713);
  function point(y, x) {
    return new V(
      Math.cos(y * D) * Math.cos(x * D),
      Math.sin(y * D),
      -Math.cos(y * D) * Math.sin(x * D),
    );
  }
  const stars = new T.BufferGeometry();
  stars.setFromPoints(
    Array.from({ length: 3900 }, () =>
      new V().randomDirection().multiplyScalar(23),
    ),
  );
  space.add(
    new T.Points(
      stars,
      new T.PointsMaterial({
        color: 0x9caecc,
        size: 0.011,
        transparent: true,
        opacity: 0.58,
      }),
    ),
  );
  let cities = new T.BufferGeometry();
  cities.setFromPoints(
    places.map((a) => point(a[2], a[3]).multiplyScalar(1.003)),
  );
  let lamps = new T.Points(
    cities,
    new T.PointsMaterial({
      color: 0xffbd73,
      size: 0.004,
      opacity: 0.81,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  space.add(lamps);
  let orbitSun = uniform(new V(1, 0, 0));
  let phase = positionWorld.normalize().dot(orbitSun);
  limb.colorNode = mix(
    vec3(0.84, 0.24, 0.05),
    vec3(0.11, 0.42, 1),
    phase.smoothstep(-0.07, 0.23),
  );
  limb.opacityNode = normalWorld
    .dot(cameraPosition.sub(positionWorld).normalize())
    .abs()
    .oneMinus()
    .pow(5)
    .mul(phase.smoothstep(-0.26, 0.15));
  clouds.scale.y = 0.996647;

  function pin(col) {
    let o = new T.Mesh(
      new T.SphereGeometry(0.014),
      new T.MeshBasicMaterial({ color: col }),
    );
    space.add(o);
    return o;
  }
  let mark = pin(0xffca22),
    here = pin(0x42ebff);
  const illuminate = streetLights(scene),
    rain = weather(scene, car);
  let exposure = 0.88,
    cinema;
  let featured = [
    ["Prague", "Czechia", 50.0755, 14.4142],
    ["Lake Bled", "Slovenia", 46.3636, 14.0938],
    ["Shinjuku", "Japan", 35.6938, 139.7034],
    ["Monument Valley", "USA", 36.998, -110.098],
    ["Pardubice", "Czechia", 50.037, 15.779],
  ];
  let loc: any,
    land,
    p,
    keys: any = {},
    mode = 0,
    open = false,
    lights = false,
    paused = false,
    map = false,
    az = 2.49,
    pitch = 0.29,
    dist = 6,
    cx = 0,
    cz = 0,
    lat = 0,
    lon = 0,
    zoom = 3.45,
    selected,
    req = 0,
    good = false,
    night = false,
    wet = false;
  const roads = new Map();
  const streetOptions = [];
  // Labels are optional and should never prevent a drive from loading.
  await Promise.all(
    [0, 4].map(async (kind) => {
      try {
        const [city, , lat, lon] = featured[kind];
        const response = await fetch("/maps/" + kind + "-streets.json");
        if (!response.ok) throw new Error(response.statusText);
        const index = streetIndex(await response.json(), lat, lon, city);
        roads.set(kind, index);
      } catch (e) {
        console.warn("Street names unavailable", kind, e);
      }
    }),
  );
  for (const k of [0, 4]) streetOptions.push(...(roads.get(k)?.options ?? []));
  let worker = new Worker(new URL("./geo.js", import.meta.url)),
    saved = JSON.parse(localStorage.pins || "[]");
  function select(a) {
    mark.visible = true;
    $("save").disabled = false;
    $("laneMap").hidden = true;
    $("arrival").textContent = "Checking terrain…";
    selected = a.slice();
    lat = a[2];
    lon = a[3];
    mark.position.copy(point(lat, lon)).multiplyScalar(1.015);
    $("target").textContent =
      a[0] + " · " + a[1] + "　" + lat.toFixed(4) + ", " + lon.toFixed(4);
    $("go").disabled = true;
    $("near").hidden = true;
    let pin = point(lat, lon);
    const nearest = places
      .map((a) => [pin.distanceToSquared(point(a[2], a[3])), a])
      .sort((a, b) => a[0] - b[0])
      .slice(0, 25)
      .map((e) => e[1]);
    worker.postMessage([++req, lat, lon, nearest]);
  }
  worker.onmessage = async ({ data: [id, f] }) => {
    if (id != req) return;
    let [name, country, y, x] = selected,
      kind = featured.findIndex((a) => a[0] == name && a[2] == y);
    good = kind >= 0 || (f.land && !f.lakes);
    $("arrival").textContent = good ? "" : "No safe road at this pin";
    if (!good && f.near) {
      let b = f.near,
        dy = b[2] * D,
        dx = (b[3] - x) * D;
      let km = 6371 * point(y, x).angleTo(point(b[2], b[3])),
        bearing =
          (Math.atan2(
            Math.sin(dx) * Math.cos(dy),
            Math.cos(y * D) * Math.sin(dy) -
              Math.sin(y * D) * Math.cos(dy) * Math.cos(dx),
          ) /
            D +
            360) %
          360;
      $("near").hidden = false;
      $("near").textContent =
        "Land option · " +
        b[0] +
        " · " +
        km.toFixed(1) +
        " km · " +
        Math.round(bearing) +
        "°";
      $("near").onclick = () => select(b);
    }
    $("go").textContent = good ? "Drive here　→" : "Water · view only";
    const destination: any = {
      kind,
      lat: y,
      lon: x,
      name,
      country,
      river: f.river && kind < 0,
      city: kind < 0 && (!!f.urban || !!selected[4]),
      dry: kind < 0 && Math.abs(y) < 35 && x > -18 && x < 60 && y > 16,
    };
    if (!good) return;
    $("arrival").textContent = "Checking road access…";
    try {
      await loadCity(destination);
      if (!map || id !== req) return;
      const city = cityFor(destination);
      if (city) {
        const lane = city.spawn(destination.dx, destination.dz);
        if (!lane) {
          $("arrival").textContent =
            "No clear lane found. Select a different pin.";
          return;
        }
        arrivalMap($("laneMap"), city.data, destination, lane);
        const road = roads
          .get(destination.kind)
          ?.nearby(lane.x, lane.z, lane.h);
        const { metres, bearing } = laneOffset(destination, lane);
        $("arrival").textContent =
          metres < 2
            ? road || "On a mapped road"
            : `${road || "Mapped road"} · ${metres} m from pin · ${bearing}°`;
      } else {
        $("arrival").textContent = "Generated road near this pin";
      }
      selected.flags = destination;
      $("go").disabled = false;
    } catch {
      if (!map || id !== req) return;
      $("arrival").textContent =
        "Map unavailable. Select the destination again to retry.";
    }
  };
  function list(id, a) {
    $(id).replaceChildren();
    for (let b of a) {
      let el = document.createElement("button");
      el.textContent = b[0] + "　·　" + b[1];
      el.onclick = () => select(b);
      $(id).append(el);
    }
  }
  let recent = JSON.parse(localStorage.recent || "[]");
  list("recent", recent);
  const options = [
    "ultra",
    "reflect",
    "utc",
    "stable",
    "res",
    "cap",
    "fov",
    "perf",
  ];
  function saveOptions() {
    localStorage.viewPrefs = JSON.stringify(
      Object.fromEntries(
        options.map((id) => [
          id,
          $(id).type === "checkbox" ? $(id).checked : $(id).value,
        ]),
      ),
    );
  }
  for (let [id, v] of Object.entries(
    JSON.parse(localStorage.viewPrefs || "{}"),
  ))
    if (options.includes(id))
      $(id)[$(id).type === "checkbox" ? "checked" : "value"] = v;
  $("menu").addEventListener("change", saveOptions);
  list("trips", featured);
  list("saved", saved);
  $("save").onclick = () => {
    saved.unshift(selected.slice());
    saved = saved.slice(0, 8);
    localStorage.pins = JSON.stringify(saved);
    list("saved", saved);
  };
  const norm = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  $("query").oninput = (e) => {
    let q = norm(e.target.value.trim()).replace(/^praha$/, "prague"),
      a = q.split(/[,\s]+/).map(Number);
    let options = !q
      ? []
      : a.length == 2 && Math.abs(a[0]) <= 90 && Math.abs(a[1]) <= 180
        ? [["Pin", a.join(", "), ...a]]
        : [...featured, ...(q.length >= 3 ? streetOptions : []), ...places]
            .filter(
              (b) =>
                norm(b[0]).startsWith(q) || (b[5] && norm(b[5]).startsWith(q)),
            )
            .slice(0, 4);
    list("results", options);
    if (options.length) select(options[0]);
    else {
      req++;
      mark.visible = false;
      $("go").disabled = $("save").disabled = true;
      $("near").hidden = $("laneMap").hidden = true;
      $("target").textContent = q
        ? "No matching destination"
        : "Choose a destination";
      $("arrival").textContent = "";
    }
  };
  function rebuild() {
    let h = +$("hour").value;
    wet = $("weather").value == "Rain";

    let a = (h - 12) * 15 * D,
      phi = loc.lat * D;
    dir.value
      .set(
        -Math.sin(a) * 0.94,
        0.34 * Math.sin(phi) + 0.94 * Math.cos(phi) * Math.cos(a),
        0.94 * Math.sin(phi) * Math.cos(a) - 0.34 * Math.cos(phi),
      )
      .normalize();
    // July declination matches the orbital light. Twilight follows the
    // local solar elevation even in high-latitude locations.
    const altitude = dir.value.y;
    const daylight = T.MathUtils.smoothstep(altitude, -0.13, 0.19);
    const sunset = 1 - T.MathUtils.smoothstep(Math.abs(altitude), 0.015, 0.32);
    night = altitude < 0.035;
    exposure = 0.85 + 0.53 * (1 - daylight) + 0.085 * sunset;

    solar.position.copy(point(20, loc.lon - (h - 12) * 15));
    orbitSun.value.copy(solar.position);
    let nightPoints = places
      .map((a) => point(a[2], a[3]))
      .filter((v) => v.dot(solar.position) < -0.045);
    let dots = cities.attributes.position;
    nightPoints.forEach((v, i) =>
      dots.setXYZ(i, v.x * 1.002, v.y * 0.99864, v.z * 1.002),
    );
    dots.needsUpdate = true;
    cities.setDrawRange(0, nightPoints.length);
    let dull = $("weather").value != "Clear";
    airLight.value = 0.025 + daylight * (dull ? 0.55 : 0.975);
    haze.value = dull ? 0.16 : 0.565;
    brightness.value = 0.029 + daylight * (dull ? 0.56 : 0.96);
    zen.value
      .setHex(0x06102a)
      .lerp(new T.Color(dull ? 0x627385 : 0x105691), daylight);
    horizon.value
      .setHex(0x223050)
      .lerp(new T.Color(dull ? 0xc3cbd2 : 0xbed6ea), daylight)
      .lerp(new T.Color(0xff944b), sunset * (dull ? 0.22 : 0.7));
    scene.fog = new T.FogExp2(
      horizon.value,
      wet ? 0.004 : loc.kind == 3 ? 0.00081 : 0.00121,
    );
    skyLight.intensity = 0.255 + daylight * (dull ? 0.87 : 0.235);
    sun.color
      .setHex(0xffad6b)
      .lerp(new T.Color(0xfff4e3), T.MathUtils.smoothstep(altitude, 0, 0.67));
    sun.intensity =
      (dull ? 0.58 : 5.26) * T.MathUtils.smoothstep(altitude, -0.01, 0.34);
    scene.environmentIntensity = 0.122 + daylight * (dull ? 0.32 : 0.395);
    refreshLand();
  }
  function snap(metres: number) {
    const size = cityFor(loc) ? 4 : 300;
    return Math.round(metres / size) * size;
  }
  function needsShift() {
    return cityFor(loc)
      ? Math.hypot(p.x - cx, p.z - cz) > 105
      : Math.max(Math.abs(p.x - cx), Math.abs(p.z - cz)) > 212;
  }
  function refreshLand() {
    sun.shadow.needsUpdate = true;
    land?.dispose();
    land = world(
      scene,
      loc,
      cx,
      cz,
      night,
      wet,
      $("reflect").checked,
      $("ultra").checked,
    );
  }
  function recover() {
    p = { x: loc.kind == 2 ? -2.62 : 2.6, z: 0, h: 0, v: 0, slip: 0, steer: 0 };
    if (cityFor(loc)) Object.assign(p, cityFor(loc).spawn(loc.dx, loc.dz));
    open = false;
    keys = {};
    mode = 0;
  }
  let descent = 0;
  function spawn(l) {
    if (map) descent = 1;
    let hour =
      loc && $("utc").checked
        ? Math.round((+$("hour").value + (l.lon - loc.lon) / 15 + 48) % 24) % 24
        : null;
    if (loc) {
      recent = [
        [
          loc.name,
          loc.country,
          loc.lat - (loc.dz ?? 0) / 111230,
          loc.lon + (loc.dx ?? 0) / 71600,
          loc.city ? 1 : 0,
        ],
        ...recent.filter((a) => a[0] != loc.name),
      ].slice(0, 6);
      localStorage.recent = JSON.stringify(recent);
      list("recent", recent);
    }
    loc = l;
    recover();
    cx = snap(p.x);
    cz = snap(p.z);
    lights = l.kind == 2;
    $("hour").value = hour ?? (lights ? 21 : 17);
    $("weather").value = lights ? "Rain" : "Clear";
    rebuild();
    $("credit").hidden = !land.mini;
    $("place").textContent = cityFor(l)
      ? featured[l.kind][0] + "  ·  Czechia"
      : l.name + "  ·  " + l.country;
    localStorage.lastTrip = JSON.stringify(l);
    toggle(false);
  }
  function toggle(b) {
    if (!b) req++;
    map = b;
    if (b) {
      descent = 0;
      $("query").value = "";
      $("panel").scrollTop = 0;
      list("results", []);
    }
    $("panel").hidden = !b;
    $("hud").hidden = b;
    keys = {};
    if (b) {
      let [y, x] = geo(loc.lat, loc.lon, p.x, p.z);
      here.position.copy(point(y, x)).multiplyScalar(1.017);
      select([loc.name, loc.country, y, x]);
      zoom = 3.45;
      orbitDistance = 1.08;
    }
  }
  $("go").onclick = async () => {
    if (!$("go").disabled && selected.flags) {
      $("go").disabled = true;
      let id = req,
        destination = selected.flags;
      $("go").textContent = "Loading terrain…";
      try {
        await loadRegion(destination.kind);
      } catch {
        if (map && id === req) {
          $("arrival").textContent =
            "Terrain unavailable. Your previous drive is safe.";
          $("go").textContent = "Retry drive";
          $("go").disabled = false;
        }
        return;
      }
      if (!map || id !== req) return;
      spawn(destination);
      localStorage.removeItem("pose");
    }
  };
  $("back").onclick = () => toggle(false);
  $("map").onclick = () => toggle(true);
  $("info").onclick = () => ($("details").hidden = !$("details").hidden);
  $("reflect").onchange = $("hour").onchange = $("weather").onchange = rebuild;
  let lastAspect = 0,
    lastFov = 0,
    previewDirty = false;
  function showSettings() {
    $("timeLabel").value = $("hour").value.padStart(2, "0") + ":00";
    $("fovLabel").value = $("fov").value + "°";
    for (const [id, scale, reflect, cap, ultra] of presets) {
      const active =
        +$("res").value === scale &&
        $("reflect").checked === reflect &&
        $("cap").checked === cap &&
        $("ultra").checked === ultra;
      $(id).setAttribute("aria-pressed", String(active));
    }
  }
  $("menu").addEventListener("input", showSettings);
  $("menu").addEventListener("change", () => {
    previewDirty = true;
  });
  function pause() {
    paused = !paused;
    $("menu").hidden = !paused;
    $("hud").hidden = paused;
    if (paused) {
      showSettings();
      $("menu").scrollTop = 0;
    }
    keys = {};
  }
  $("help").onclick = $("resume").onclick = pause;
  function resize() {
    previewDirty = true;
    renderer.setPixelRatio(+$("res").value);
    renderer.setSize(innerWidth, innerHeight);
    for (let c of [cam, orbit]) {
      c.aspect = innerWidth / innerHeight;
      c.updateProjectionMatrix();
    }
  }
  function preset(scale, reflect, cap, ultra = false) {
    $("ultra").checked = ultra;
    $("res").value = scale;
    $("reflect").checked = reflect;
    $("cap").checked = cap;
    resize();
    rebuild();
    saveOptions();
  }
  $("ultra").onchange = () => {
    rebuild();
    saveOptions();
  };
  const presets = [
    ["low", 0.5, false, true, false],
    ["balanced", 0.75, false, true, false],
    ["detail", 1, true, false, false],
    ["maximum", 1.5, true, false, true],
    ["cinematic", 2, true, false, true],
  ] as const;
  for (const [id, scale, reflect, cap, ultra] of presets) {
    $(id).onclick = () => {
      preset(scale, reflect, cap, ultra);
      showSettings();
    };
  }
  onresize = resize;
  $("res").onchange = resize;
  resize();
  let sound, amp, roadGain, rainGain;
  function audio() {
    if (sound) return;
    let ctx = new AudioContext();
    sound = ctx.createOscillator();
    sound.type = "sawtooth";
    amp = ctx.createGain();
    amp.gain.value = 0;
    let filter = ctx.createBiquadFilter();
    filter.frequency.value = 270;
    sound.connect(filter).connect(amp).connect(ctx.destination);
    sound.start();
    let buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    let samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    function noise(freq) {
      let source = ctx.createBufferSource(),
        gain = ctx.createGain(),
        filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = freq;
      source.buffer = buffer;
      source.loop = true;
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start();
      return gain;
    }
    roadGain = noise(540);
    rainGain = noise(4800);
  }
  onkeydown = (e) => {
    audio();
    let k = e.code;
    if (k == "Escape" && !e.repeat) {
      if (map) toggle(false);
      else pause();
      return;
    }
    if (e.target instanceof HTMLInputElement && map) {
      if (k == "Enter") $("go").click();
      return;
    }
    if (e.repeat) return;
    if (k == "KeyM" && !paused) toggle(!map);
    if (map) {
      lat = T.MathUtils.clamp(
        lat + (k == "ArrowUp" ? 4 : k == "ArrowDown" ? -4 : 0),
        -89.99,
        89.99,
      );
      lon += k == "ArrowRight" ? 4 : k == "ArrowLeft" ? -4 : 0;
      zoom = T.MathUtils.clamp(
        zoom + (k == "Equal" ? -0.3 : k == "Minus" ? 0.3 : 0),
        1.04,
        6,
      );
      return;
    }
    if (paused) return;
    keys[k] = true;
    if (k == "KeyR") recover();
    if (k == "KeyC") mode = (mode + 1) % 4;
    if (k == "KeyL") lights = !lights;
    if (k == "KeyE" && Math.abs(p.v) < 0.3) {
      open = !open;
      mode = 3;
      az = 2.49;
      pitch = 0.29;
    }
  };
  onkeyup = (e) => (keys[e.code] = false);
  onblur = () => (keys = {});
  window.addEventListener("pagehide", () => {
    if (p && land.clear(p.x, p.z, p.h))
      localStorage.pose = JSON.stringify({
        lat: loc.lat,
        lon: loc.lon,
        x: p.x,
        z: p.z,
        h: p.h,
      });
  });
  let orbitDistance = 1.08;
  let drag;
  canvas.onpointerdown = (e) => {
    audio();
    drag = [e.clientX, e.clientY];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    if (map) {
      lon -= e.movementX * 0.15 * (zoom - 1);
      lat = T.MathUtils.clamp(
        lat + e.movementY * 0.15 * (zoom - 1),
        -89.99,
        89.99,
      );
    } else if (mode == 3) {
      az -= e.movementX * 0.008;
      pitch = T.MathUtils.clamp(pitch + e.movementY * 0.006, 0.035, 1.48);
    }
  };
  canvas.onwheel = (e) => {
    if (map)
      zoom = T.MathUtils.clamp(
        1 + (zoom - 1) * Math.exp(e.deltaY * 0.001),
        1.025,
        7,
      );
    else dist = T.MathUtils.clamp(dist + e.deltaY * 0.004, 3.6, 13);
  };
  canvas.onpointerup = (e) => {
    if (
      map &&
      drag &&
      Math.hypot(drag[0] - e.clientX, drag[1] - e.clientY) < 5
    ) {
      let r = new T.Raycaster();
      r.setFromCamera(
        new T.Vector2(
          (e.clientX / innerWidth) * 2 - 1,
          1 - (e.clientY / innerHeight) * 2,
        ),
        orbit,
      );
      let hit = r.intersectObject(planet)[0];
      if (hit) {
        let a = hit.uv;
        select(["Pin", "Globe", a.y * 180 - 90, a.x * 360 - 180]);
      }
    }
    drag = null;
  };
  let f = featured[0];
  const initial = JSON.parse(localStorage.lastTrip || "null") || {
    name: f[0],
    country: f[1],
    lat: f[2],
    lon: f[3],
    kind: 0,
  };
  await Promise.all([planetReady, loadCity(initial)]);
  await loadRegion(initial.kind);
  spawn(initial);
  let prev = 0,
    acc = 0,
    fps = 0,
    last = 0;
  let storedAt = 0;
  let lastPose = JSON.parse(localStorage.pose || "null");
  if (
    lastPose &&
    lastPose.lat === loc.lat &&
    lastPose.lon === loc.lon &&
    land.clear(lastPose.x, lastPose.z, lastPose.h)
  ) {
    Object.assign(p, {
      x: lastPose.x,
      z: lastPose.z,
      h: lastPose.h,
      y: land.height(lastPose.x, lastPose.z),
    });
  }
  if (needsShift()) {
    cx = snap(p.x);
    cz = snap(p.z);
    refreshLand();
  }
  let mini = $("mini").getContext("2d");
  let firstSubmission = 0;
  function frame(now) {
    const frameStart = performance.now();
    renderer.info.reset();
    if (interrupted) return;
    requestAnimationFrame(frame);
    let elapsed = prev ? Math.max(0.001, (now - prev) / 1000) : 0.016;
    if ($("cap").checked && elapsed < 0.032) return;
    prev = now;
    let dt = Math.min(0.18, elapsed);
    if (prev && elapsed > 0)
      fps = fps ? 1 / (0.92 / fps + 0.08 * elapsed) : 1 / elapsed;
    if (amp) {
      let volume = map || paused ? 0 : 1;
      roadGain.gain.value = volume * Math.min(0.16, Math.abs(p.v) * 0.003);
      rainGain.gain.value = volume * (wet ? 0.047 : 0);
      amp.gain.value = volume * (keys.KeyW ? 0.039 : 0.018);
    }
    // A canvas resize clears its backing store. Refresh the paused view once
    // on settings changes without advancing the simulation or orbital descent.
    if (paused && !previewDirty) return;
    previewDirty = false;
    if (paused) dt = 0;
    if (!paused && !map && descent > 0) {
      descent = Math.max(0, descent - elapsed * 0.69);
    }
    if (map || descent > 0.47) {
      if (!map) {
        lat = loc.lat;
        lon = loc.lon;
        zoom = 1.008;
        orbitDistance = 1.008 + 2.442 * Math.pow((descent - 0.47) / 0.53, 3);
      }
      orbitDistance += (zoom - orbitDistance) * (1 - Math.exp(-dt * 6));
      orbit.position.copy(point(lat, lon)).multiplyScalar(orbitDistance);
      orbit.lookAt(0, 0, 0);
      orbit.setViewOffset(
        innerWidth,
        innerHeight,
        -Math.min(165, innerWidth * 0.18) *
          (map ? 1 : Math.max(0, (descent - 0.47) / 0.53)),
        0,
        innerWidth,
        innerHeight,
      );
      windTime.value += dt * 0.0014;
      renderer.render(space, orbit);
      return;
    }
    let pad = navigator.getGamepads()[0],
      gas =
        Number(!!(keys.KeyW || keys.ArrowUp)) -
          Number(!!(keys.KeyS || keys.ArrowDown)) ||
        (pad?.buttons[7]?.value || 0) - (pad?.buttons[6]?.value || 0),
      turn =
        Number(!!(keys.KeyD || keys.ArrowRight)) -
          Number(!!(keys.KeyA || keys.ArrowLeft)) ||
        (Math.abs(pad?.axes[0]) > 0.1 ? pad.axes[0] : 0);
    acc += descent ? 0 : dt;
    while (!paused && acc >= 1 / 120) {
      let slope = suspension(p, land.height, 1 / 120, p.acceleration ?? 0);
      step(
        p,
        open ? 0 : gas,
        turn,
        keys.Space || open,
        wet ? 0.77 : 1,
        1 / 120,
        land.clear,
        slope,
      );
      acc -= 1 / 120;
    }
    if (needsShift()) {
      cx = snap(p.x);
      cz = snap(p.z);
      refreshLand();
    }
    const speed = Math.round(Math.abs(p.v) * 3.6);
    const { gear, rpm } = driveline(p);
    if (sound) sound.frequency.value = rpm / 19;
    car.root.position.set(p.x - cx, 0.032 + (p.y || 0), p.z - cz);
    contact.rotation.z = 0;
    contact.rotation.x = -Math.PI / 2 + (p.pitch || 0);
    car.body.rotation.x = p.pitch || 0;
    sun.shadow.needsUpdate ||= Math.abs(p.v) > 0.01 || open;
    car.root.rotation.y = -p.h;
    car.body.rotation.z += ((p.roll || 0) - car.body.rotation.z) * dt * 5;
    car.update(
      p,
      speed,
      rpm,
      gear,
      open,
      lights,
      gas * p.v < 0 || keys.Space,
      dt,
    );
    function local(x, y, z) {
      return new V(x, y, z)
        .applyQuaternion(car.root.quaternion)
        .add(car.root.position);
    }
    let back = keys.KeyB;
    $("hud").style.opacity = mode == 3 ? "0" : "1";
    cam.position.copy(
      back
        ? local(0, 2, -6)
        : mode == 1
          ? local(-0.38, 1.033, -0.018)
          : mode == 2
            ? local(0, 1.016, -1.02)
            : mode == 3
              ? local(
                  dist * Math.sin(az) * Math.cos(pitch),
                  0.53 + dist * Math.sin(pitch),
                  dist * Math.cos(az) * Math.cos(pitch),
                )
              : local(0.64, 1.86, 6.19),
    );
    let zoomCorrection = 1;
    if (land.clearance && (mode === 3 || mode === 0 || back)) {
      let delta = cam.position.clone().sub(car.root.position),
        span = delta.length();
      for (let d = 0.55; d < span; d += 0.14) {
        let t = d / span;
        if (land.clearance(p.x + delta.x * t, p.z + delta.z * t, 0.29))
          continue;
        cam.position.lerpVectors(local(0, 0.62, 0), cam.position, t);
        zoomCorrection = Math.min(1.8, 1 / t);
        break;
      }
    }
    cam.lookAt(
      back || mode == 3
        ? local(0, 0.61, 0)
        : mode == 1
          ? local(-0.38, -0.47, -8)
          : mode == 2
            ? local(0, 0.4, -9)
            : local(-0.32, 0.93, -4),
    );
    if (descent > 0) {
      let factor = Math.pow(descent / 0.47, 4);
      cam.position.y += factor * 360;
      cam.position.z += factor * 28;
      cam.lookAt(local(0, 0.93, -4));
    }
    if (!$("stable").checked) cam.rotateZ(p.roll || 0);
    if (mode === 1) cam.near = 0.078;
    else cam.near = 0.045;
    cam.fov =
      mode == 3
        ? (2 * Math.atan(Math.tan(21 * D) * zoomCorrection)) / D
        : mode == 1
          ? 78
          : +$("fov").value;
    cam.updateProjectionMatrix();
    sky.position.copy(cam.position);
    if (
      cascades.camera &&
      (cam.aspect !== lastAspect || Math.abs(cam.fov - lastFov) > 0.25)
    ) {
      cascades.updateFrustums();
      lastAspect = cam.aspect;
      lastFov = cam.fov;
    }
    sun.position.copy(dir.value).multiplyScalar(115).add(car.root.position);
    sun.target.position.copy(car.root.position);
    renderer.toneMappingExposure = T.MathUtils.damp(
      renderer.toneMappingExposure,
      exposure,
      2.1,
      dt,
    );
    rain(wet, dt, cam, p, land, cx, cz, night);
    illuminate(land.group, cam.position, night, dt);
    (scene.fog as T.FogExp2).density =
      (loc.kind === 3 ? 0.00081 : 0.00115) + precipitation.value * 0.0041;
    land.tick?.(paused ? 0 : dt, p);
    probe(cityFor(loc), land, $("reflect").checked, airLight.value);
    if (
      backend === "WebGPU" &&
      $("reflect").checked &&
      !location.search.includes("direct")
    ) {
      cinema ??= optics(renderer, scene, cam);
      cinema.render();
    } else renderer.render(scene, cam);
    firstSubmission ||= performance.now();
    if (!interrupted) $("msg").hidden = true;
    if (now - last > 80) {
      last = now;
      if (now - storedAt > 800 && land.clear(p.x, p.z, p.h)) {
        storedAt = now;
        localStorage.pose = JSON.stringify({
          lat: loc.lat,
          lon: loc.lon,
          x: p.x,
          z: p.z,
          h: p.h,
        });
      }
      $("speed").textContent = speed;
      $("gear").textContent = gear;
      $("rpm").textContent = "  " + rpm + " rpm";

      let [y, x] = geo(loc.lat, loc.lon, p.x, p.z);
      const street = land.mini
        ? roads.get(loc.kind)?.nearby(p.x, p.z, p.h)
        : "";
      $("street").hidden = !street;
      $("street").textContent = street || "";
      $("details").textContent = [
        y.toFixed(5) + "°, " + x.toFixed(5) + "°",
        Math.round((((p.h / D) % 360) + 360) % 360) +
          "°　" +
          $("hour").value +
          ":00　" +
          $("weather").value,
        land.elevation
          ? "Elevation ≈ " + Math.round(land.elevation(p.x, p.z)) + " m"
          : localRelief(loc, p.x, p.z) != null
            ? "Terrain ≈ " + Math.round(localRelief(loc, p.x, p.z)) + " m · DEM"
            : "Road Δ " + (p.y || 0).toFixed(1) + " m",
        land.mini
          ? "OpenStreetMap · city centre"
          : loc.kind >= 0
            ? "Authored region"
            : "Generated roads",
      ].join("\n");
      $("stats").textContent = $("perf").checked
        ? backend + " · " + Math.round(fps) + " FPS"
        : "";
      instruments(mini, $("tach").getContext("2d"), land, p, rpm);
      Object.assign(window, {
        telemetry: {
          ...p,
          speed,
          fps,
          backend,
          mode,
          loc,
          calls: renderer.info.render.drawCalls,
          triangles: renderer.info.render.triangles,
          textures: renderer.info.memory.textures,
          textureBytes: renderer.info.memory.texturesSize,
          submissionMs: performance.now() - frameStart,
          firstSubmission,
        },
      });
    }
  }
  requestAnimationFrame(frame);
}
start();
