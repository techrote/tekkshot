# Sump Junction v27 — Reel Bridge
Base: `95a4f23aa41855ae6cb5637137a696c0cdda9d9a` (v26 Quench Lock; draft #2).
Additive pocket immediately west of the western ring, outside the existing junction through-lines. The staggered loading dies (20/34 units high) form two physically distinct crowns, with a 19-unit gap, a north-side drive housing and flush marked grade return. No new ramps, triggers, launch pads or movement mechanics. Decoration is visual-only. An unjumped westward approach stops on the east die; deliberate moderate-speed jumps cross the crowns, then the pilot drops back to grade. The grade return remains easy.

- v26 exact hash `40cef7f9279ab2b5`; new v27 `eec78124f5a2dec0`. All pre-existing objects, collision records, triangles and trigger/pad arrays retained.
- 66 Hz: direct block x=-984 vs old -1244; first crown y=36.001 and second crown y=50.001; exit grade y=16.001; 744-tick deterministic run final `6489b29178995aad`. Grade bypass 655 ticks, max y=16.001.
- 100 Hz: same direct contrast; same die heights and grade exit; 1127-tick deterministic run final `ecfaacfa5162f94e`. Grade bypass 991 ticks.
- Prior Quench Lock focused suite remains green (five tests). Full native city, wayfinding and archived replay regressions: 238/238; offline package verification PASS, 291 checksummed files and both Node/Python local servers. The previously stale v25-only physical count is now tested at all three exact revisions: 360 (v25), 364 (v26), 367 (v27).
- No deployment, no changes to movement or controls. The sole runtime-side edit is registering the retained v26 scene in the replay list; no other runtime semantics change.

The browser import/playback test has been extended to retain v26 and watch the new grade return. The host Chromium wrapper was incomplete, so a pinned headless Chromium shell was separately obtained; browser qualification is pending at this source checkpoint. No physical user foreground test.
