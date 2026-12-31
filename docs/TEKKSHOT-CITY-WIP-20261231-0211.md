# Tekkshot city lane — 2026-12-31 02:11 UTC
## Sump Junction, first authored district (D)

Baseline dd27b9710ad01e2e7939acc0eac0d8d1dad57cb4 in draft #2; no shared
runtime, physics or build change. Source is tekkshot-city.mjs, exporting
city, CITY_ID and cityWaypoints. The latter are offline author/review landmarks,
not game movement automation. The distinct map is a 2,840 x 2,600-unit industrial
block; the 16-unit eye/box clearance and 250 u/s ordinary movement are donor
units, not real-world dimensions. There are 1,854 descriptors, 1,780 explicitly
decorative, 81 actual collision records including 14 ramp triangles. All
structural descriptors compile through the same renderer/collision API. No
booster, checkpoint, transport, simulated player clone, or scripted shortcut.
Geometry data is hand-authored with reusable box, facade, paint, pipe and
ramp construction functions rather than a procedural city.

- Street ring with broad easy movement and ample recovery/braking area.
- Actual north/south service bypass and east/west cross street.
- Southwest freight sheds, recessed NW pump alcove, NE generator bank and
  SE market service spine, with visible clearance under an overhead gantry.
- Real raised freight walk (60-unit deck), lead-in/lead-out ramps and
  side rails; central low sloped bank is optional beside a flat path.
- Metallic blue-grey/commercial concrete, rust and hazard ochre, layered
  window and utility trim, shutter ribs, market canopy, vents, freight
  obstacles, street paint and muted fixtures. Render-only treatment stays
  flush or overhead; physical obstacles and overhangs are explicitly solid.
- Closed visible north/south shutters reserve future extension mouths;
  exterior exploration only. Not a walkable interior generator, economy,
  complete city, combat, or independently lit nighttime scene yet.

## Focused evidence

On DevRig, node --test tekkshot-city.test.mjs: 11/11, both 66 and 100 Hz
real createSimulation + default Tekkshot profile, every route from the same
ordinary spawn using ordinary forward/yaw commands only. No setState, scripted
displacement, teleport, or trigger; no falls, invalid flags or budget hits.
Negative control walks toward the actual freight obstacle and cannot penetrate.

| Route | 66 Hz peak horizontal / maximum eye Y | 100 Hz |
| --- | --- | --- |
| Ring road | 250 / 16 | 250 / 16 |
| Central bypass | 250 / 16 | 250 / 16 |
| Freight deck | 297.93 / 83.90 | 296.99 / 84.62 |
| Low bank | 321.16 / 38.61 | 325.77 / 38.68 |

Freight's settled deck witness is eye Y=76 at the 60-unit physical deck
in both rates. Initial ramps starting at +0.5 were passed underneath by
the existing one-sided triangle sweep; the corrected approach crosses
from below street datum, and overlapping flat ramp lips reach the deck
before the 16-unit expanded solid box edge. The contact proof is retained;
do not reintroduce a floating ramp beside a box collider as visual-only art.
Road and service approaches remain flat and accessible.

Actual Chrome headless forced WebGL, SwiftShader requested: optional
TEKKSHOT_CITY_PREINTEGRATION=1 node tekkshot-city-browser.test.mjs binds
only the district descriptor instead of yard using a local response fixture,
leaving all existing runtime/control code intact. Real keyboard entry
reached speed 250; Escape froze tick 101; no page errors. Viewed screenshot
at player scale and while turning: industrial massing and shutter/utility
patterns readable, but still clearly blockout quality, donor grid shading
and placeholder HUD, not a final lighting/texturing direction. No WebGPU,
hardware GPU, physical human play, packaged manifest or canonical integrated
entry qualification claim yet. Screenshot receipts are private scratch
city-preview.png and city-preview-turn.png, not repository binary assets.

## Integration handoff

Shared runtime owner imports city into tekkshot.mjs and selects it with
?map=city (or future UI picker) while preserving default yard, classic
entry and current control fixes. Use one scene descriptor in BOTH
createSimulation and world.load, with its metadata. Expose
document.body.dataset.map='city' for canonical browser witness, and change
city's visible title/menu copy instead of calling it Switchyard. The existing
build script already collects root .mjs, and this lane never edits it.
Run ordinary node --test tekkshot-city.test.mjs and the city browser test
without preintegration after shared selector land; set TEKKSHOT_BROWSER
to local Chrome executable if needed. This is a root/lead integration, not
a competing city branch. No deployment or new PR.

## Next wake

Make the next district milestone visually and mechanically distinct:
opening a real service/market interior, a short roof/bridge route with
novice path below and coherent collision at sloped entrances; add explicit
block/chunk metadata and authoring affordances. Keep actual street identity
and both current physical route witnesses. Improve lighting via shared
presentation contract, not renderer fork. Broader playtest through ordinary
mouse/keyboard, backend-specific WebGPU evidence and integrated packaging
await the movement owner. D remains incomplete pending canonical integration
and firsthand feel; G and H are not yet admitted.
