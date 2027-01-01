# Quench Lock — city v26
Exact parent b1d3035093c28c396c23707ce139b9b80b544070 (movement rebinding retained).
2027-01-01 07:11 city lane.

## Change
A compact pressure-seal transit machine on the previously empty west-to-foundry
grade at x -740, z -30. Its actual 22-unit-high shutter throat is flanked by
real structural guides and a drive block; the 16-unit tall crouched actor
fits and the 32-unit standing actor cannot. The full-width grade bypass
south of the machine remains available to standing players. The cyan paired
throat stripes, ochre bypass markings, ribbed oxidised metal, amber marker
lamps and bronze drive ribs are flush or decorative. A momentum slide is
now meaningful in the actual city, rather than another ramp or E launch.
No new triggers, scripted steering, forces, weapon systems or movement/input
changes. Added 77 objects: 4 physical colliders and 73 render-only. Current
city has 4,427 objects and 364 colliders; all prior descriptors are preserved.
Canonical v25 (hash 8cf97cfc881a7428) is explicitly archived as filterpressCity,
new v26 hash 40cef7f9279ab2b5. The two exact browser replay-registry references
must include filterpressCity, with no other shared-runtime change, and are
supplied separately for the root publisher to reconcile against the movement
lane's live head. Historical chunk tests use stable positive indices.

## Qualification
Cloud Node v24.24.0, production simulation, normal spawn and ordinary input
only: 37/37 new route, v25 archive and replay tests; 5/5 other changed
historical chunk structural tests. Matched standing approach stops at
x -721.0017 at both 66 and 100 Hz and actual shutter contact; same input on
v25 passes x -290. Open bypass reaches near (-480,16,45), zero falls or
teleports. Crouch held from rest traverses without slide; a deliberately
moving crouch edge triggers one slide-start and 20/30 slide ticks at
66/100Hz, peak 285 units/s, after which early release remains physically
blocked from standing inside the gate (4/6 turns), then standing restores
outside. Crouch-only early release blocks 5/8 turns; both preserve healthy
floor, finite contact, exact replay and normal locomotion. Route/pointer/GUI
claim is deliberately limited to native fixed-tick application state, not
actual human/browser. Test speed is observed on existing profile defaults,
not a new movement-tuning mandate.
Portable build and 289-file bundle checksum/module closure, offline Node
and Python servers passed. Build provenance is unversioned local source
snapshot, not published artifact. Browser test updated for archived v25 and
current v26 ordinary replay import/watch/reset, but cannot launch: cloud
/usr/bin/chromium wrapper exists, actual /usr/lib/chromium/chromium missing.
No hardware WebGPU, interactive browser or human claim. No pushes, merge,
deployment or use of Main.

