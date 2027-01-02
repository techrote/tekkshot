# Optional local streets survey scale
Exact base 0e0292e5fe912767c0d26b2397d8d388178b4d3c; current Sump Junction
v36 f899523aaddf07d6, all 18 previous city archive hashes preserved.

The full 2840×2600-unit district plan becomes difficult to read in a
280-pixel HUD map: the real new 82-unit Kilowatt Gate is only about 8.08
CSS pixels wide at that map width. An optional local streets scale shows
a 710×650-unit crop of exactly the same authored footprint (about 32.34
pixels across that same gate). It follows the player inside district bounds,
stays north-up and keeps the full map's aspect ratio. A grade/upper filter
still works independently; the same actual solid footprints and ramp
triangles are reused. The player and pin glyphs scale down in world units
to avoid covering narrow local features. The selected destination is never
changed: if its position lies outside the local crop, the existing panel
explicitly says it is outside local view and the existing compass remains
available. Switch back to Whole district at any time.

Actual Cloud Node8/8 focused checks: three new scale tests, five direct
layer/pin regressions, including exact ordinary 66Hz simulation movement
against an untouched twin (30 ticks, identical final position/velocity),
bounded crop, gate width, no SVG node remount, identical selected pin,
same guide, both display modes, invalid scale and out-of-district clamps,
all19 scene descriptor hashes. Existing six local pin standing-capsule
controls are the direct regression only, not a route replay. No movement,
world objects, collision/physics, score, objective rules, archive/replay
or input edits. Browser harness adds focused actual-scale control checks
and exact same compass and restored whole view; syntax-checked only,
Cloud Chromium executable absent and no download retry. No screenshot or
human play claim.
