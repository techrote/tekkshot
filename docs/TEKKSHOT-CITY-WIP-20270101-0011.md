# West Slipbank — 2027-01-01 00:11 UTC city lane

Exact parent `c0aa24a6866eb9629ac17c4103700d1f1b715d79`. The otherwise
open retaining-wall apron west of the ring, between the Ash Settlers
and south works, becomes an optional paired chute route. Two physical
115-unit-wide, 170/168-unit-long sloping maintenance faces, each divided
into two exact-seam panels, give distinct north/south departures. Their
lower edges are flush to grade; the high edges sit against the existing
retaining wall. Both launch points are on the open apron rather than in
the ring street and have octagonal amber paint, a mint direction chevron
and paired low markers. Rib frames and toe markings are explicitly
render-only. The material/geometry gives an industrial interpretation
of the owner's new Switchyard mini-ramp/E launch control, not another
practice yard or auto-launch trigger.

**Verified native Node, fixed input only.** Actual base scene objects and
collision records preserved; eight new ramp triangle records (304→312;
84→92 triangles), no new volume triggers or colliding marker parts.
Strict editable chunk copy, translation and duplicate/envelope refusals.
Cross-engine-sensitive visual transforms and unit vectors are rounded
with the existing yard precedent. The prior v19 descriptor remains
exported as `legacyCity`; its existing native replay identity at 66 and
100 Hz is unchanged. The active city properly changes to v20 rather
than pretending the old geometry and new geometry match. No playback
selection/runtime edits by this lane; explicit legacy source is available
for a separate integration decision.

Actual walks from ordinary city spawn approached each pad, waited grounded
(no auto-launch), pressed `interact` (E in the current runtime), held it
without a second event, hit the named native triangle face, achieved
sustained SURF, landed normally at y16.001, and returned along the ring
road to the starting area. No direct state injection, no falls, collision
budget hits, teleports or invalid state. Node replay export verified
against the new city, and legacy replay mismatches correctly refused.

| Hz | Pad | Surf ticks | First actual native surface | Complete return ticks |
|---:|---|---:|---|---:|
|66|Northward|26|bank-north-1|632|
|66|Southward|25|bank-south-0|661|
|100|Northward|39|bank-north-1|951|
|100|Southward|39|bank-south-0|904|

Peak airborne center height ~108.66 units. Northward lands at z682–685,
southward at z1019; both return to x≈-950, z≈850. The matched parallel
ring remains bit-for-bit identical to v19 in position/velocity at tested
waypoints, with distant E producing no launch. 7/7 focused tests passed.
The first test driver overshot its exact stopping target because the latest
unified forward control keeps velocity despite analog approach magnitude;
corrected the *test* by braking and short real input taps instead of
altering runtime gameplay. No browser/human/GPU claim from these tests.

Reproduce: `node --test tekkshot-city-west-slipbank.test.mjs`.
The current city launch/flight system is used through its declared map
seam; no changes to shared simulation, controls, renderer, replay loader,
Switchyard, or other city chunks. Root owns publication.
