# Orbit Drive development queue

## Ordered next work
1. Compare new panels with matched gameplay captures. Inspect corner joints and wheel clearance.
2. Break up repeated shops, flat gallery ribbons and tree silhouettes in Prague and Pardubice.
3. Reduce synchronous raster and geometry work during the 105 m shifts. Keep Ultra and provide four presets.
4. Improve tire force limits and test repeated braking and high speed control.
5. Connect planetary and local terrain, expand mapped coverage and improve traffic continuity. Profile actual RTX WebGPU routes.

## Checked in
- Revised coachwork, rear lens covers, plate recess, rolled exhaust tips, seat detailing and regenerated Blender/GLB assembly.
- Reviewed the car at rest and with doors open. Added city shop and vegetation pass. More distant architecture still repeats and trees still rely on alpha cutouts.
- Completed terrain reuse, typed geometry, lighting and quality presets. Remaining shift costs need incremental facade and road batching.
- Driveline, combined grip and sweep regression tests pass. Further work includes per-wheel slip, limited-slip differential and contact impulses.
- Added preflight and retry for mapped roads. Remaining navigation work includes visualizing mapped bounds and a continuous descent.
- Traffic still needs signal logic and player contact response. Route continuation depends on matching OSM endpoints.
- Completed the quarter-window correction and verified the regenerated GLB hierarchy, pivots, bounds and triangle counts.
- Tested the preset switches and fixed a blank paused framebuffer. Verified fallback after WebGPU software adapter loss.
