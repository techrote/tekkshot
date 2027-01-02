# Sump Junction v28 — Accumulator Court

Base: `21f510d9c40dce47d0e04f2df770f63fab659b8e` (draft #2; movement lane untouched except additive scene registration).
A separate west-side pressure accumulator pocket immediately south of Reel Bridge. Two pressure-jacketed vessels have genuine 72 and 136 unit top surfaces, separated by 30 units; a regulator sits north of the crowns, and a flush marked grade return joins them at the south. The held airborne jump drives the existing vertical jet; no pads, new movement rules, or special collision logic. A conventional tap-jump from the same approach fails. Bronze ribs, jacket bands, edge warning stripes and pale gauge faces use visual-only decoration.

- v28 scene hash `472b3fe5c61f1711`, v27 `eec78124f5a2dec0`; all 10 old canonical/archived hashes retained. Three new actual solids (370 total), no additional ramps, launch pads or triggers.
- 66 Hz: east and west crown contacts y=88.001 and 152.001 respectively; native route ends on grade y=16.001; 786 ticks, final `e05be537c73f3ccb`. Grade return 571 ticks, max y=16.001.
- 100 Hz: same contact heights and final grade, 1547 ticks, final `f2d0c847f16c5333`. Grade return 862 ticks.
- Both rates reject the unassisted tap-jump route: peak y=61.56, stopped physically on east vessel at x=-1014 and returned to grade. Full input-only replay is independently resolved and played back against the exact scene ID/hash.
- Native full suite 670/670, focused city/wayfinding/replay regressions 243/243, strengthened unassisted negative control 3/3. Offline bundle 295 checksummed files and both portable local servers passed. Browser regression exercises archived identities, grade and jet crown routes; browser qualification remains pending at initial checkpoint.
