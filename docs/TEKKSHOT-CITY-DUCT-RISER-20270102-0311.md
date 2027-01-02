# Duct Riser, Sump Junction v35

Added an ordinary central two-way north access ramp to the old ductwalk, set
east of the existing clear grade centerline. No launcher, force or input changes.
Ramp width 100, from x42 to142, z-782 to-981. Existing north ductwalk top 54,
existing south rail spans height 54–63. The real grip ramp rises from -12 to78,
holds the crest above the rail from z-918 to-949, returns onto the ductwalk
at y54. Short naturally airborne transition at running pace; steer left or
right on the original 100-wide deck, and descend from the same ramp.
Flush contrast stripes and crown bars indicate the route; the survey offers
two scene-scoped manual pins at grade entry and actual upper landing.

## Actual Node v24.24.0 production movement witness (Cloud CPU)
Five focused tests passed. Each positive and corresponding old-v34 negative
used identical local grade spawn [92,16.01,-755], ordinary forward/yaw and
idle, no state writes, jump, jets, teleport or launch pad. Both left and
right branches reached the duct floor y54 (actor center 70.001) at 66 and
100 Hz; old v34 reaches the same XZ below the deck at y16.001. Peak uphill
flight center just above 99; downhill peak 323.44/323.38 u/s, grade returns
in 81/123 movement ticks (about 1.23 seconds), then settles. No invalid
states, falls, teleports or contact-budget exhaustion. Same original
east-west grade ring crossing under the new ramp and x0 north underwalk
produced bit-identical position/stats in old and new at both rates.
No claim that an uncontrolled full-speed straight approach avoids the far
rail, nor that a human or graphical browser session was performed.

Six new physical triangle records (476 total,208 triangles). Old v34
remains exact 3d2c423df357e831 as archive; all 17 prior scene hashes exact.
Current v35 hash 37a9d8159b60eb41. All prior collision descriptors,
launch pads and triggers preserved. Archived test identities and active
browser replay identity expectations updated; browser scripts syntax
checked but not executed (no installed Chromium on this host). No
unrelated historical routes re-run. User movement/physics/input untouched.

Seven targeted existing assertions also passed: current structural counts,
Sorting Arcade exact archived identity, original pin selection and SVG,
survey layer independence and SVG display, and all historical hashes.
The first filtered invocation lacked an unrelated replay input module;
exact pinned dependencies were staged and the archive assertion passed.
