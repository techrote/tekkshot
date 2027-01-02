# 2027-01-01 00:19 UTC — Flight Circuit
Source parent c0aa24a6866eb9629ac17c4103700d1f1b715d79. The previous modern flight suite is retained unchanged, including legs-up stance, independent finite jets, chute, launch pads, SR50 and overspeed. This is a new optional movement-school progression, not new physics or duplicated flight HUD.

On a map with authored launch pads and a modern flight profile, choose **Flight circuit** in the existing Movement exhibition selector, then enable that checkbox. Three sequential cards each need a distinct actual landed flight:
1. E author-placed pad launch and travel at least 48 units; at least 0.25 s airborne; clean landing (no recovery/invalid/teleport).
2. Next flight: consume at least 0.20 seconds from each independent forward and vertical jet while already airborne, at least 48 units travel, then land.
3. Next descent: at least 0.45 s airborne, at least 0.35 s consecutive actual chute state and descent no faster than configured chute terminal speed + 5 u/s on the previous air tick, then ground contact.

Card progress reads accepted pad events, fuel deltas and actual simulation contact/action/velocity. It ignores ground jet use, pad-overwritten impulses, rising chute, duplicate ticks and skipped observations. Falls/teleports/invalidity cancel the current flight only; R resets the circuit. No injection, skipped movement, forced steering, or change to the simulation or input replay. Progress is shown in the existing exhibition HUD. Existing style exhibition uses its original tracker and records. Circuit times have a separate bounded local-storage key by exact map and movement identity; no record during replay playback. Classic/legacy and padless maps cannot select the flight circuit. Max duration 300 s.

## Actual fixed-tick witness
Real authored Switchyard spawn-to-completion with ordinary input and no state injection. Rejected remote E/ordinary jump for card 1; grounded or one-axis jet for card 2; rising-only chute for card 3. Independent accepted-input replay reproduced all earned receipts, including completion ticks. All tests passed:
| Witness | 66 Hz | 100 Hz |
|---|---:|---:|
| completed tick (includes negative attempts) | 1304 | 1971 |
| pad distance u | 568.54 | 566.96 |
| accepted forward / vertical fuel s | 0.303 / 0.303 | 0.300 / 0.300 |
| earned flight travel u | 80.11 | 78.22 |
| consecutive chute s | 2.061 | 2.070 |
| prior air VY at touchdown | -22 | -22 |
| replay final | 4705272b59b5fd5f | a4850999bcb070ed |
| recovery / teleports / invalid / budget hits | 0 | 0 |

Observer fixtures separately prove lost-flight refusal, earned-card retention, skipped-tick interruption and one-card-per-flight plus corrupt/unavailable local storage refusal. Focused native Node gate 46/46 including previous flight, unified stance, legacy combo/exhibition, yard and replay tests. Added ordinary-browser witness for separate local records, actual keyboard E/Shift/Space/Q, HUD and downloaded replay. Cloud Chromium launcher pointed to a missing binary; the actual browser witness was subsequently qualified on isolated DevRig Chrome/SwiftShader. No hardware GPU or human-play claim.


## Actual ordinary browser qualification
DevRig actual installed Chrome, headless WebGL/SwiftShader with isolated context, loopback server, Playwright 1.56.1, no OS/foreground input. Browser test used visible menu, E pad, ordinary held Shift/Space and Q, landed, exported replay, and independently reconstructed all cards in Node; exact replay final matched. Browser reload showed the local flight best and no pollution of original style exhibition records. External requests and page errors zero. Two independently played browser attempts:
| | 66 Hz | 100 Hz |
|---|---:|---:|
| completed tick | 572 | 885 |
| pad flight distance u | 538.32 | 539.51 |
| accepted forward/vertical fuel s | 0.379/0.379 | 0.390/0.390 |
| second flight distance u | 443.31 | 514.17 |
| chute consecutive descent s | 2.061 | 2.070 |
| prior touchdown VY | -22 | -22 |
| replay final | 77e48a682c54d54c | 4001fc8eb809bcfa |

Portable scratch package 279 checksummed local files, Node and Python offline server gates pass. Exact source manifest records baseline and new raw blob identities. Final source can be normally published by root; no release or deploy.
