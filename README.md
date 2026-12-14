# Orbit Drive · playable development build

On Linux x86-64 open Play-Orbit-Drive alongside dist. The static Go executable serves dist on 127.0.0.1 port 4178 (or another free port) and invokes xdg-open. The server stays running until its process exits. No package installation is needed for play. If your file manager strips execute permissions use the included tar archive, which records them. A modern browser with WebGPU or WebGL 2 is required. Append ?gl to force WebGL 2.

Drive with WASD or arrows. S brakes and then reverses. Space applies the handbrake. R returns to the local start. C cycles chase, cockpit, hood and inspection. Drag in inspection and scroll to zoom. Hold B for a rear view. E opens and closes doors at rest. L toggles lights. M opens Earth. Drag, zoom, click a pin or type a place or decimal latitude and longitude. Choose Drive here. Esc returns or pauses. Click the minimap for coordinates. The pause menu includes water reflections, UTC lock, a level horizon toggle, High detail and Balanced presets. Balanced selects 75% resolution, disables the planar reflection pass and caps at 30 fps. It also controls weather, time, resolution and frame cap.

## Development

From this directory with Node 26 run `npm ci`, `npm run check`, `npm test`, `npm run build`. The output is dist for root-level static hosting. For browser tests start `./Play-Orbit-Drive` with 4178 free and run `node play.mjs` with Playwright Chromium installed and a sibling shots directory. The script creates an isolated profile, restricts requests to loopback and writes JPEG captures. Build the launcher with `CGO_ENABLED=0 go build -ldflags="-s -w" -o Play-Orbit-Drive launch.go`.

Runtime assets are included. Regenerate wheels with `blender --factory-startup -b -P wheel.py`. Regenerate tables with `node prepare.mjs /path/to/OrbitDrive/WorldData`. Copy the supplied July JPEG to public/earth.jpg and use `magick public/earth.jpg -resize 1024 public/boot.jpg`.

## Credits

NASA Visible Earth Blue Marble July (supplied JPEG and reduced boot texture). Natural Earth public domain vectors indexed and rounded for search and land classification. See CREDITS.md for kit sources and visual references. Reference photography is excluded from gameplay. Three.js r187 MIT including RoomEnvironment, see public/THREE-LICENSE.txt. Original octave noise texture generated in Blender by weather.py. Rebuild with `blender --factory-startup -b -P weather.py`. Original procedural vehicle, wheel profiles, materials, roads, scenery and interface created here. No manufacturer affiliation. See HANDOFF.md for scope and known limitations.

## Graphics revision

The packaged game requires no build tools. Orbit-Drive.blend is the separate editable car assembly. Keep it alongside the project if editing it. The game loads baked vehicle data, not the Blender application. The original source files are preserved. For asset developers only, regenerate body.json with `blender --factory-startup -b -P coachwork.py`. Rebuilding the Blender assembly requires a fresh project copy with no existing Orbit-Drive.blend, and a writable ../../work folder. Run `node transfer.mjs`, then `blender --factory-startup -b --python-exit-code 1 -P studio.py`. The latter exports the grille and native scene. The static transfer excludes the grille to avoid duplicating it.

Optional asset rebuilds use `node assets.mjs` for Poly Haven and `node build-relief.mjs` for elevation tiles. They require a network connection. The actual game only reads local files. The world dataset is 1024 × 1024 signed metres in Web Mercator with polar clamping. Four regional 160 × 160 patches supply terrain context independently of the generated street profile.

Additional tests with the launcher running include `TRAVEL=1 node play.mjs` for driving and four destinations, `VIEWS=1 node play.mjs` for matching views, and `ROAD=1 node play.mjs` for a 3 km straight drive. FULL=1 requests a 1920 × 1080 viewport. GPU=1 requests software WebGPU. For the tested Linux NVIDIA configuration the prefix was `VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json NATIVE=1 FULL=1`. These settings apply to a single test process. Check adapter output and browser errors before relying on any timings.

## Czech streets

Press M and choose Prague or Pardubice, then Drive here. Both featured city centres load offline street data, sloped terrain, footprint buildings, green space, water and local minimaps. Select a coordinate within 1.45 km on each axis of either anchor to start on a nearby mapped road. Each extract extends 1.68 km along each axis. The car stays within its road network. At the edge, turn back or choose another destination. The wider world retains generated roads. Ultra city detail is an additional checkbox in the pause menu. Select High first, then enable Ultra.

The Blender road revision is in the source folder as Orbit-Drive-Road.blend. Preserve the original Orbit-Drive.blend. The separate collection adds the curved fascia over the existing assembly. The browser replaces the corresponding trim at runtime. See HANDOFF.md for tests and development instructions.
