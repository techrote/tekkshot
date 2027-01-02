# Sump Junction v4 — Foundry rail court (31 Dec, 05:11 lane)

A distinct west-side, grade-level maintenance siding uses space beside the retaining wall without filling the ordinary ring road. Two local editable 190×160 source chunks meet at the midpoint. The seam is a 76-unit continuous marked crosswalk; the dark raised guides physically close lateral access elsewhere. Parked oxide wagon and green cabinet give the two halves separate identities. The guides intentionally act as tall industrial curb/track guards, not realistic full-scale track. The walkway is not a second raised Relay or a second indoor Market.

Local coordinate envelope and seam adjacency are validated; JSON round-trip and translated geometry preserve placement and identities. Changing crossing geometry or shifting the seam is rejected by v1 validation. All rail dressing is explicitly render-only; raised guides and equipment are authentic collision geometry.

## Qualification at source c8a465f + scoped changes
- Shared simulation compilation: 2,077 descriptors, 141 physical records, 26 ramp triangles, 1,949 visual-only.
- 34/34 city tests; existing loop, service, cargo, bank, Market and Relay all retained.
- Ordinary simulation input at both 66 and 100 Hz traverses the siding north to south and enters/exits from the east at the seam. Ground stays ~Y16, no falls, invalid state, teleports or contact-budget exhaustion.
- Adjacent direct lateral approach through the raised guide fails at both rates; removing north physical chunk permits that same route, proving geometric obstruction rather than a scripted gate.
- No new runtime or movement controls, no new map triggers, no deployment. WebGL visual judgement not claimed: current cloud profile has no working Chromium executable or Playwright dependency.
