# Condensate Overwalk — city v24
Exact parent: 9b1686aa0b7a719596b185b2b5fe60525c89f2ca. 2027-01-01 04:11 UTC hourly.

## Change
A grade-separated industrial pedestrian/service crossing on Sump Junction at x -558..-208 / z -852..-756, with a supported 56-unit raised deck, 48-unit soffit, two 100-unit ramps and 24-unit flush transition lips. Real piers and rails support the scene; the lower north-south 82-unit passage is independently navigable under the exact same upper intersection. Brick/oxide/cool service-lights reinforce location. No launch trigger, pad or traversal mechanic added. Only current city changes; exact v19 through v23 remain resolvable, including the historical v22 Chrome variant. The initial ramp without a flush transition trapped ordinary movement at the seam: the physical lip corrected it without adding a teleport or changing movement. Geometry: 355 collider records (+13), 120 triangles (+8), 4288 rendering objects (+84).

## Qualification
DevRig CPU/Node native: 206/206 selected city/replay/movement regression tests before extraction of common inputs; final focused city and snapshot rerun 28/28 after extraction. 66 and 100 Hz ordinary directional inputs cross the upper deck at y72.001 then reach grade at x approximately -188, y16.001. Lower route passes beneath same xz at y16.001 and exits north z approximately -722. On old v23 the same input remains at grade (max y16.001 vs new y77.608 / 78.251). Upper peak 271.658/266.247 speed units. Under-deck jump y31.999; adjacent open apron jump y61.557/61.561, with normal lower recovery. No fall, teleport, invalid or tick-budget event.

Actual DevRig Chrome 159.0.8154.113 headless software SwiftShader, local-only network: 1707-tick real v24 replay watched to exact verified end using normal browser interface. Screenshot at XYZ -407.2,72.0,-804.0 confirmed raised deck visual. Archived v19/v20/v21/v22 canonical/v22 historical browser/v23 short replay playback all verified; incompatible scene and tampered replay refused, stop/restart verified, fresh live export revalidated; zero page errors and no external request. No foreground input, hardware GPU claim, or human playtest.

Exact canonical v24 scene 0703e76d93a56fd1; prior hashes v23 6307ecc52a45cb11, v22 cc18edc8df96115c (historical Chrome bdaff066a55f109a), v21 f96c768da41d1c71, v20 5c1c85c4048dbf30, v19 6ffc951d6eb2b989. All nine existing touched file preimages independently matched remote parent raw SHA.

Build created 286 files from an isolated copied source tree without Git metadata. Bundle check confirmed all checksums/local imports and Node offline server; the unmodified harness hit Node24.21.0 internal Undici assert !this.paused twice after reporting Node server PASS, before Python server PASS. Not a complete portable bundle qualification; no change made to shared build utilities.

## Next
Keep new route physically distinct and archive v24 verbatim before altering geometry again. Consider stronger sightline/lighting contrast around the lower passage and varied connected environments rather than copying ramps. No Git push, merge, deployment or public Pages change by this lane.
