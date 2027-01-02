# TEKKSHOT 0719 — modern flight styles participate in the existing combo

Exact live source parent 6f3883d97bdeb2e88a4e87ff95da631ced4a4047,
Quench Lock city layout unchanged. The existing movement style combo
formerly started only on a jump and recognized the legacy rocket but not
modern accepted launch pads or independent jets. This made the flight
overhaul less meaningful in the existing style exhibition. No new
challenge widget, no physics or input-ownership changes.

Modern flight scoring starts on an accepted airborne pad event (100
points) or existing accepted jump. Each jet contributes a distinct style
(100 forward / 120 vertical) only after at least 0.20 s actual fuel
spend in consecutive valid airborne samples. Ground use, a pad activation
tick, refills, impossible one-tick delta, stale/duplicate ticks and held
input or a displayed action without spend do not count. Simultaneous
jets count independently even when another action owns the one HUD label.
A repeat does not add another style. Existing clean landing, travel,
diversity and duration requirements remain authoritative; recovery loses
unbanked points. Modern style exhibition verifies the new observer rules
and uses its own local v2 score table: earlier scores are not compared,
overwritten or migrated. Legacy style records and archived replay identities
are unchanged. Existing optional flight circuit remains distinct.

Native exact-base negative baseline: 0/4, actual accepted pad at both
66/100 Hz failed to start a combo; actual-spend rules and record isolation
were absent. Candidate exact changed sources: 87/87 targeted native
tests pass (new modern combo cases, retained combo/exhibition, flight
circuit, glide brake, original movement, remap and archived replay
snapshots). At 66 Hz genuine pad and simultaneous jets banked 394 points
over 740.3558 u, exported 418 ticks, independently replayed exact final
e6ca3a4e6d91fc62. At 100 Hz 393 points over 736.8530 u, 626 ticks, exact
b8ce950e47ff423a. Both native receipts had Launch pad / Forward jet /
Vertical jet, no points banked during flight, then first existing
exhibition card earned on actual landing. Synthetic negatives include
grounded spend, HUD label without spend, refill, over-large delta,
masked genuine spend, repeats, duplicate ticks, recovery and legacy
observer. Earlier record table retained. 290-file checksum bundle,
module closure and both offline Node/Python servers PASS.

Independent DevRig isolated exact checkout, Chrome 159.0.8154.113 /
Playwright 1.56.1 headless software WebGL, ordinary keyboard input only.
At both rates, actual WASD approach to pg-launch-near-east, E activation,
Shift+Space during flight produced all three styles. No card while
airborne, then 393 points on landing and card 1/3; native export and
independent replay observers reproduced receipt and exact final. Browser
66 Hz 353 ticks / 901e6f2fb22c0a93, 100 Hz 594 ticks /
4f719fa3d52c6a8f. Browser replay watched to completion without scoring.
Zero page errors/external requests. Screenshot reviewed: actual layout,
active combo shows 320 style points, both accepted jets and pad, with
2.7s remaining for each jet and exhibition still 0/3. Screenshot SHA256
70d9e5651232fa20d8f1306f190568b666b72f2feb31a5581a39b8f9b70e127f.

No Main/foreground control, hardware GPU performance, human-play or
deployment claim. No change to simulation, input controls, city geometry,
physics or historical replay descriptors. Source only.