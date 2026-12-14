# Orbit Drive development queue

Use HANDOFF.md for commands and Evidence/Overnight for the comparison set. The current playable milestone is cd6bee8. Keep history and existing quality controls.

## Next work in order

1. **Car silhouette and optics.** Compare drive-side and drive-front at matching perspective with the original photographs in Reference-Kit. Concentrate on the rather square bumper corners, thick pillars, flat intake and front lens highlights. Blend the skin boundaries in coachwork.py, then inspect the runtime panel gaps, full steering travel and open hinge clearance. Run the independent Blender round trip.
2. **City detail and stalls.** Instrument bays.ts and town.ts separately during the 108 m benchmark. Retain facade and curb geometry by spatial region across shifts. Make distant walls agree with near shops and vary window framing, rooflines and building entrances. Check transitions by driving the same path both ways. Ultra must remain selectable.
3. **Geography.** Make the two extract borders visible in navigation, test edge starts and intersections, and extend real coverage from adjacent licensed tiles with seam tests. Model bridges separately from the height grid. Street names come from nearby segments and can be ambiguous. Generated streets outside the centres and the planetary descent still need geographic continuity.
4. **Traffic and handling.** Link tram routes by track topology and add real stops. The local shuttle reverses on one bounded stretch. Test conflicting road and rail movements before adding signal logic, traffic collisions or pedestrians. Check dry and wet cornering, tire slip, high-speed braking and controller input on hardware.
5. **Atmosphere and hardware.** Improve flat river surfaces and distant trees. Check illumination tile edges at sunset and rainy nighttime reflections. Run production WebGPU and WebGL drives on physical hardware with adapter, build, viewport, weather, settings, p95 and worst frame times. Log memory over 20 destination changes. Investigate Vite's large initial JS chunk.

## Completed this branch

- Regenerated bodywork, optics, quarter glass, arch returns and editable exports. Verified static mesh transforms, bounds, pivots and counts. Exercise moving parts in the game.
- Updated storefronts, Mánes glazing, tree branches, pavement wear, moisture and twilight. Added night lighting from the same fixtures that appear over the road.
- Added tiled ground reuse, compact geometry, retained traffic state, a Prague tram, vehicle following and a fixed-step drivetrain with combined grip and swept checks.
- Added four presets, paused redraw, WebGL recovery, trip preflight, searchable street labels and an arrival preview. Recorded gameplay captures and timings separately.
