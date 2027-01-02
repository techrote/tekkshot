# Tekkshot movement 0822 — real momentum direction and individual thrust feel

Exact parent 95a4f23aa41855ae6cb5637137a696c0cdda9d9a. New compact
camera-relative momentum readout directly reflects actual horizontal velocity:
up is ahead, left/right are signed drift, down is reverse; the direction is
suppressed below 5 u/s. It displays forward projection earned above ordinary
250 u/s sprint (not an assertion that W is held or that friction is absent).
Independent modern jet feedback distinguishes ready, ramp %, full thrust and
empty from the actual fixed-tick ramp and reserve; old fuel readout and pad
prompts remain. The compact and detailed HUD share the same guide. No
camera rotation, aim alteration, added input, physics, score, city, archive,
binding or deployed-product change; replay uses the same observer.

Native targeted regression: 92/92 passed, including physical strafe -> aimed
bullet at 66 and 100 Hz with the guide present/absent, and preserved exact
replay hashes in both modern (09d4e69b97ca3bc7, baec7b907675dfb4) and
legacy (b53507afd7ecf69b, c2c900adf69ce859). Both independent jet states,
directional controls, reverse, overspeed and motionless/vertical-only
controls checked. Exact-head bundle qualification PASS: 291 checksummed files, local module closure and both offline Node/Python portable servers.

DevRig exact isolated checkout of 95a4f23a; candidate preimages and
SHA256 verified before native source changes. Headless installed Chrome
with software WebGL, ordinary keyboard inputs only, no game state injection.
Both 66 and 100 Hz passed stationary arrow suppression, actual D-driven
rightward arrow, accepted crouch followed by aimed bullet and forward
overspeed, independent live jet ramp and full thrust. 66 Hz observed
Shift ramp 52%, Space full, 38 ticks exact replay final a48d2ae25c19a8ce;
100 Hz observed Shift ramp 35%, Space full, 93 ticks exact replay
final b0bca07552860bd1. Zero page errors or external requests.
The first witness pressed and released crouch too quickly for a physics
tick; corrected the witness to await accepted crouch before jumping.
Screenshot reviewed at 1469.9 u/s, gold direction arrow, +1220 forward
overspeed, both jet states visible without obscuring the main play area.
SHA256 6c6eff6043dd3513a545e56deb0dd38c35c26f5cf10451c270978eea65c4d544.
No foreground/Main, physical GPU performance, deployment or human-play claim.