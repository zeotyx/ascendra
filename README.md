# Orbit Drive · playable development build

On Linux x86-64 open Play-Orbit-Drive alongside dist. The static Go executable serves dist on 127.0.0.1 port 4178 (or another free port) and invokes xdg-open. The server stays running until its process exits. No package installation is needed for play. If your file manager strips execute permissions use the included tar archive, which records them. A modern browser with WebGPU or WebGL 2 is required. Append ?gl to force WebGL 2.

Drive with WASD or arrows. S brakes and then reverses. Space applies the handbrake. R returns to the local start. C cycles chase, cockpit, hood and inspection. Drag in inspection and scroll to zoom. Hold B for a rear view. E opens and closes doors at rest. L toggles lights. M opens Earth. Drag, zoom, click a pin or type a place or decimal latitude and longitude. Choose Drive here. Esc returns or pauses. Click the minimap for coordinates. The pause menu includes water reflections, UTC lock, a level horizon toggle, High detail and Medium presets. Medium selects 75% resolution, disables the planar reflection pass and caps at 30 fps. It also controls weather, time, resolution and frame cap.

## Development

From this directory with Node 24.22.3 or 26 run `npm ci`, `npm run check`, `npm test`, `npm run build`. The output is dist for root-level static hosting. For browser tests start `./Play-Orbit-Drive` with 4178 free and run `node play.mjs` with Playwright Chromium installed and a sibling shots directory. The script creates an isolated profile, restricts requests to loopback and writes JPEG captures. Build the launcher with `CGO_ENABLED=0 go build -ldflags="-s -w" -o Play-Orbit-Drive launch.go`.

Runtime assets are included. Regenerate wheels with `blender --factory-startup -b -P wheel.py`. Regenerate tables with `node prepare.mjs /path/to/OrbitDrive/WorldData`. Copy the supplied July JPEG to public/earth.jpg and use `magick public/earth.jpg -resize 1024 public/boot.jpg`.

## Credits

NASA Visible Earth Blue Marble July (supplied JPEG and reduced boot texture). Natural Earth public domain vectors indexed and rounded for search and land classification. See CREDITS.md for kit sources and visual references. Reference photography is excluded from gameplay. Three.js r187 MIT including RoomEnvironment, see public/THREE-LICENSE.txt. Original octave noise texture generated in Blender by weather.py. Rebuild with `blender --factory-startup -b -P weather.py`. Original procedural vehicle, wheel profiles, materials, roads, scenery and interface created here. No manufacturer affiliation. See HANDOFF.md for scope and known limitations.

## Graphics revision

The packaged game requires no build tools. Embankment.blend is the editable vehicle assembly and Embankment.glb is its portable static counterpart. The browser uses baked panels, wheel and grille data and adds dynamic instruments and animation. Developer instructions are in HANDOFF.md.

Optional asset rebuilds use `node assets.mjs` for Poly Haven and `node build-relief.mjs` for elevation tiles. They require a network connection. The actual game only reads local files. The world dataset is 1024 × 1024 signed metres in Web Mercator with polar clamping. Four regional 160 × 160 patches supply terrain context independently of the generated street profile.

Additional tests with the launcher running include `TRAVEL=1 node play.mjs` for driving and four destinations, `VIEWS=1 node play.mjs` for matching views, and `ROAD=1 node play.mjs` for a 3 km straight drive. FULL=1 requests a 1920 × 1080 viewport. GPU=1 requests software WebGPU. For the tested Linux NVIDIA configuration the prefix was `VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json NATIVE=1 FULL=1`. These settings apply to a single test process. Check adapter output and browser errors before relying on any timings.

## Czech streets

Press M and choose Prague or Pardubice, then Drive here. Both featured city centres load offline street data, sloped terrain, footprint buildings, green space, water and local minimaps. Select a coordinate within 1.66 km on each axis of either anchor to start on a nearby mapped road. Each extract extends 1.68 km along each axis. The car stays within its road network. At the edge, turn back or choose another destination. The wider world retains generated roads. Enter at least three letters of a street name, for example smetanovo nam. Accents are optional. The north-up preview shows the requested pin and actual driving start. The 670 street results use local label segments, so check the preview at junctions.

The earlier overnight pass added Overnight.blend and Overnight.glb. See HANDOFF.md for regeneration and DEVELOPMENT_BACKLOG.md for status.

Graphics presets in Esc include Low (50%, 30 fps), Medium (75%, 30 fps), High (100%, reflections), Ultra (150%, reflections and dense city meshes), Cinematic (200% with Ultra features). You can adjust them individually.

## Overnight build

The new red and cream tram follows the mapped Prague embankment tracks. Its shuttle service is fictional. For a test drive press M, search for `smetanovo nam`, check the arrow in the preview and select Drive here. Try Rain at 22:00 in the pause menu and toggle the headlights with L.

See [the gameplay comparison](Evidence/Overnight/Comparison.jpg), [performance and continuation notes](HANDOFF.md) and [credits](CREDITS.md). The earlier machine-specific results in archived notes describe previous versions.

See [matched car and street views](Evidence/Waterfront/Comparison.jpg), [regional comparisons](Evidence/Waterfront/Regions.jpg), [studio renders](Evidence/Waterfront/Studio.jpg) and [asset sources](ASSET-MANIFEST.md).

## Embankment lighting update

For a nighttime drive in Pardubice, press Esc, set the time to 23 and select Rain. Resume and press L to turn on your headlights. High, Ultra and Cinematic enable screen-space wet reflections and ambient occlusion on WebGPU when reflections are enabled. The fallback uses local probes. See [the matched daylight, vehicle and weather comparisons](checks/Comparison.jpg).
