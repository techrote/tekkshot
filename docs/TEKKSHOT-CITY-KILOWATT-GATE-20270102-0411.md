# Kilowatt Gate — Sump Junction v36

A real grade-level connector in the previously sealed Generator House
south facade, linking existing Kilowatt low gallery north of it directly
to the aligned Copper Interlock aisle and free street south of it.
The actual old x405–760, y0–224, z−165–−135 wall becomes three solid
complement pieces, creating precisely an 82-wide, 84-high opening at
x474–556. The existing roof, upper geometry, all non-host physical
descriptors, launch pads and simulation controls are unchanged.
The old v35 descriptor is archived byte-for-byte-equivalently. Only
current v36 opens the wall. Fourteen visual boxes intersecting the
aperture (old plinths/lintels/shutter details) are clipped to its exterior,
not invisibly retained in the passage. Existing reusable enamel kit mounts
LOCK toward the Copper Interlock and KILO toward Kilowatt on opposite
actual lintel faces; contrast jambs, light and floor thresholds improve
readability. Two optional scene-scoped survey pins mark the mouths.

## Production local movement, Node v24.24.0, Cloud CPU

Six new tests passed. With identical ordinary forward=1 / yaw input from
local grade actor center (515,16.01,180) toward north or (515,16.01,-202)
toward south, the new route crosses 382 units in 104 ticks at 66 Hz or
157 at 100 Hz (1.576/1.570 seconds), peak 250 u/s, grounded center y16.001,
zero non-ground contacts. Old v35 same inputs cannot cross even after
4 seconds: old genuine wall contacts 183/256 at 66 Hz,277/388 at 100;
stops at z−119 or −181 respectively. Matching x445 and650 outside the new
opening still stop at the identical old coordinates and contact counts,
116/175, on the real new jambs. The route is not an uncollidable wall.
Ordinary stop-and-turn from Interlock through the opening into the
existing gallery allows both x365 west and x805 east branches at grade
in both tick rates. Actual simulation checks zero falls, invalid state,
teleports or contact budget exhaustion. No test path pose writes, launch,
jet, jump or hidden forces. Local path proof, not a human/browser run.

478 physical records (+2), 208 triangles (unchanged); removed native box
volume 206640 cubic game units, precisely 82×84×30. All 18 older scene
hashes unchanged, including v35 37a9d8159b60eb41. Current v36
f899523aaddf07d6. Short ordinary v35 tape independently resolves to
its archived descriptor, not current v36, and checks final fingerprint
at both rates. Nine existing focused structural/archive/survey assertions
passed; older route and visual browser tests not replayed. Browser scripts
syntax checked only (no installed usable Chromium on Cloud).
