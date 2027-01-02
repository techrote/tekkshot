# Rivet Hollow — 2026-12-31 23:11 UTC city lane

Base draft #2 `981d39f6884d148f8e987592e40547272240ab76` (exact detached
checkout). The previously empty southeast apron south of the ring
road becomes a grade-level pair of low, segmented inspection shrouds,
rather than another factory L-route or raised promenade. The two covers
have actual 24-unit underside clearance and 38-unit roof height;
32-unit standing hulls physically stop, 16-unit crouched hulls pass.
A fully open central repair pocket allows standing recovery and a broad
north exit to the existing grade street. Real end jambs and rear sills,
grimy teal enamel, warm task-strip details, ribs, a bench and a drain-line
marking distinguish the intended traversal visually. The parallel ring
road remains unmodified. All 66 decorative elements are explicitly
visual-only. These nine added physical objects increase the shared
collision census from 295 to 304; the donor's 84 ramp triangles and
all previous collision records are preserved. City ID v19 records
the genuine new geometry; no replay identity workaround.

Source module is portable/validated, exact JSON rebuild and translation
check, malformed 32-unit soffit and narrow envelope refusal. Corrected
legacy city chunk indexing expectations to stable absolute registry
positions: those indices had already become stale when South Manifold
was appended. New chunk appended after South Manifold, with all existing
positions unchanged; exact structural count updated with matched
old-vs-new comparison. No shared movement, controls, profile,
renderer, physics or UI change. Crouch/slide tests below use the base
independent action profile; root-owned unified stance remains separate.

**CPU evidence, 66/100 Hz:** 7/7 new native Node tests, plus 1/1 shared
collision census and 1/1 preceding manifold's exact geometry/reconstruction
witness. All actual movement begins at normal city spawn and uses
ordinary yaw/direction actions. Standing hits real west cover at
x391.998 (118 units short, 83/124 soffit contact ticks); crouched traversal
can fit to x510; premature standing is refused at the cover, then released
in the clear center pocket x670. Actual north escape ends at
z850.91/850.26 on the normal grade. A moving crouch-slide joins both
covers in one flow with 285u/s peak and 170/258 actual slide ticks, exits
to x1100 z850 at standing clearance, no falls, teleports, invalid states,
or contact budget hits. Parallel grade lane matched the same geometry
minus Rivet Hollow exactly at each rate (positions, elapsed, speed,
budget and contact receipts unchanged). No hardware GPU/browser or
human-fun claim; CPU-only qualification avoids user's live machines.

Reproduce:
- `node --test tekkshot-city-rivet-hollow.test.mjs`
- `node --test --test-name-pattern='shared collision scene' tekkshot-city.test.mjs`
- `node --test --test-name-pattern='authored local geometry round trip' tekkshot-city-south-manifold.test.mjs`

No publication, merge or Pages changes from worker.
