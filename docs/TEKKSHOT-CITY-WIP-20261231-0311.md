# Tekkshot city lane — 2026-12-31 03:11 UTC

## Foundry Exchange (D/G)

Exact parent 43b1ebb900896c5b9f1943500a36c1b2c62c0241 on draft #2, which
already integrated the canonical city selector. Existing Sump Junction retains
the same outer extent, start, loop, loading deck, bank and service street.
The south-east market spine was an entirely solid building; it is now
a walk-through covered exchange with four physical doors and a cruciform
east-west/north-south hall, plus a low inspection mezzanine. Moving the
existing eastern freight box from Z=440 to Z=549 keeps the door usable
without deleting the obstruction's identity. There are no trigger shortcuts.

- Real wall panels and lintels define the openings, under an actual roof.
  Counters, stock cabinet, columns, roof beams and rails are physical;
  glazing, drawer faces, wear strips and lamp lenses are explicit decoration.
- Distinct oxidized copper/teal repair and inspection benches, ochre portal
  headers, recessed roof lighting fixtures, and floor threshold markings.
  Existing renderer and palette contract unchanged; these are visible
  fixtures, not proof of light emission or a finished lighting/material system.
- Two ordinary cross-street approaches and a shallow side ramp to a
  40-unit inspection platform; player eye rests at Y=56. The ramp overlaps
  its flat lip and crosses grade from below, retaining donor physical
  contact semantics. The guarded platform is not a floating surf ribbon.
- New `tekkshot-city-market.mjs` publishes MARKET_CHUNK v1 and
  buildMarketChunk. The source document is local coordinates, finite origin,
  fixed 490×476 envelope, 150 roof height and editable portal heights/spans.
  Building it is deterministic, returns real geometry and local doorway
  landmarks. Invalid spans smaller than 48 reject. Positions, boxes and
  triangles translate together. This is an editable source chunk, **not**
  an arbitrary dimension editor, Workshop UI, actual streaming or runtime
  object lifecycle. Interior props are fixed to the authored v1 envelope;
  moving a door may require reauthoring adjacent fixtures and route tests.
- Scene identity explicitly advances to
  `tekkshot-city-sump-junction-exchange-v2`. Existing shared runtime already
  imports the canonical city descriptor; the new module is another root
  `.mjs` collected by the existing package script. No changes to shared
  movement/physics/renderer/build, no third-party assets.

## Physical evidence

Cloud native Node 24.24.0, actual createSimulation, deterministic ordinary
forward/yaw commands at both 66 and 100 Hz from the unchanged map spawn.
`node --test --test-concurrency=2 tekkshot-city.test.mjs tekkshot-movement.test.mjs simulation-boundaries.test.mjs`
63/63 focused checks, including 20/20 city checks. Total 1,908 descriptors;
1,802 strictly visual-only; 115 collision records including 18 triangles
(previous 1,854 / 1,780 / 81 / 14). Zero trigger volumes, no falls, invalid
state, contact budget hits or teleports in route witnesses.

| New route | 66 Hz final eye / max eye Y | 100 Hz final eye / max eye Y |
| --- | --- | --- |
| West–east crossing | (948.32,16,430) / 16.00 | (951.08,16,430) / 16.00 |
| South–north crossing | (515,16,-51.13) / 16.00 | (515,16,-50.56) / 16.00 |
| Ramp/mezzanine return | (835.65,16,430) / 67.04 | (836.19,16,430) / 66.63 |

Each reaches ordinary speed 250 u/s; the settled inspection platform is
eye Y=56 at both tick rates. The adjacent closed west wall rejects an
attempt at eye X=254, and transplanting the west aperture away from the old
through-line also rejects that line. Before moving eastern freight, the
new intended east exit stopped at eye X=768. The actual obstructing box,
not the input/test, was corrected. Existing cargo/bank/road and freight
negative tests pass unchanged. Chunk JSON round-trip preserves exact
descriptors and deterministic translation; no impossible-width door.

## Actual browser evidence

Cloud isolated Playwright 1.56.1 Chromium Headless Shell 141.0.7390.37
with forced WebGL and SwiftShader requested. The system Chromium wrapper
pointed to a missing binary; the standard Playwright installation was
used in this isolated workspace, no system changes. The canonical
`tekkshot.html?map=city&renderer=webgl` entry showed speed 250 and paused
at tick 244 with no page errors. The optional
`TEKKSHOT_CITY_INTERIOR=1` keyboard-only extension passed in the same
browser. It strafes along the southern road, walks north, then strafes
east through the west door; zero falls and no errors. Actual screenshot
viewed: tick 721 on ground, clear central north exit, contrasting counter,
column and beam silhouettes, recognizable connection to the outer city.
The viewport remains blockout-grade with donor grid surface and dark
ceiling; no new light shader or material system claim. The browser
keyboard witness does not claim exact coordinates; precise positions
are from the separate simulation witness above. Private screenshots
`city0311-preview*.png` in this isolated checkout are not Git assets.

## Next milestone

Add a distinct small roof-to-roof transfer or rail/service undercroft
extension, with a grounded alternative and readable materials. Flesh out
the authoring schema for multiple chunks/physical seams and integrate
real Workshop authoring and backend qualification with the shared owner.
No publication, deployment, owner human play, WebGPU, hardware GPU, new
combat or complete city claim at this checkpoint.
