# Orbit Drive | Build the playable game

Act as the lead Three.js graphics engineer, environment artist, vehicle artist and gameplay programmer. Work in the supplied repository or create the project if empty. Implement, run, playtest, visually inspect, repair and deliver a complete browser game in this task. A design document, globe viewer, isolated car showroom, scaffold or narrated plan alone is unfinished. Spend most of your effort on what the Earth looks like as the player travels across scales. Keep the scope to one Earth, one car and immediate exploration. No accounts, progression gates, racing campaign, spacecraft or marketing landing page.

## The experience to ship

Open directly on the yellow car parked beside Prague’s Vltava at late afternoon. The foreground shows individual paving stones, drains and imperfect asphalt. Across the river, red tile roofs climb a green hillside behind a bridge. A long reflection breaks up across the water. Start driving with W. A single unobtrusive prompt offers the global map. Pull back from that same car to an illuminated, curved Earth, search for anywhere or drop a pin, descend and drive there. The car, shadow, sound, street names where known, compass, location readout and minimap must all belong to the same place.

The goal is believable realism with approximate geography. A street or facade can be invented. The planet, regional character, distribution of cities, waterways and landforms must remain recognizable. Spend roughly 60% of art and rendering effort on Earth, cities and atmosphere, 25% on car and handling, 15% on navigation and polish. Never let a percentage excuse a broken feature.

## Inputs and tools

- Inspect the supplied image first, then open the reference photos at full resolution. In the companion folder, References/00-supplied-cover.webp is the primary styling reference. See Reference-Board.html and CREDITS.md. Use the actual shape and light behavior shown in the photos. Exclude magazine text, unrelated backgrounds and logos. Do not paste photographs into the world as cliffs, buildings, car bodies or fake gameplay.
- Use TypeScript, Vite and a pinned Three.js release. Initialize WebGPURenderer from three/webgpu, await init(), and use three/tsl materials and compatible postprocessing. Support WebGL 2 fallback with simpler effects. Detect actual capabilities, log the selected backend, and test forced fallback. Use HTTPS or localhost. Handle failed adapter creation and device loss with a clear recovery action. Do not require a paid API key or install a desktop client to play.
- Use Rapier 3D WASM or a tested custom vehicle model. Run fixed physics independently of rendering. Use workers for vector processing, procedural generation and decoding. Keep DOM controls accessible, compact and responsive. Prioritize modern desktop browsers with keyboard, mouse and gamepad.
- Check existing scripts and reuse working code. Keep the input archive outside the public directory. Package optimized runtime assets alone. Create repeatable data and asset build scripts. Record actual asset origins, license, author and alterations. Use your own models or properly reusable assets. If downloads fail, build functional local procedural equivalents and keep working. Avoid spending the task searching for the perfect asset.

## 1. Build the planet from real inputs

1. Inspect WorldData/. Use earth-july-5400.jpg as an equirectangular NASA daytime base for distant views. Generate texture sizes appropriate to the device or split into tiles. Supply a small fast boot texture before high detail. Never magnify the orbital image into street pavement. It has neither elevation nor street detail.
2. Preprocess the provided Natural Earth GeoJSON into compact spatial indices, land masks, shorelines, broad urban regions, rivers, lakes and a local search table. The filenames 10m and 50m denote map scales in millions, not meter accuracy. GeoJSON positions are longitude then latitude. Keep input vertices in geographic coordinates. Handle holes, islands, antimeridian splits, winding and polar tiles. Test the globe orientation against familiar coastlines.
3. If this prompt arrives without its kit, retrieve the NASA Blue Marble July base map and Natural Earth layers from the links below. Retain a working offline subset in the build. Add regional height tiles from a redistributable DEM where possible. Record source units and height datum. Where absent, use deterministic ridged terrain shaped by region, elevation bands, slope, coastline distance and drainage. Scale mountains sensibly. Keep lowlands around Prague and steep relief around Bled distinct.
4. Use a meter-based WGS84 globe with double-precision CPU anchors and a camera-relative local tangent frame. Keep the driveable chassis near the local origin. Rebase by transforming the active position, orientation, linear/angular velocity, camera springs, particles and colliders at the same tick. Test repeated rebases. For far views use a separate depth range or camera-relative globe pass. Preserve the same sunlight direction, shoreline, heading and landmark positions across near and far representations.
5. Use hierarchical terrain tiles with screen-space error, a bounded cache, parent coverage while children load, matched borders and smooth detail transitions. Project roads and buildings onto the same authoritative local surface. Keep collision and visible LOD independent. Pin all currently occupied road tiles plus safe stopping distance and the route ahead. Looking backward must never remove ground. Stream a moving neighborhood as the driver travels beyond the initial block.
6. Generate places from stable world-space seeds. Neighboring chunks share edge contracts for road crossings, height, water channels and parcels. Crossing a boundary, turning back, reloading or teleporting must reproduce the same intersections and building shapes. Never wrap the car around the same little level while the latitude counter changes.

## 2. Make Earth look expensive at every altitude

From orbit, show an Earth with a thin density-dependent limb, cloud systems at a separate altitude, a soft twilight boundary, dark oceans, directional sun glint and dim night lights following actual settlements. Avoid neon outlines and uniform cloud transparency. At high altitude show distance haze, relief shadows, branching rivers, farmland patterns, irregular forests and settlement clusters. At road level use physically shaded surfaces and convincing scale.

- Drive the sky, lighting, reflections, clouds, shadows, fog, ambient color and headlight exposure from one sun vector and clock. Compute local solar orientation from location and date. Default the first view to a flattering local hour. Let the player switch between fixed local time and a shared UTC instant when teleporting.
- Implement altitude-dependent Rayleigh and Mie scattering, ozone-influenced dusk tones, aerial perspective and a finite solar disk. Use precomputed lookup textures or an equivalent efficient approximation. Match the atmospheric horizon to the terrain. At night, preserve shadow detail and limit stars according to exposure.
- Animate multi-scale cloud cover with wind, depth and cloud shadows. On capable GPUs use reduced-resolution volumetrics with temporal stabilization. Keep a layered fallback with a consistent weather state. Provide clear, overcast and rain presets. Rain should wet the road selectively, darken porous stone, collect in depressions and soften the horizon.
- Separate oceans, lakes and rivers. Use view-dependent Fresnel reflection, depth or shoreline-based absorption, wind ripples and sun highlights with sky-reflection fallback. Large ocean waves would look wrong on the Vltava. Lakes have level surfaces. Rivers follow downhill profiles. Add reeds, rocks, gravel, quay walls or beaches according to context. Prevent water climbing hills, leaking onto decks or flickering against shorelines.
- Use linear-light shading, calibrated exposure, restrained tone mapping, contact shadows, distance-aware directional shadows, physically plausible material roughness, normal detail and stable antialiasing. Preserve whites and yellow paint without clipping. Avoid excessive bloom, artificial lens dirt, strong chromatic aberration and permanent depth blur.
- Add wind to vegetation, grouped trees with species and age variation, hedges, meadows, field boundaries, road cuts, boulders, snow lines and exposed rock. Scatter by slope, climate, moisture and altitude. Exclude roads, sidewalks, water and building footprints.

## 3. Generate streets worth driving

Build a connected drivable network first and derive blocks and parcels from it. Prefer lawful local vector extracts such as OpenStreetMap PBF for showcase areas. Respect attribution and data-sharing obligations. No bulk scraping of map tiles. Use local authored route control points where necessary. Coarse global masks must yield to better local geography. Otherwise generate a seeded street network that respects terrain and waterways.

- Fit smooth centerlines with slopes, bank limits and continuous bridge approaches. Generate asphalt, road markings, curb profiles, sidewalks, gutters, intersections, crossings, traffic islands, signals, guardrails and bridge decks. Make the collision mesh follow the road. Clear foliage, props and building footprints from driveable lanes. Use named roads only where data supports the name.
- Divide blocks into lots facing the nearest street. Generate footprint offsets, inner courts, angled corners, roof ridges, dormers, chimneys, terraces, window recesses, sills, balconies, downspouts, ground-floor shops, doorways, rooftop plant and occasional scaffolding. Keep floor heights and facade bays consistent. Reuse facade parts with regional palettes. No field of identical extruded boxes with random window colors.
- Light windows in correlated groups per apartment or floor. Add poles, tram infrastructure where appropriate, benches, street trees, parked background vehicles and signs with coherent scale and placement. Prioritize visual density close to the car. Use instancing, merged blocks, mipmapped material atlases and distant skyline impostors.
- Implement at least these four identifiable destinations. Each needs a useful drive, a named bookmark and a distinct visual composition. Build a continuous Prague route of at least 3 km including a bridge and a return path. Give each other destination a connected route of at least 1 km. Keep expanding roads procedurally outside these focus areas.
  - Prague, Czechia — begin near 50.0755 N, 14.4142 E. Trace the Vltava, embankments, bridges, tram corridors, colorful masonry, red roofs and hillside skyline. Match the supplied street photos. Preserve the river even if coarse global data omits it.
  - Lake Bled, Slovenia — 46.3636 N, 14.0938 E. Author the lake outline, island, church silhouette and wooded slopes when absent. Place the drive on the shore. Add wet rocks, reflections and mountain haze.
  - Shinjuku, Tokyo — 35.6938 N, 139.7034 E. Dense varied midrises, overhead cables, narrow side streets, lit storefronts, restrained signs, left-side driving and a wet-night preset.
  - Monument Valley region, USA — 36.998 N, 110.098 W. Open highway, sandstone formations, dry washes, long sightlines, sparse shrubs and red dust. Use plausible invented roads when appropriate.
- Other locations need plausible regional generation too. Cities should vary by local population, street pattern, building types and climate. Rural pins should produce rural landscapes. Preserve genuine remote terrain without inventing city blocks everywhere.

## 4. Model and drive the supplied car

Build one detailed, bright yellow, early Lamborghini Murciélago coupe matching the supplied image. Use the first-generation nose, headlamp and bumper shapes visible in the references. Avoid mixing later facelift parts or extreme aftermarket wings. The reference car should be recognizable from its silhouette in neutral gray before materials are applied.

- Prefer a legally usable detailed model with documented provenance. If unavailable, author the geometry in Blender with a reproducible script or construct smooth cross-section body panels with carefully placed edge loops. Use reference-matched wheelbase, cabin placement, short overhangs, roof arc, raked glass, wide rear haunches, inset side intakes, genuine wheel arches, lights behind clear covers, rear engine slats, detailed exhaust, panel gaps and side mirrors. Make low-poly collisions separate from the bodywork. Give the car a finished rear because chase view will show it most often.
- Use layered yellow paint with clear coat and soft sky reflections, dark mesh inside intakes, matte rubber with sidewalls, rims, brake rotors and calipers. Animate steering, independent wheel spin, suspension, headlights, brake lights, reverse lamps and scissor doors while parked. Include a stationary inspection camera matching image 1 with both doors raised.
- Build a cockpit with a steering wheel, readable instrument binnacle, live tachometer and speedometer, gear indicator, center console, air vents, leather seat seams, visible pillars and glass. Keep speed and RPM identical to the simulation. Include chase, cockpit, hood and free orbit cameras. Add adjustable FOV, look-back and a stabilized horizon option.
- Use a compact rigid chassis with tire contacts, spring damping, speed-sensitive steering, bounded traction, braking, reverse, gear changes, lateral slip and optional traction assistance. Support slopes, curbs, barrier collisions and stable rest. The car must roll and turn through simulated forces. Teleportation and explicit recovery are the only exceptions. Blend engine audio with RPM and load, road noise with speed and rain audio with weather. Unlock audio on first interaction.
- Bind WASD or arrows to driving, Space to handbrake, C camera, M map, R recovery, L lights, E doors while parked and Esc pause/back. Explain controls in a collapsible help panel. Suspend driving input while text search has focus. Reset held controls on blur.

## 5. Design the dashboard and teleportation

Use a restrained automotive display, unobtrusive while driving. Put a small rotating or north-up minimap and location label at lower left. Show speed, unit, gear and RPM at lower right. A compact location drawer shows nearest named place, region or country when known, coordinates, surface altitude, heading, local time, weather and geographical detail level. Use real telemetry. Never substitute a nearest city label for a verified current address. Distinguish mapped, authored and generated detail.

M opens the same globe with an animated pullback. Keep the vehicle pinned to its true geographic location. Support drag, scroll, keyboard zoom, place search with diacritic-insensitive aliases such as Praha/Prague, decimal coordinates, a clickable globe pin, four featured trips, saved bookmarks and history. Always show a selected destination and a clear Drive here action. The provided table has 7,342 place records. Support any valid global coordinate independently of that table.

Teleport as a transaction. Pause the old car, cancel outdated requests, resolve the destination, preload collision and scenery, find a safe road pose aligned with the lane, verify ground under all wheels and clearances, then commit position, orientation, origin, camera and HUD together. Reset velocity, wheel state and interpolation history. Cancel or fail back to the original location safely. Save the last good pose.

For water, cliffs, inaccessible roofs or roadless terrain, let the camera explore the exact pin. Offer the nearest validated safe drive point with its actual distance and direction, or an explicitly marked generated turnout on suitable land. Never silently relocate a player or invent dry land in the middle of the ocean. Handle poles and the date line. Remember settings, bookmarks and the last valid location locally.

## 6. Run and verify before delivering

Develop a thin complete loop first. Spawn, drive, open globe, teleport, drive again. Then make the full atmosphere, city, water, car and lighting passes above. Keep working after the first functional version. Compare actual captured frames against the references, fix the weakest two visible areas and capture again. Test from the driver's actual eye height and chase camera. A distant skyline cannot compensate for an unfinished street.

Target 60 fps at 1080p on a contemporary midrange desktop GPU and an adjustable 30 fps mode. These are goals to measure. Include quality presets, resolution scaling, capped pixel ratio, asynchronous loading and a small optional performance view. Dispose of evicted terrain buffers, textures and colliders. Never sacrifice safe contact to recover frame rate. Keep heavyweight source files outside the initial player download.

Verify and report the following.
- Clean install, typecheck, automated tests, production build and production preview. Supply exact commands and lockfile. Ensure local assets resolve on static hosting and no secrets are embedded. Provide a Cloudflare Pages-compatible output directory. Do not publish without authorization.
- Automated checks for geographic round trips, date-line wrap, shared chunk edges, water rejection, duplicate teleport requests, safe spawn, forward motion, braking, reverse and bookmark reload.
- Manual driving for at least 3 km in Prague including a bridge, an intersection and a camera reversal. Test every featured trip. Teleport repeatedly between continents, select ocean and polar pins, reload, recover and change lighting without losing control. Check for memory growth after 20 teleports.
- Inspect actual screenshots of the globe, atmospheric limb, Prague waterfront, wet Tokyo night, Lake Bled, desert highway, front and rear car, cockpit and location dashboard. Verify the car can turn and stop in the built game. No mocked screenshots or substitute illustrations.
- Report actual device, browser, backend, frame timing, transfer size and errors where measured. Explicitly identify tests that could not run, including hardware WebGPU if unavailable. Continue independent work. Never label an untested build verified.

Deliver the working project, optimized build, source assets or generation scripts, README, credit ledger, actual screenshots and short test report. End with the launch command, controls, tested coverage and specific remaining limitations. The user should be able to open the game and drive without manually acquiring missing art.

## Primary links if needed

- https://threejs.org/manual/pages/webgpurenderer
- https://rapier.rs/docs/user_guides/javascript/character_controller/
- https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/
- https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
- https://www.naturalearthdata.com/about/terms-of-use/
- https://www.openstreetmap.org/copyright
- https://operations.osmfoundation.org/policies/tiles/
- https://www.lamborghini.com/en-en/news/lamborghini-murcielago-the-first-v12-engine-of-the-new-millennium
