# TEKKSHOT

**Move first. Shoot on the fly. Own the city.**

Tekkshot is an ambitious offline-first browser movement shooter and industrial-city playground under development. Its core idea is the exhilaration of highly skilled Counter-Strike 1.6 longjump/bhop/KZ movement made more forgiving, combined with deliberate Doom-style diagonal straferunning, directional bullet jumps, a glider and rocket-assisted aerial correction. The city is intended to be a place you traverse with momentum and ingenuity, not a collection of floating training platforms.

Influences: the flow and territory of Jet Set Radio, free-roam and distinct encounters of Far Cry, and improvisation and replayable challenge culture of Skate 3. They inform mechanics and structure, not copied assets, maps, branding or proprietary source.

## Start here

**Seed status:** exact user-owned [Websurf donor](https://github.com/techrote/websurf/tree/122bf49d5dab8577b4aa04b04a944472b9c63673), with this project plan and development gates. The executable remains the Websurf reference application until the first implementation milestone. No Tekkshot movement, weapon, city, enemy, mission or software renderer is claimed implemented by this seed.

- [Epic and acceptance roadmap](docs/TEKKSHOT-EPIC.md)
- [Scheduled implementation guide](docs/TEKKSHOT-AGENT-GUIDE.md)
- [Development journal](docs/TEKKSHOT-WIP.md)
- [Donor source and baseline](docs/TEKKSHOT-DONOR.md)

The inherited baseline can be run locally without a backend. Open `000PLAY.bat` on Windows or run `npm start` with Node 22+ (or the donor Python server) and open http://127.0.0.1:4173/. This launcher is currently the donor's reference, not a distinct Tekkshot game package. Do not run it on an already-owned occupied port.

Development: `npm test` runs existing host regression suites; `npm ci` installs the pinned Playwright development dependency for browser tests; `npm run build` builds the inherited reference distribution. The small project host check is automatic. Historical donor research workflows are preserved in docs/websurf-donor-workflows/; full donor qualification is manually runnable, not automatically replayed on every new change.

## Design contract

- Momentum is physics, not a scripted dash animation, with expressive control rather than frame-perfect execution.
- Movement abilities are unlimited by default; optional profiles may restrict fuel or assists.
- WebGPU primary, retained WebGL fallback, a genuinely CPU-rasterized low-resolution fallback planned. Simulation is authoritative across render backends.
- One memorable dense district before expanding: low/modest verticality, strong architecture, multiple traversable paths and authored landmarks.
- Three contrasting arcade-fiction weapons; mix stealth, aerial movement and combat combos without freezing the player in cover-shooter loops.
- Free roam and structured progression coexist. Keep challenges, retry and tools quick and transparent.

Project source derives from the owner's Websurf repository; retain all existing attribution, dependency licenses, donor provenance and historical evidence. This repository does not assert an inferred upstream license. No public binary release is authorized by the seed.
