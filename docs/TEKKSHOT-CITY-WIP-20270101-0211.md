# Tekkshot city WIP · 2027-01-01 02:11 UTC

Base: `2ec17fafbeb1e513da64ee83c140939217b1385d` (exact codeload archive, DevRig, Node v24.21.0). City-only contribution; no runtime/input change, publication or owner evaluator change.

## Recuperator Switch

The former empty east-side apron between Counterflow Span and Ash Transfer now has a 240 × 500 unit authored switch: staggered opposite heat-exchanger spill faces, exposed high-edge copper fins and work lamps, alternating teal plates, amber toe lines, and painted octagonal E approach pads. Ordinary grade passage remains in the center and the east ring remains untouched. Both optional launches follow the existing fictional in-game E-pad mechanism and enter an actual steep face, not a teleport, invisible assist, or forced track. Each face has four adjoining real plates, 80 wide and 200 long overall, rise 104–110. The two solid ridge frames are outside the grade lane. Total city adds 85 descriptors, 16 native surf triangles and two solid ridge boxes; collision world 338 records and 112 ramp triangles. Four launch pads now total. Editable static builder validates its bounded schema, roundtrips, and translates with the origin.

First west-side approach failed at both 66/100 Hz because the final ridge ended 15 units from the lateral pad approach and the actual player clearance blocked entry. Shifted that face 5 units north, retaining the same length, rise, all stock layouts and pad location. Corrected approach and natural exit pass. First new replay assertion also called the archive resolver result as a playback; corrected to extract its documented playback and resolved-scene fields. No shared movement logic was adjusted.

## Measured native evidence

Focused city/archived-layout suites: **192/192 green** (seven new). Both ordinary central grade and parallel ring routes retain exact v21 position/velocity at both tick rates; no added contacts, no automatic launch. Deliberate E launch, each touches all four correct actual surf faces, no wrong-bank response, no repeated held-E launch, land at normal standing height and return to ring. No falls, teleports, invalid states or collision budget hits. These were ordinary input sequences through the production simulation, not direct state edits or human gameplay.

| Hz | Pad | SURF ticks | peak y | final 3s position | full replay ticks |
|---:|---|---:|---:|---|---:|
| 66 | eastward | 42 | 60.378 | (1150.126,16.001,-69.990) | 1582 |
| 66 | westward | 43 | 61.392 | (1097.238,16.001,-130.019) | 1400 |
| 100 | eastward | 65 | 60.869 | (1150.065,16.001,-69.949) | 2803 |
| 100 | westward | 61 | 60.909 | (1097.549,16.001,-129.934) | 2345 |

The parent v21 is retained verbatim as exported `counterflowCity`, exact scene hash `f96c768da41d1c71` and recorded profile keys `tekkshot1-ffecceea3da05d4e` (66) / `tekkshot1-69b7d1d1e1ffc535` (100). New v22 scene hash `cc18edc8df96115c`. Native archive resolver selected both retained v21 and current v22 by exact hash, replays returned final hashes, cross-layout direct playback refused. Old v19 and v20 retained. New browser live registry must include v21: movement lane owns `tekkshot.mjs` and archived replay tests; root informed, no shared files changed here.

Local 282-file build passed (unversioned source snapshot, not the portable exact-commit release). Bundle digests and local imports passed and Node offline server passed; Python server check failed first with a Node undici socket teardown assertion, then with `spawn python3 EACCES` in Windows invocation. No claim of full dual-server bundle pass or real browser/GPU/human visual qualification. Next dependent work is the small coordinated archived registry integration and actual browser visual/interaction witness.

Disk read before checkout: 24,546,922,496 bytes free; after archive/extraction/build 24,487,264,256 bytes (observed host delta includes concurrent lanes). Owned archive 16,678,444 bytes. Retain source manifest in Library before cleanup; no unrelated files touched.
