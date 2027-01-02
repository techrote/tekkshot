# Counterflow Span — 2027-01-01 01:11 UTC city lane

Exact parent: `6fd9b2088da878ea3d0463c2c65a9adea6e3a097`. The retained
city checkout was at c0aa24a with the already published West Slipbank
changes. Checked the 13-path remote compare; its four city files had 
exact raw Git blobs matching current head. The simulation, movement,
collision and replay modules were unchanged and retained. Copied only
root .mjs source (2,179,200 bytes) into an isolated test workspace;
no new repository clone, renderer build, dependency install, GPU or
owner desktop interaction.

## Authored geometry

The unused east retaining-wall apron, between the north and east street
connectors and outside the principal ring, becomes a split raised service
span. Two 110-unit-wide 60-unit rises, solid deck stocks and a 120-unit
opening above the stock grade offer a voluntary manual jump. The lower
side maintenance apron remains continuous and separate from the deck;
a missed jump falls onto actual grade, where a sideways marked exit
leads back to the ordinary ring or around to the north mouth. Two real
repair cabinets are tucked against the far edge, not across the exit.
The elevated panels carry worn ribs, oxide plating, amber lip markings
and insulator ends; no disguised force or teleport, no new launch pad.
No direct state injection in route tests.

The prior two city descriptors remain exported as `legacyCity` and
`slipbankCity`; the latter has identical scene hash
`5c1c85c4048dbf30` to the previous active city. Current v21 hash is
`f96c768da41d1c71`. The active city version changes to identify
new geometry; prior descriptors remain available subject to a future
shared runtime selection decision. No changes to movement, playback
selection, input or renderer. The new objects append to the prior
descriptor with original order and both old E launch pads intact.

## Actual fixed tick native evidence

7 focused native tests pass, including exact authoring translation,
unmodified old collision records, distinct deck solids, four ramp
triangles and 2 real cabinets (320 records total, prev 312; 96 triangles,
prev 92), malformed authoring rejection, actual broad grade apron and
matched jump/missed controls. No new volume triggers; 76 object descriptors
appended, 68 explicitly decorative.

| Hz | Input | Native first-air center y | Result |
|---|---|---:|---|
| 66 | Manual jump at south lip | 80.0001 | landed on north deck y76.001,z-709.245 |
| 100 | Manual jump at south lip | 78.661 | landed on north deck y76.001,z-709.965 |
| 66 | Identical approach, no jump | 75.8173 | drops to stock grade, west exit and north re-entry |
| 100 | Identical approach, no jump | 75.921 | drops to stock grade, west exit and north re-entry |

Jump peak around y121.56. Both normal grade routes stay below center y17
and can connect to each side; nearby ring route remains position/velocity
identical to the retained v20 on tested entry. Both rates and arms have
no fall/reset/invalid/collision-budget-hit event. All four route replays
exactly complete on v21 and refuse mismatched prior-city identity.
The previous full city geometry/witness and West Slipbank suites pass
146/146 together. Node v24.21.0 on DevRig; native deterministic simulation
only, no visual rendering/browser/human gameplay claim. The new optional
traverse is authored, physically reachable and verified in simulation;
visual polish and cross-backend player feel still need actual evaluation.
