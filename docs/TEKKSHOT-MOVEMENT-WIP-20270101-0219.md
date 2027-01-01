# Tekkshot 0219 — canonical v22 replay compatibility and actual browser entry

Base: 9d67bd52a855b6e604749900ab6a9c01ce5f03c8. City v22 Recuperator was published with exact Node hash cc18edc8df96115c. No scene physics, controls, solver, or live deployment changes.

## Observed failure
- Actual isolated Chrome 159.0.8154.113 at 1160×750 on DevRig, software WebGL, normal keyboard entry readiness finally succeeded. The original browser regression incorrectly observed the preceding verified replay/status while importing the current scene. After replacing stale status observations with exact scene identity, live playback state and terminal tick predicates, the genuine failure was visible: `Tekkshot replay identity mismatch: layout is not retained for this map`. All three previously archived city scenes played.
- Imported Node and actual browser canonical scene objects through the same source entry. v19 `6ffc951d6eb2b989`, v20 `5c1c85c4048dbf30`, v21 `f96c768da41d1c71` were exact in both. Original v22 Node `cc18edc8df96115c`, Chrome `bdaff066a55f109a`: precisely six scalar differences, all decorative stroke yaw doubles from atan2:
  - eastward ring 0: -112.50000000000001 vs -112.5; 2: 157.50000000000003 vs 157.5; 3: 112.50000000000001 vs 112.5
  - westward ring 5: 22.500000000000068 vs 22.500000000000064; 6: -22.499999999999925 vs -22.49999999999993; westward arrow -1: -75.53764840384838 vs -75.53764840384837
- No positions, sizes, launch directions, physical faces, collision records or light values differed.

## Correction
Pin the existing release Node yaw values of all 24 canonical stock decorative strokes only, including stock-equivalent cloned descriptors and translated stock. Parameter-edited geometry still calculates yaw. Retain the exact previous Chromium snapshot as replay-only through explicit six-scalar historical override: same scene ID, different hash, independently matched by the existing strict scene resolver; do not silently reassign or weaken checking. No global rounding, no change to physics identity versions or other city versions. Actual original v22 Node hash remains exact. Explicit synchronous read/start/stop/restart/ordinary live statuses prevent stale success, increment import revision on replay start so outstanding file reads cannot overwrite selection. The prior verified selection survives rejected inputs.

## Qualification
- Native Node24.21.0: 24/24 focused checks (Recuperator + replay snapshots), including existing four native E-bank routes at 66/100 Hz, exact v21 grade route, old/new v22 replay hashes, all six differences decorative, collision record deep equality and launch pad identity, equivalent actual movement for both variants at 66/100 Hz, verified both replays at both ticks. No test failures or skipped checks.
- Actual DevRig Chrome 159.0.8154.113 headless software WebGL: current canonical v22 and previous Chromium v22 hash exact, four archived city replays fully completed, actual canonical v22 watched through all 99 ticks, live keyboard input and replay export revalidated under canonical hash, incompatible and tampered runs refused, archived Switchyard cancel/restart succeeded. v19 final 966c18b9746aea95 (66Hz/99 ticks), v20 final 3f3168fd499545f9 (100Hz/150 ticks), v21 + previous Chrome v22 final daa93b30c6c0403c (66Hz/99 ticks). Current ordinary live export final 5524def89534920c; time-point capture, not a fixed test oracle. Zero page errors, zero requests outside localhost. No human/foreground/GPU/hardware performance claim. Prior optional user evaluator/public deployment unchanged.
- Runtime import, exact native archive selection, and actual browser normal file selection/controls are all source-tested. Full unrelated donor tests/build/other renderer not rerun.

Next: continue meaningful player-facing movement work; no need to replay this exact matrix unless affected. Preserve both v22 entries and archived v19–21 as city expands.
