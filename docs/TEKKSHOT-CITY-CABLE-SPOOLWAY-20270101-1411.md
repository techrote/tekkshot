# Cable Spoolway — connected city v31

Base: `9adc8e426a592523e77ff6c6fb5dae1ef4726a55` (#2).
The western freight sheds gain two low ribbed work tables between the ring road and the sheds. The 200-unit central interval is uninterrupted grade around the existing east–west Freightlink opening. A runner may hold forward along the table line via both inclines and recover at ground grade, or use the unchanged west street. Two optional E launch assists provide a south table landing and lateral surf-cheek ride without changing movement code or consuming an objective.
The city now has 4,716 objects, 398 collision records (144 triangles), 4,390 render-only details; exactly 14 new collision records and two launch pads. Both the prior v30 object list and launch pads retain their exact old ordering and identity `01c8372802cbee2c`. v31 identity `e066af3c3cc38568`. Prior v30 is a selectable archived replay, not a modified descriptor.

## Verified fixed-tick results
Production JS simulation, ordinary inputs only; no injected state, no falls or teleports, no contact-budget hits:
- 66 Hz W route: 440 ticks including approach and stop, crosses at y16.001 and z387.75, both decks contacted, peak 250 units/s, final replay `2825b4417192d9bd`.
- 100 Hz W route: 664 ticks, crossing y16.001 z390.78, both decks contacted, peak250, final `ad1f52e187b53935`.
- E approach: one activation and actual south deck landing at y52.001 in both rates; peak height 73.15.
- E lateral: 15/22 actual SURF ticks at 66/100 Hz, exact same source geometry, lands on grade. Neutral no-E matched controls activate zero times and touch neither new structure. Bypass poses identical to v30.
- 43 focused Node tests (new, directly preceding weighlock and replay identity) and 15 specifically adjacent structural/Freightlink/Crossdeck tests passed. These include old freight through-curve/crossdistrict speed lines.
- Actual graphical Chromium pending: cloud system launcher pointed to missing executable and normal Playwright runtime download returned HTTP403. Browser route/replay test included but not claimed as passed. No owner foreground, no GPU usage. No remote publication by author.
