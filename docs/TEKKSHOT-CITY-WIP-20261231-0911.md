# Kiln Court — city WIP, 31 Dec 09:11
Base PR #2 head 3cb76cbbb413c6985ac687461e55527e06183b2c, source tree fb17a794964b3c90cf75a132f8e7a2d9849e6132.
 
A distinct southern gate court is integrated into the existing Sump Junction road, not appended as a detached map. The 460×300 court uses the formerly vacant shutter apron: a sealed oxide furnace with cast plinth, capped exhaust stack, paired elevated ducts, visible collar rings, intake fins, and sparse warm indicators. Actual physical architecture occupies the middle while broad tangent lanes, a rear turn and short front apron remain traversable. Routes join the same ring road; no trigger, hidden force, unlocked shortcut, auto route, or gameplay subsystem edits.

- Continuous ordinary forward plus camera yaw (no braking/idle pauses through the circuit) reaches the east recovery at floor height 16. At 66 and 100 Hz, speed never drops below 250 through the turning sector and reaches 286.73 / 286.55 units/s respectively. This is a deterministic controller witness; not a human performance claim.
- Independent round and short apron routes follow actual grade passages at both tick rates. Attempting to go through the furnace fails; removing just Kiln Court in the test scene permits the same exact path. Backward/forward access is physically open; unchanged ring and previous city routes also pass.
- Portable local descriptor validates envelope; translating it moves every solid and decoration by the same offset. City census: 2,596 descriptors, 201 collision records (+11), 46 ramp triangles (unchanged), 2,418 render-only descriptors. All 76 focused city/challenge/replay checks passed. No full-suite or hardware-performance claim.
- Browser verification source is included; syntax checked. Actual DevRig/browser witness remains pending at this checkpoint, no screenshot claimed.

Next: verify the canonical renderer on ordinary browser controls; vary architecture beyond rigid boxes, and test whether the city-scale movement feedback makes the fast rounded line intuitively readable. No changes to shared movement, challenge, renderer, or live deployment.
