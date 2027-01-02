# Pressyard rendered traversal — 2026-12-31 16:11 UTC

Base PR #2: `91233f9b01aeb7c7ce4662d35821b14c71f8a69f`, tree `8df4fdef061fdb122d392e530a5040c66e02faf1`. This increment deliberately qualifies an existing newly opened district in actual rendered play rather than adding another unobserved survey. No city geometry, movement, UI, renderer, shared map identity, or production code changed.

- Native changed-case suite: 11/11 pass at 66 and 100 Hz, including level crossing/reverse, sealed-shell removal control, press-bed obstruction and one-jump vault. Both rates reach 250u/s; actual press-bed contact 4 and 7 ticks; returns to y16.
- Browser: Chromium Headless Shell 141.0.7390.37, Playwright 1.56.1, canonical city URL, forced WebGL with SwiftShader requested, 960x540. Actual keyboard input through the live UI with no mutation of player or scene state. At spawn (-950,16,850), north street (-950,16,-812.3), apron (-567.8,16,-812.3), inside (-567.8,16,-540.2), turn (-567.8,16,-472.6), west recovery (-940.7,16,-472.6). Tick 1178, Falls 0, no page errors, single canvas; Escape after arrival.
- Three actual renderer screenshots independently retained. Visual review: the tall press's amber/teal ribs and floor markings read as genuine industrial cladding, overhead beams and deep shadow frame the north exit; narrow portal is convincingly open and crossed. The HUD masks roughly half the 960-pixel-wide view, and the geometric surfaces look clean but austere: this is not high-fidelity artistic signoff. Consider a concise or collapsible HUD for traversal in the appropriate UI lane and richer machinery surface treatment in a later city pass.
- Cloud system Chromium was only a broken launcher; executable missing. Pinned Playwright's official installation successfully supplied the headless shell, after its first CDN returned 403 and its ordinary fallback succeeded. No GPU or physical Windows pipeline used. Browser qualification here is software WebGL, not WebGPU/DevRig performance.

Reproduce from the repository root, after the existing locked npm dependencies and Chromium have been installed:

```sh
node --test --test-name-pattern='Pressyard|pressyard|north smeltery' tekkshot-city.test.mjs
TEKKSHOT_PRESSYARD_SCREENSHOT=/tmp/pressyard node tekkshot-city-pressyard-browser.test.mjs
```

Optional `TEKKSHOT_BROWSER` selects a locally installed Chromium executable. The route uses only ordinary keyboard movement, and captures evidence without enabling a replay or live auto-route. Screenshots are optional to keep repeat qualification lean.

Next city lane: improve the readability of the most recently opened interiors in actual play or connect two existing workcells via a physically distinct shortcut. Avoid repeating a new isolated room or survey absent clear play value.
