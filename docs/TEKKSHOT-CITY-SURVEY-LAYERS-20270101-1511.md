# Sump Junction survey layer selector

Exact #2 starting head 901fdc2cc84b6add4ec3759fe75ed106cc11a1b3.
No city version bump, new geometry, movement/profile input change or
archive rewrite. The optional north-up survey map now has a three-way
display filter in City-only settings: All volumes + ramps (default),
Grade volumes + ramps (hides upper outlines), Upper volumes + ramps
(hides grade footprints). This helps inspect overlapping industrial
structures. The current mode is labelled on the map.

Underlying authored colliders, ramp projections, floor, all five pins,
selected target and player marker remain unchanged. The filter only
changes SVG group visibility; it never simulates, clears input, resets
an attempt, routes or steers. Ramps remain in all modes because a ramp
can cross height bands. These are schematics, not clearance tests.

Cloud Node v24.24.0, exact v31 city module and imports fetched from
the above source. Focused test `node --test tekkshot-city-survey-layers.test.mjs`
PASS 2/2. Actual city 4,716 objects; plan has 168 grade volume boxes,
85 upper volume boxes, 144 ramp triangles and five landmark pins. Host
SVG interface witness (lightweight DOM substitute, NOT a browser) uses
actual city and checks modes, invalid-mode refusal, unchanged plan
element identity/marker/pin/selected state and read-only player state.
All 14 current/archived city hashes unchanged, including alternate
historical browser v22:

```
e066af3c3cc38568 01c8372802cbee2c 5725000e6b640182
472b3fe5c61f1711 eec78124f5a2dec0 40cef7f9279ab2b5
8cf97cfc881a7428 0703e76d93a56fd1 6307ecc52a45cb11
cc18edc8df96115c bdaff066a55f109a f96c768da41d1c71
5c1c85c4048dbf30 6ffc951d6eb2b989
```

Host log SHA256 fd30896a864777f0ae49658636a7a7cdf1376d94982cf3ed9c31b01c1edfa1a1.
Production JS and expanded targeted Playwright test syntax PASS.
Local Chromium launcher reports its browser executable missing. No real
browser, visual review, movement route or GPU execution this wake.
Existing browser test now includes SVG computed visibility, preserved
marker/target, mode label and Classic-disabled checks; run only when
real isolated software browser available. No replay route matrix repeated.
No public deployment.
