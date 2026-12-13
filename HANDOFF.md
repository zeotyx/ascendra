# Orbit Drive · 14 December checkpoint

Playable development build. Source and local dependencies are in outputs/OrbitDrive. See README.md for launch and rebuild commands. Original brief at /home/axel/Downloads/Master-Prompt(1).md and extracted references under ../../work/OrbitDrive. No public deployment.

## Current graphics build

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

## Next steps

1. Profile the longest origin-change frames. Move district generation into deterministic worker tiles, keep the current driving corridor pinned and preserve collisions. Recheck the 3 km drive and run STRESS=1 for memory after 20 trips. Repeat physical controller, audio, bridge loop, weather and long-session checks. Prior WebGL stress results predate the new cache.
2. Implement stitched spherical LOD from orbit through street scale, local elevation and vector streets, accurate shorelines and long-range coordinate updates. Add cancellable preloading and validate wheel clearance before committing a trip. Improve the approximate sky with multiple scattering and volumetric weather.
3. Compare vehicle silhouettes and cockpit against supplied photos. Refine panel seams, foliage, distant neighborhoods, suspension damping, tire forces and traction assist. The car is custom modeled and the city layouts are procedural. The full realism target remains open.

