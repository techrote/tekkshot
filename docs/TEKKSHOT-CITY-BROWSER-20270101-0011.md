# West Slipbank — independent DevRig browser receipt

Source parent `c0aa24a6866eb9629ac17c4103700d1f1b715d79`, exact five-file
source manifest plus city browser test. Existing Playwright 1.56.1 reused;
actual Chrome on DevRig in headless software WebGL/SwiftShader mode,
ordinary game keyboard input only, no GPU/foreground or human claim.

- Node native focused 7/7 on both Cloud and DevRig, identical actual
  numeric route receipts. Exact prior city v19 descriptor compared against
  the Git parent. Eight additional related native route checks passed
  (old ring, service, Ash Settlers west and crossover at both tick rates),
  plus 25 previous Rivet Hollow/flight/yard assertions and collision census.
  Build/bundle 279 checksummed files, both portable local servers.
- Browser `?map=city&renderer=webgl`, actual keyboard-enabled game, flight
  enabled; Node and Chrome scene hashes matched active v20 `5c1c85c4048dbf30`
  and retained v19 `6ffc951d6eb2b989`.
- Walked into northward E pad at (-1022.9,16,988.9), no auto-launch,
  pressed E, actual HUD `Launch pad west-slipbank-launch-northward` and
  SURF at (-1179.8,76,796.2), ordinary ground landing (-1131.8,16,701.5),
  walked back to (-943.4,16,861.5). Browser exported 277 ordinary-input
  ticks, Node replay identity and exact final checksum verified; zero page
  errors. Southward pad is separately native-verified at both rates, not
  browser-claimed. No desktop focus or actual GPU work.

Reproduce with `TEKKSHOT_BROWSER` set to the installed Chrome executable:
`node tekkshot-city-west-slipbank-browser.test.mjs`. The test uses a fresh
headless profile, local temporary port and closes only its own processes.
