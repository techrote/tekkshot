# Held rocket pulse — browser and independent replay qualification

2026-12-31, movement wake. Exact runtime baseline
`a87760765fcf221638fbc3a433dd6313ace77ec4`, tree
`79210f29a23e0a802a835e4a8c38b31975f8c2fd`. CloudPC Chromium
141.0.7390.0, Playwright 1.56.1, Node 24.24.0; actual canonical
Switchyard public-entry page, forced WebGL with SwiftShader software request.
No player state injection, global keyboard capture, hardware GPU or human
play claim. This increment changes the movement-only browser witness and this
record, not gameplay, renderer, city files, profile descriptor or replay code.

The unmodified head's previously pending ordinary keyboard witness passed:
the opt-in custom setting persisted, held E climbed above Y=168, released and
landed at tick 222, XYZ (0,16,-405.7), no page errors.

The extended witness exports the actual accepted browser input recording by
the ordinary paused menu. The independent Node verifier requires every
strict checkpoint and terminal fingerprint. Independent playback counts
actual simulation thrust events, checks finite/no fall/no teleport, the
bounded impulse and actual fixed-tick interval, and confirms final grounded
contact. The same unchanged recording is imported through the normal browser
menu and watched to its identical fingerprint. The old default remains off,
custom persists after page reload, and the setting can be disabled again.

| Sim rate | Accepted pulses (tick) | Impulse | Peak Y | Recorded ticks | Exact final |
|---|---|---:|---:|---:|---|
| 66 Hz | 131, 153, 175 | +180 each | 184.34365 | 234 | f138574394beaadf |
| 100 Hz | 191, 223, 255 | +180 each | 178.35661 | 344 | ff7cc940b2fff5ac |

66 Hz pulse intervals 22/22 ticks; 100 Hz 32/32. Release landed with no
falls, teleports, invalid state or page errors. Browser local and independent
Node replay exact at both rates. Profiles identified the actual enabled
opt-in descriptor as `tekkshot1-e16e86ee8182c1c2` and
`tekkshot1-506b2e1f68a2cd8b`, respectively. The ordinary-key arrival
coordinates and frame timing vary; expected physical values are qualified,
not hard-coded to the timing of this recording.

Re-run when Chromium and the repository's Playwright are available:

```sh
TEKKSHOT_BROWSER=/path/to/chromium TEKKSHOT_WITNESS_HZ=66 node tekkshot-held-rocket-browser.test.mjs
TEKKSHOT_BROWSER=/path/to/chromium TEKKSHOT_WITNESS_HZ=100 node tekkshot-held-rocket-browser.test.mjs
```

The existing CPU held-pulse witnesses verify default/false prior exact
replay keys and fingerprints at both rates; they remain unchanged. No
new public release, merge, deployment, or hardware/user feel claim.
