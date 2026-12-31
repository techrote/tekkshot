# 11:11 — Exchange Crossdeck: connected city flow
Base `056d13a9d53857cb242300ccc9647a44242e4a33`. City lane only.

## Design
Freightlink previously met Cargo Deck on the west but movement east had to leave the deck north/south. Replace the middle of the east railing with an actual opening and a matching 120-unit-wide slope, culminating below grade for the donor's swept movement surface. The old north/south deck exits stay. A contrasting teal threshold-to-street detail trail connects the slope to existing Foundry Exchange entrances; the ordinary central street remains physically open. No fake routing, hidden movement boost, copied room, scripted player controller, or movement/replay changes. A local translated descriptor generates the lip and slope, not separate invisible collision. Existing city metadata updated to v10.

## Qualification
- Original city suite: 82/82 after initial change; final combined native command \`node --test tekkshot-city.test.mjs tekkshot-movement.test.mjs tekkshot-exhibition.test.mjs\` passed 120/120, including old rail restore and continuous movement controls.
- 66/100 Hz: both directions traverse from Freightlink through Cargo and Exchange. Original rail restored plus Crossdeck removed blocks the identical direct line. Continuous forward movement from the western through-bay to the east Exchange exit with no braking or forced impulses: min 231.65/231.65, peaks 297.72/296.78 units/s, max player Y 78.63/78.89, zero fall, invalid, teleport or contact-budget hits. Existing test suite includes city ring, bank, north/south cargo and precincts. 2740 authored objects, 218 physical records, 54 ramp triangles, 2549 render-only.
- Actual DevRig Chrome, forced WebGL, SwiftShader requested and offline browser; ordinary input and DOM readback from canonical start. Private runtime archive SHA-256 738b571514d9bf703821bf34697ec695b21b86ec54b0a61a7a47dbfb6e9c063d; exact game source tested; only browser test revised after first failed assumption that the player would settle on the slope. The corrected test kept moving downhill, then rested at grade. Readback:
  `{"approach":[-950,16,390.6],"west":[-855.9,16,390.6],"deck":[-344.4,76,390.6],"lip":[-191,76,390.6],"mid":[-129.6,47,390.6],"street":[-11.3,16,390.6],"exchange":[501,16,390.6],"east":[831.5,16,390.6],"stats":"Tick 793 | VY -6.1 | Falls 0","errors":[]}`.
- Cloud Chromium wrapper did not have its executable, so no Linux browser result. This is a browser witness under test control, not an independent human playthrough or visual fidelity/performance result. No public deployment, push or merge.

## Next
Avoid another isolated corridor. Consider connecting existing precinct landmarks along a readable looping route higher than grade, where it adds a meaningful choice distinct from this direct through-axis; do not increase collision detail for decoration alone.
