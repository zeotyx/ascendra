# Changes since 271f14a

- Revised the existing Road GT surface generator and runtime parts. Added Overnight.blend and Overnight.glb alongside the previous masters.
- Made assembly staging independent of the checkout parent. Added a system Chromium path option for Playwright.
- Added striped awnings, counter displays, pendants, dressed stone bases, grouped night windows and glazing variation in mapped cities. Divided the Mánes ribbon windows and added tapered street trees with broader branching.
- Cached mapped terrain in sixteen filtered patches, reduced geometry allocations and indexed facade quads. Added CPU regeneration profile.
- Applied asphalt wear to mapped roads, varied damp roughness, tied twilight to sun elevation and added Low and Ultra presets.
- Replaced constant forward acceleration with an approximate torque curve, gear changes, drag, launch coupling and combined tire demand. Added swept clearance checks, grade holding, pitch response from actual acceleration, and common engine speed for HUD, cockpit and audio.
- Check mapped lane availability, distance and bearing before travel. Share duplicate downloads, reject incomplete elevation files and allow retries without discarding the active drive.
- Reused five traffic batches and cached paths. Retained moving vehicle state and paint across neighborhood shifts. Added grade alignment, following gaps and distance checks before recycling.
- Restored the quarter windows above the flanks, folded the deck louvres and closed vertical wheel well returns. Regenerated the editable model and fixed missing transforms in Blender 4.3 GLB export.
- Added layered near-field branch tips and procedural bark. Extended stepped browser tests for featured destinations, ocean rejection and presets.
- Reorganized graphics and driving controls. Redraw once when a paused setting clears the framebuffer. Retry WebGL 2 once on WebGPU initialization failure or loss. Added timing mode and stepped travel tests.
- Indexed 670 Czech street destinations and added a lane preview, nearby street labels, compass headings and stale search cancellation. Extended the mapped pin range to 1.66 km per axis within the existing extracts.
- Reused streetlight locations to shade graded pavement and wet roads with cached pools of light at night.
- Added a red and cream double-ended local tram on two joined sections of the existing Prague rails. Its motion accounts for grade, the driver ahead and changes of local origin. The service is fictional.
