# Phase 4 performance report

Date: 2026-12-19. Command: `npm run perf` (builds, then runs `tests/perf/perf.spec.ts` with `playwright.perf.config.ts`). Raw numbers: `docs/reports/perf-phase4.json`.

## Setup

- Production build (`vite build`, mock adapter), served by `vite preview`, Chromium (Playwright) at the 390 × 844 portrait viewport.
- WebGL on the machine's GPU (ANGLE / Direct3D 11, Intel UHD Graphics 620, a modest integrated laptop GPU). Without GPU flags headless Chromium renders WebGL on the CPU (SwiftShader), which measured 24 fps and does not reflect a device; that run is discarded.
- The player script taps a tray slot, the road and the hold slot every ~0.35 s, so obstacles, loot, crates and power-ups are live throughout. All six obstacles are unlocked after the tutorial run.
- Not yet measured on a real phone (Phase 7 device test).

## Frame times (20 s of play each)

| CPU | Average fps | p95 frame | Worst frame | Frames |
|---|---|---|---|---|
| 1× | 60.0 | 16.8 ms | 16.8 ms | 1200 |
| 4× throttle (CDP) | 58.6 | 16.8 ms | 116.6 ms | 1171 |

At 4× the game holds 60 fps except for one hitch of about 117 ms in 20 s.

## Memory: 15 minutes of back-to-back runs

JS heap after a forced garbage collection, sampled every minute; 16 runs (each Game Over followed by RUN AGAIN), no page errors.

| Minute | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Heap (MB) | 7.10 | 8.45 | 8.81 | 8.90 | 8.33 | 8.34 | 8.34 | 8.50 | 8.41 | 8.56 | 8.66 | 8.63 | 8.64 | 8.70 | 8.76 | 8.74 |

After the first run loads everything (7.1 → 8.5 MB) the heap moves within 8.3–8.9 MB with no steady climb: minute 15 (8.74 MB) is below minute 3 (8.90 MB). No leak across 16 scene restarts.

## Notes

- Measured on the build before three small review fixes (Chaser placeholder box, `.catch` on ads, one state spread removed from the sim step). None adds per-frame work beyond one rectangle update.
- An earlier 15-minute run reported 1,607 "runs": its counter counted every loop pass spent on the Game Over screen, not real restarts. The harness now counts screen changes; this report uses the corrected run.
