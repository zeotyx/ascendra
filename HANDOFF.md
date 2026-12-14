# Orbit Drive overnight continuation

Local branch `codex/orbit-drive-overnight` started at `271f14a` on main. Gameplay checkpoint `cd6bee8` includes the Prague tram. The subsequent documentation commit contains final measurements and captures. Use `git rev-parse HEAD` for the tip. No remote branch or PR was created. GitHub credentials failed and automatic approval review rejected the push because repository authorization and ownership could not be verified. Preserve the local history.

## Resume here

Read DEVELOPMENT_BACKLOG.md, CHANGELOG.md and Reference-Kit/Master-Prompt.md. Start with the side and front photographs against Evidence/Overnight/Comparison.jpg (baseline left, updated right). Retain the old Blender masters and the gameplay checks. The browser uses the generated runtime assets. Keep new assembly exports under unused names.

Restore from the complete bundle if needed. Run the first two commands only for a fresh checkout. Node 24.22.3 was used here.

```sh
git clone -b codex/orbit-drive-overnight OrbitDrive.bundle OrbitDrive
cd OrbitDrive
git status -sb
npm ci --cache /tmp/npm --no-audit --no-fund
npm run check
npm test
npm run build
npm exec -- vite preview --host 127.0.0.1 --port 4178 --strictPort
```

Open http://127.0.0.1:4178/ or append ?gl to force WebGL 2. On Linux x86-64 the prebuilt archive can also be extracted and run with ./Play-Orbit-Drive beside dist. For checks from another terminal at the repo root, use the system Chromium path if available.

```sh
mkdir -p ../shots
export CHROMIUM=/usr/bin/chromium
TAG=drive node review.mjs
TAG=streets SEARCH=1 node review.mjs
TAG=trips TOURS=1 node review.mjs
node profile.mjs
```

The review script serves local production files through Playwright routing. It steps animation timestamps and cannot measure fps. The final round trip exercised cockpit, inspection, doors, globe and both Czech destinations. The separate search run tested clearing an unknown query, accent-free lookup, saving, arrival, turning, braking, recovery and rainy night lights. The earlier tour covered the other featured trips, invalid water and presets. Check Evidence/Overnight/drive-*.jpg for final camera views, lamps-*.jpg for the street arrival and lighting pass, and trips-*.jpg for earlier travel checks.

## Results and limitations

23 Node tests passed, TypeScript and production build passed. Vite warns about the 953.92 kB JS chunk (276.70 kB gzip). Blender 4.3.2 verified 82 objects and 178558 triangles after GLB round trip. The sampled wheel envelope reached 0.349 m inside a 0.375 m arch radius.

Linux AMD EPYC 9V74, four CPU quota, Chromium 156.0.8078.79, no physical GPU. Raw JSON in Evidence/Overnight. The CPU profile includes synchronous disposal and construction along 12 shifts per city, 108 m at a time out and back, dry daytime, reflections setting on, Ultra off. Initial generation is excluded from shift statistics. It omits rendering and gameplay.

| City | 30cc6a3 median / max ms | 891a95f median / max ms | cd6bee8 median / max ms |
| --- | --- | --- | --- |
| Prague | 541.5 / 1132 | 222.5 / 437 | 258.5 / 520 |
| Pardubice | 375 / 700 | 139 / 337 | 181 / 507 |

Single runs with host variance. The latest run followed an environment restart. Stalls remain visible risks. Earlier in this branch, stationary Prague High on WebGL 2 via SwiftShader at 880 × 500 averaged 0.44 fps over 10 real frame intervals after warmup. Software WebGPU lost the device and the automatic WebGL reload recovered. No hardware WebGPU, long driving benchmark, 20-trip soak or controller validation here. Older NVIDIA results below belong to older revisions.

## Navigation and world

Type at least three letters, for example smetanovo nam. The 472 Prague and 198 Pardubice street results use the longest local name segment for a pin. The north-up inset previews the projected starting lane. Labels are approximate near parallel roads. The 1.66 km pin range per axis uses the original 1.68 km extracts. No new road kilometres or full planet streaming. street_names.py is an optional rebuild using Python, mapbox-vector-tile 2.3.0, Shapely and curl with the dated OpenFreeMap source. Use the checked-in JSON for offline play.

tram.ts uses two connected segments from the existing Prague snapshot and a fictional double-ended Mánes service. The route and board are artistic approximations. It brakes for a driver ahead. Cross traffic, player impacts, junction priority and real service scheduling remain incomplete. Night light pools are baked per terrain patch and do not cast shadows from passing traffic.

## Mapped terrain and profiling
Run `CHROMIUM=/usr/bin/chromium node profile.mjs` to time disposal and synchronous world generation. It uses two fixed paths of 12 shifts by 108 metres after initial generation. No drawing or vehicle simulation. The 16 ground patches are keyed by city, quality, moisture, night and 300 m coordinate. Tile geometry samples the same 4 m lattice with matching border normals. The camera may see the outer ground boundary sooner in one direction. Facades are still synchronous. Profile those and the traffic mesh before claiming smooth shifts.


For matched WebGL captures with stepped animation timestamps, run `CHROMIUM=/usr/bin/chromium node review.mjs` after building. Outputs go to ../shots. Do not use this script for timing.

Navigation now checks the mapped lane before enabling Drive here. Keep the async request counter checks on selection, cancellation and arrival. Retry tests use Node fetch mocks, the two-city browser round trip uses production files.

Traffic transforms are released with their world. Five mesh templates are retained for reuse. Keep the queue and origin shift test when revising traffic.ts.

Use Blender 4.3.2 or compatible. The exporter reopens the just-saved file in the background process because exporting the fresh scene in memory produced identity translations. Verify the GLB with verify_assembly.py in an independent background session.

WebGPU loss triggers a single reload with ?gl=1. Use CHROMIUM=/usr/bin/chromium TIMING=10 node play.mjs with a production preview for an unstepped sample. AUTO=1 enables Chromium unsafe WebGPU for testing. EXPECT_FALLBACK=1 is only for a host known to lose its WebGPU device.

## Vehicle pipeline

The fixed-step model in drive.mjs uses an inferred 1650 kg mass, 0.34 m tire radius, 426 kW power cap, six forward ratios and 3.36 final drive. Values are tuning assumptions. No validated manufacturer simulation is implied. On level ground, 120 Hz full throttle reaches 100 km/h in 3.45 s and full braking stops from 100 km/h in 34.18 m dry or 44.13 m wet. Tests cover a thin obstacle, rest on a grade with the handbrake, six ratios and combined steering and braking.

Start with DEVELOPMENT_BACKLOG.md and CHANGELOG.md. Earlier notes below are historical. The new editable master is Overnight.blend. Keep the prior Studio files for comparison. Regenerate from the project root with Blender 4.3.2 and Node 24.

```sh
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P coachwork.py
node assembly.mjs
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P assembly.py -- "$PWD/Next.blend"
blender -b --disable-autoexec Next.blend --python-exit-code 1 -P verify_assembly.py
node motion.mjs
```

Choose unused output names. Staging now lives in .assembly/. The geometry is inferred from photographs and has open skin boundaries. Motion sampling checks hinge and tire travel, not full mesh intersections. The game uses public/body.json with car.ts. Blender retains the static assembly without the live canvas graphics.

---

# Archived notes through 271f14a

# Orbit Drive · Road GT model checkpoint

## Cloud checkout

The repository root contains the game source, bundled runtime assets and editable Blender files. The extracted reference kit, including its master prompt, reference images and geographic datasets, is in `Reference-Kit/`. The matching gameplay and Blender comparisons are in `Evidence/`. Install dependencies with `npm ci`, then run `npm run check`, `npm test` and `npm run build`. The `dist/` output and `node_modules/` are generated and excluded from Git. The original separately supplied master prompt and zip were unavailable when this checkout was prepared. The extracted kit's `Reference-Kit/Master-Prompt.md` is included.

Launch Play-Orbit-Drive beside dist. Source and Git history are in outputs/OrbitDrive. The previous visual baseline is 6e88820 and the first body revision is 7ddc433. Matched game frames are in ../Models.jpg and studio views in ../Studio-comparison.jpg. The earlier geographic and physics notes below are historical.

## Active model pipeline

- coachwork.py is the editable surface generator. Run blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P coachwork.py from the project. Its public/body.json includes the new fascia, door skins, lamp assemblies and wheel faces. wheel.py supplies the retained tire and barrel. car.ts assembles and animates the components with public/grille.json. The old fascia.json, transfer.mjs, studio.py and rear.py belong to the previous model. Do not mix the legacy overlays into this one.
- Run node assembly.mjs then blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P assembly.py -- /absolute/new-file.blend with an unused path and a writable ../../work/surf. This produces the editable scene and a matching GLB. The saved deliverables are Orbit-Drive-Studio.blend and Orbit-Drive-Studio.glb. They include the steering column, wheel and hinge pivots. Game canvas instrumentation, license text, light changes, door animation and suspension remain in the browser implementation. No baked motion clips or texture UVs in the exchange mesh.
- The supplied front, profile and rear photos informed hood taper, the side blade, five wheel openings and lamp proportions. Surface depths and unseen structures are inferred. Trim, plate and cockpit graphics are original. Axle spacing remains 2.66 m, hubs at +/-0.846 m and nominal radius 0.34 m. Three reference studio views shared ../../work/surf/lock.json. The live DCC session retains the original scene and a study, with OD · Road GT selected at verification. A separate background process saved the new assembly without replacing the open file.
- bays.ts builds near-field openings from the building perimeter, with reveal depths, shop displays, glazing, mouldings, parapets and balcony rails. Mapped areas use a 4 m snapped centre and rebuild beyond 105 m. Other destinations retain the previous pooling and shift thresholds. The inspection camera tests the line from the car against footprint edges and widens its view when walls constrain it.

## Verification

Type check, production build and 14 tests passed. Vite still warns about bundle size. node motion.mjs sampled 210 frames with steering lock, wheel rotation, doors, +/-12 mm wheel travel and the cockpit viewpoint. Sampled maximum outer wheel radius about the nominal axle was 349 mm versus a 375 mm inner lip. Minimum sampled eye-to-door vertex distance was 288 mm. This is not exhaustive collision validation.

The Blender audit reported 152,522 triangles and 77 objects versus 89,180 triangles and 57 objects in Orbit-Drive-Road.blend. Zero degenerate faces, inconsistent shared edges or non-manifold edges other than open borders. Open borders remain on the assembled skins. The GLB reimport audit passed with no differences in counts, hierarchy, bounds, pivots, material assignments or UV set counts. See ../../work/surf/delivery/audit.json and ../../work/surf/reimport/comparison.json.

Use VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json NATIVE=1 FULL=1 OFFLINE=1 with MODEL=new node play.mjs, CABIN=1 node play.mjs and CITIES=1 node play.mjs separately. MODEL verifies body, grille and wheel bytes, then captures fixed inspection poses. CABIN exercises steering. CITIES performs the three-second accelerations and return trip. RTX 3050 Laptop, 1080p High, WebGPU. Prague 60.54 fps average, 48.43 fps 1% low, 19.9 ms p95, 20.7 ms max, 214 MiB JS used. Pardubice 59.99 fps average, 47.17 fps 1% low, 19.6 ms p95, 21.5 ms max, 91 MiB JS used. JS snapshots vary with garbage collection. These samples exclude origin shifts and startup.

## Next edits

Drive an extended mapped route across several 105 m shifts and profile transient allocations. Move facade generation and ground masks to incremental cached tiles. Continue reducing repeated interiors and distant window patterns. Architecture and tree models still use generated details. Improve mirror reflections, cockpit stitching and rear deck material transitions. At extreme steering angles a spoke can cover part of the virtual dial. Dynamic reflections, full planetary continuity and exact photographic matching remain open. No user account or extra assets are needed to play.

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

## Waterfront reconstruction after e0ee9bb

The new daylight baseline is in Evidence/Waterfront/before. Use AUDIT=1 TAG=updated CHROMIUM=/usr/bin/chromium node review.mjs for the matched tour. The WebGPU renderer supports its WebGL2 backend. Use ?gl&single to compare the original single shadow map. The original HDR is correctly tagged and color textures already decode as sRGB. Static sky reflections, weak contact lighting, tiled pavements, flattened tree silhouettes and storefront repetition are the largest issues. The game loads generated panels, not the static export.
