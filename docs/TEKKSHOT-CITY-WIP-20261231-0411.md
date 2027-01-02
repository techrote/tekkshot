# Tekkshot city lane — 2026-12-31 04:11 UTC

## Compressor Relay (D/G)

Exact parent `ae2f84e83fbf8c0d2e542506d7a7b2ee6b4eab8d`, cumulative
#2. Preserve the prior Exchange, existing outer extent, stock road,
bank and Cargo Deck. Add a distinct low outdoor service-deck transfer
along the outside of the generator house (east district x=800..910,
north approach z=-820, south approach z=-300). This is a detailed
lightweight descriptor, not a material/lighting renderer overhaul.

- Two authored 110×130 local chunks share the actual Y=70 roof deck,
  exact x/z seam, and independent north/south ramps with flat lips.
  Both connect to the original street; the rendered geometry and
  collision share the same descriptor. Rails and support piers are
  real collision, not an invisible assistance route.
- Both halves contain distinct compressor/filter housings, piers,
  wear strips and contrasting hazard/steel/brass details. Two elevated
  platforms leave a real transverse service aisle at ground level
  beneath the seam. The original broad road remains an independent
  alternative and the roof route has normal fall/recovery affordances.
  No decorative object participates in collision.
- `tekkshot-city-relay.mjs` adds validated, editable local source
  chunk identities, origins, spans, deck elevation and deterministic
  construction. v1 uses fixed 110×130 envelopes and Y=70 deck height;
  JSON export/import and shared translation preserve actual positions,
  triangles and landmarks. The combined builder rejects nonflush
  origins or reversed sides before instantiating the joined geometry.
  There is no arbitrary dimension authoring, Workshop UI, streaming
  or independent chunk lifecycle in this checkpoint.
- Canonical city scene ID advances to
  `tekkshot-city-sump-junction-relay-v3`; the existing city selector
  imports the descriptor. Existing package script collects root .mjs
  modules. No shared runtime, movement, renderer, build or prior
  market module was modified.

## Physical validation

Cloud Node 24.24.0. Command:
`node --test --test-concurrency=2 tekkshot-city.test.mjs tekkshot-movement.test.mjs simulation-boundaries.test.mjs`.
70/70 focused host tests, including 27/27 city tests. Total 1,982
descriptors: 1,860 visual-only, 135 physical records including 26
triangles (formerly 1,908 / 1,802 / 115 / 18). No triggers.
All original city checks still passed after increasing the expected
triangle count by the eight genuinely new ramp triangles.

Explicit real simulation at both tickrates, starting from the
unchanged spawn, using actual movement/yaw input and a 0.45 analog
forward command on the approach/deck to settle independently on both
halves:

| Changed witness | 66 Hz | 100 Hz |
| --- | --- | --- |
| First settled north deck eye Y/Z | 86 / -651.76 | 86 / -650.75 |
| Settled south deck eye Y/Z | 86 / -520.49 | 86 / -521.41 |
| Final south street eye Y | 16 | 16 |
| Real lower aisle eye Y at x≈788 | 16 | 16 |
| Same crossing with south chunk removed, final eye Y | 16 | 16 |

All shown witnesses have zero falls, invalid state, contact budget
hits or teleports. Both decks reach physical eye Y=86 and no
ground-level aisle sample exceeds eye Y=16. Removing the south
deck loses physical support and falls to the original road, whereas
the intact crossing remains on the raised deck. The lower aisle
can exit in either direction, with peak speed 250 u/s on the road.
The unchanged existing scene remains playable in focused retained
routes and its closed-wall counterexamples. First digital-forward
witness overshot the north stop by roughly 70 units when cresting
the ramp; it did genuinely cross both roof pieces. The new matched
analog witness intentionally settles on each independently; it is
a quantitative host test, not a required player input sequence or
autopilot feature. Full browser keyboard proof is separate.

## Browser validation

Cloud official Playwright 1.56.1 Chromium Headless Shell 141.0.7390.37,
forced WebGL with SwiftShader requested, canonical
`tekkshot.html?map=city&renderer=webgl` entry. A new browser witness
uses ordinary pressed/released keys and visible XYZ HUD readback only;
no injected game state or game-side autorouting. First pass reached
eye (847,86,-564.8) and then returned to (847,16,-298.2), zero falls
or page errors. The inspected screenshot exposed that the 19-unit
opaque rails blocked much of the view at the 16-unit eye height.
Revised actual rail height to 10, made the body charcoal with ochre
caps, and added sparse visual stanchion marks (not extra colliders).
70/70 focused checks passed after this source change. The final
browser pass reached (853,86,-564.8) on the seam and then
(853,16,-298.2), tick 1437, zero falls and page errors; one world
canvas. The raised corridor and grating remain readable at eye
height in the reviewed final screenshot, with surrounding buildings
visible above the rails. This is blockout-grade WebGL presentation
and automated keyboard input, not hardware GPU, WebGPU or owner play.
The pinned test browser was installed by the standard Playwright
command in the isolated workspace. Browser test:
`TEKKSHOT_BROWSER=<pinned-shell> node tekkshot-city-relay-browser.test.mjs`.

Next: connect a distinct service courtyard/rail approach using
meaningful physical room topology and localized kit geometry; further
coordinate reusable Workshop authoring and actual chunk streaming
with the shared integration owner. Keep the natural road options and
all established collision behavior. No public deployment, merge, or
new combat or complete city claim.
