# Orbit Drive · Czech centre checkpoint

Playable Linux build in ../OrbitDrive-Linux.tar.gz. Start ./Play-Orbit-Drive alongside dist. See README.md for controls. Original project history starts at 1e22ef3 in this local Git repository. The map checkpoint is cb71076 and the first integration is 5d67b0e. Keep the parent home Git repository separate.

## Shipped and verified

- streets.py converts clipped OpenFreeMap vectors and independent Terrarium DEM data to public/maps. Prague has 1,986 road polylines, 6,371 footprint polygons and 464 tram lines. Pardubice has 2,402 road polylines and 5,142 building polygons. These are counts of processed features, not distinct addresses. Roof preprocessing in roofs.py uses constrained triangulation and inset distances. Restore data from Git before attempting network rebuilds. Optional regeneration uses ../../work/mapenv/bin/python streets.py followed by roofs.py with requests, numpy, scipy, Pillow, mapbox-vector-tile and Shapely 2.1+. Cache is ../../work/maps.
- network.mjs applies a local tangent approximation, bilinear filtered elevations and a road and wall spatial index. Main.ts loads before spawn and supports both featured buttons and nearby pins. town.ts generates neighborhood meshes, pavement masks, mapped water and vegetation, rail geometry, facade details and minimaps. landmarks.ts describes Prague's water tower and gallery and the Pardubice theatre. traffic.ts instances parked and moving vehicles. Generic destinations retain the previous engine and pooled resources.
- Live Blender gateway inspection found a clean 53-object saved assembly. rear.py added an isolated four-mesh collection. MCP verified 57 objects and all 4,608 exported triangles by counts and vertex positions. An independent Blender background save produced Orbit-Drive-Road.blend with an identical fascia.json. Original file preserved. Glass, paint, lamps, diffuser surround and traffic vehicle shapes were refined. No existing game asset was imported.
- npm run check, npm test (13) and npm run build passed. Vite still warns about main bundle size. Chromium 156 WebGPU tested both centres, reset, movement, doors, cockpit, globe, round-trip Prague–Pardubice–Prague and other destinations. The four older destination trip checks preceded the final traffic mesh rounding. Matched captures in ../Geography.jpg use 1e22ef3 at left and this build at right. compare.mjs accepts TEST_DIST pointing at the baseline build and reproduces the old pose via storage. New captures use CITIES=1.
- Isolated WebGPU High 1920 × 1080 on RTX 3050 Laptop 6 GB, 3 seconds of W per city after warm up. Prague 44.84 m, 60.55 fps, 49.88 fps 1% low, 18.8 ms p95, 20.1 ms max and 70.7 MiB JS used. Pardubice 38.48 m, 60.21 fps, 51.02 fps 1% low, 18.7 ms p95, 19.6 ms max and 64.3 MiB JS used. Low is reciprocal of mean slowest 1% intervals rounded up. Whole-device VRAM via nvidia-smi at 200 ms peaked at 1548 MiB from 18 MiB initially. Earlier Pardubice run with overlapping processes had a 138.6 ms frame. No conclusion about sustained performance. These short tests exclude startup, loading and origin changes.
- Recheck from the project directory with npm run build followed by VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json NATIVE=1 FULL=1 OFFLINE=1 CITIES=1 node play.mjs. Use TRAVEL=1 instead for other trips. ROAD=1 explicitly selects the legacy synthetic Prague straight road for controlled 3 km comparisons.

## Limits and continuation

1. Each city covers a 3.36 km square. Roads follow mapped lines, widths are class estimates. Some one-way direction, intersections and deck levels are approximate. Buildings can overlap. The water material follows terrain and does not model independent hydraulic levels or bridge clearances. The urban DEM is smoothed and the Vltava corridor moderated toward 194 m. Improve footprint deduplication, bridge surfaces and edge cues. Validate more roads and landmarks in both directions. The original 3 km benchmark is not a mapped route.
2. Loading is asynchronous per destination, but geometry, masks and 300 m shifts remain synchronous. Move these into worker tiles, cache adjacent buffers and test continuous driving through many turns and shifts. Traffic uses polylines with limited continuations, may stop or recycle and lacks full junction rules, collision response and pedestrians. Facades remain stylized. Add shop interiors, masonry variation, more landmarks and grounded night lighting.
3. The global and local meshes remain separate, with generated streets elsewhere. Continue seamless spherical LOD, stitched DEM borders, atmosphere, advanced reflection and shadow passes. Validate Ultra, WebGL fallback and extended GPU memory after the mapped changes. Preserve original physics and the Blender sources.

## Historical baseline before maps

### Earlier graphics build

- Editable Orbit-Drive.blend includes the original default scene and an Orbit Drive assembly with 53 objects and 84,572 mesh faces. The DCC gateway was available. A Blender library write crashed the initial default session. Rebuilt in isolated background mode and verified the reopened scene and matching grille through MCP. See MCP-REPORT.md. Never run studio.py in a working GUI session.
- Blender coachwork and door skins, new wheel details, brakes, mirrors, trim, exhausts, grille and instruments. Local Poly Haven HDR and surface textures, modular facades, street furniture, trees, water, sky, shadows, minimap and orbital night lights. Mapzen elevation covers the globe and four regional patches. See README.md and credits for regeneration. Driving uses generated terrain. The orbital mesh and local scenes remain separate.
- Reuse destination-specific geometry, materials and growable instance buffers across snapped origin changes. Keep fog and solar lighting stable on road shifts. World-space material and grade coordinates use a shared origin uniform. The cache assumes one active local scene. Rebuilds are still synchronous.
- Type check, 10 tests and production build passed. Vite warns about the 905 kB main JS chunk. Local dist is about 23 MiB. Before frames in ../before at 880×500, new captures in ../shots at 1920×1080. The comparison is visual, not a controlled renderer benchmark.

## Reproduce

From outputs/OrbitDrive run npm run check, npm test and npm run build. Start ./Play-Orbit-Drive if port 4178 is free. In a separate shell in the project run the following for the tested RTX 3050 6 GB Laptop GPU on Linux with Playwright Chromium 156.

```sh
export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json NATIVE=1 FULL=1
ROAD=1 node play.mjs
VIEWS=1 node play.mjs
TRAVEL=1 node play.mjs
```

## Driving measurement

High detail Prague, WebGPU on the NVIDIA adapter, 1920 × 1080. One straight 3 km run per revision using animation-frame intervals. Before pooling, 49.4 fps average, 18.8 ms p95, 2959.4 ms maximum and 29 frames above 50 ms. After pooling, 3003.94 m in 39.27 seconds, 2328 intervals, 59.29 fps average, 18.7 ms p95, 106.5 ms maximum and 11 frames above 50 ms. These are individual runs, not guarantees. Results exclude startup.

