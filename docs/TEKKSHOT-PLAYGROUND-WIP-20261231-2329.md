# Switchyard playground: mini-surf banks and player launch points

Source parent: `1a77b185747095c6bc7e95fe8d8652025ab80e32` (movement draft). Scope: scene assets and native geometry tests only; actual E input, event and HUD are separate runtime work.

## Layout

The original 5,200 × 7,600 continuous yard floor, central sprint lane, all nineteen authored objects, canopy and wall-practice route are retained. The original scene is exported as `legacyYard` for previously frozen replay identities; `yard` now adds optional playground geometry without changing the default spawn.

Twelve physical mini banks form four groups: paired nearest banks, left and right wing low/high/transfer banks, and paired south apron banks plus two opposite-handed switches. Each 500–810-unit bank comprises three visually distinct panels and six actual collision triangles; the long slope mildly falls along the bank, while the steep cross section supports surf. All toes join grade. Large surrounding continuous flat areas are recovery/landing space rather than narrow precision platforms, and the existing centerline is unchanged even in the 1,400-unit/s launch-speed control.

Eight opt-in fictional player launch points are marked with a high-contrast octagonal floor ring, direction arrow and twin upright beacons. Their normalized authored vectors and distinct speed/height profiles are provided as `scene.launchPads`. Markers are visual only, not hidden blockers or automatically activating volumes. The four extra unpaired banks support freeform transfers. No additional triggers, player teleport, or input/runtime changes were authored here.

## Canonical CPU verification

`node --test tekkshot-yard-playground.test.mjs`: **7/7**. All 72 added triangles compile as actual surf contact surfaces; all old collision records match exactly. No new trigger, all marker/pad IDs unique. Historical 66/100 Hz replay identity keys remain `tekkshot1-41cf92aebf53bd4a` and `tekkshot1-4363f17d5fb683d9`.

At both 66 and 100 Hz, ordinary simulated walking from the actual stock spawn through clear corridors reaches each of the eight pads within 5.4 units and remains grounded. From each pad, the authored launch velocity was assigned as the initial simulation state (geometry-only fixture, not an E-input witness):

| Group | First contact | Surf ticks at 66 / 100 Hz | Ground return at 66 / 100 Hz |
|---|---|---:|---:|
| Near west/east | Matching physical bank | 28 / 41 | 88 / 133 |
| Low west/east | Matching physical bank | 22 / 32 | 88 / 133 |
| High west | Matching physical bank | 22 / 33 | 103 / 156 |
| High east | Matching physical bank | 23 / 35 | 104 / 157 |
| South west/east | Matching physical bank | 28 / 42 | 98 / 149 |

All sixteen arcs return to grade, remain within yard recovery space, with no fall, invalid state, teleport or contact-budget hit. The direct 1,400-unit/s control along the central floor is state-identical between scenes over two seconds. Initial authoring used collision records and actual sample ticks to place launch arcs on the corresponding bank before settling, rather than merely placing decorative ramps.

Browser visual appearance, actual E interaction, newly modified flight dynamics and combined runtime replay integration require the separately owned integrated evaluation. No foreground PC or GPU used for this source-only pass.
