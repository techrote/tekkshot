# Filter Press Arcade — city v25
Exact parent aad035b357b4f89201a46f09c1895a55e4a4d841; 2027-01-01 06:11 city lane.

## Change
A compact pressure-filter maintenance court directly south of Foundry Exchange.
The central ribbed press and foundation form an actual obstruction; a covered
northern aisle and wider, open southern bypass join the same two mouths.
The northern soffit is a real elevated structure at y58, with supporting
posts and warm task lights. Oxidised steel, exposed copper manifold, pressure
gauge and distinct cyan/ochre flush guide tracks communicate two choices.
Both routes connect to the existing southern grade ring. No new ramp, launch,
movement mechanic, trigger, weapon, or physics change. The current city adds
62 objects (5 physical, 57 render-only); 360 collider records, 120 triangles.
Exactly the same existing descriptors and launch pads retain canonical v24,
hash 0703e76d93a56fd1. New v25 hash 8cf97cfc881a7428. All stock new geometry
uses deterministic integer/half-integer positions, no trig-derived decorative
rotations. Prior v19-v23 and historical browser v22 remain in the real replay
registry; old Condensate qualification explicitly selects its archived scene.

## Qualification
Native production fixed-tick route/replay witness from normal city spawn:
225/225 selected city, replay-snapshot and speed-lens tests pass, including
the 35/35 focused new arcade, old crossing and replay suite. Both routes
are traversed using ordinary directional inputs at 66 and 100Hz at y16.001,
peak 150 units/s at deliberately restrained input; exact replay final state
verified, no fall, teleport, invalid state or contact-budget hit. North route
1068/1637 ticks, south 1020/1543 ticks. Direct two-second attempt contacts
the press foundation and stops before x345; exact same input through v24
passes x460. North canopy caps jump height at 41.999, open southern apron
allows 61.557/61.561. Earlier city routes and movement lens remain qualified
by the selected regressions. 287-file portable build passed checksum/local
module closure and both Node and Python offline servers.

Browser test now includes v24 archive playback and the actual v25 route,
including reaching the covered aisle, live restart/export and replay refusal
controls. Actual browser launch here is blocked: cloud /usr/bin/chromium
wrapper exists but its /usr/lib/chromium/chromium executable is absent.
No claim of browser rendering/playtest. No Main/foreground use, commits,
merge, deployment or Pages change.

## Next
Keep v25 snapshot as an archive before further expansion. Consider a distinct
connected motif that adds more speed or tactical route choice, rather than
another duplicate press, ramp, or launch pad.
