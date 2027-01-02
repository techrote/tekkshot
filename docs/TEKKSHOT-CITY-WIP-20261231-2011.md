# South Manifold service promenade — 2026-12-31 20:11 UTC

Exact #2 parent `a87760765fcf221638fbc3a433dd6313ace77ec4`, tree
`79210f29a23e0a802a835e4a8c38b31975f8c2fd`. A previously empty south-apron
strip between the ring road and southern retaining works becomes a low
industrial service promenade, not another copied factory interior.
The 26-unit raised low deck has two longitudinal approaches and a genuine
midpoint return to the parallel grade street. Two open task shelters and
short physical guards frame three openings. Actual return connects the
grade near Cargo to the promenade and on toward the kiln approach. No new
triggers, invisible blockers, movement systems, custom steering, physics,
renderer, input or shared runtime change. Distinct lower profile and
efficient architectural panels deliberately favor readable choices at
speed over another large decorative mosaic.

`tekkshot-city-south-manifold.mjs` is an editable isolated authoring module:
JSON reconstruction/translation tested, shape/envelope restrictions, 16
structural descriptors (including six ramp/lip patches), 46 decorative
parts. Actual collision has 22 additional records and 12 ramp triangles
(295 and 84 city totals); previous records are unchanged in identity and
geometry. Scene key v18 reflects changed authored collision/presentation;
no replay or identity compatibility workaround. City grade lane at z850
is unchanged. The current general visual style is intentionally still
low-poly, not a claim of final high-fidelity city rendering.

During initial host traversal the 26-unit slope meeting the solid deck
directly snagged the player's collision body at x-738. Physical flat
ramp lips, not pose changes or softer collision tolerances, provide
appropriate top clearance before the solid slab in all three approaches.
The first quick return descent left the ramp airborne; intermediate
ordinary movement targets proved a supported descent and reverse ascent
with real ramp contact without changing physics.

Host qualification **5/5** focused tests: exact module reconstruction and
translation, 66/100 Hz through route, middle return and reverse middle
recovery, real deck/approach/return contact, no falls, invalid states,
teleports or collision-budget hits. All six route witnesses complete:
peak 250–280 units/s, centre deck y42 (26-unit deck plus clearance),
graded exit y16. Upward street recovery has 100/172 actual return
contacts; descending return 9/12 contacts. Parallel grade comparison
matches bare parent motion exactly at both rates. Only directly
affected prior grade loop/service and shared collision census replayed,
**5/5**, grade max y16. No repeated unrelated path suite.

Actual canonical browser `tekkshot.html?map=city&renderer=webgl`, pinned
Chromium 141.0.7390.0 with locked Playwright 1.56.1, SwiftShader requested,
1280×800. Ordinary keyboard movement from spawn to south street
[-950,16,1012.3], west deck [-691,42,1012.3], junction
[-557.5,42,1012.3], and back to grade [-557.5,16,850]; a standard held
look back reached yaw 171.9°, tick 564, zero falls, one canvas, no page
errors. Both actual framebuffer screenshots inspected: distinct teal
and cream junction dashes point out the broad north return toward Cargo
and Exchange, a clear grade entrance is framed by open maintenance
canopies and low contrasting rails. The paired approach shelters cast
real shadows over the visual access path; the scene is navigable but
industrial detail remains intentionally lightweight. Native WebGPU,
Firefox, human play, hardware GPU performance and distribution are
not qualified.

Local source-tree package builds and validates 275 checksummed files
including the new modular city source; offline Node/Python servers pass.
This is a working-tree test artifact, not a clean committed release or
public Pages update. Reproduce:
`node --test tekkshot-city-south-manifold.test.mjs`;
`TEKKSHOT_BROWSER=/path/to/chromium TEKKSHOT_MANIFOLD_SCREENSHOT=/tmp/manifold node tekkshot-city-south-manifold-browser.test.mjs`.
