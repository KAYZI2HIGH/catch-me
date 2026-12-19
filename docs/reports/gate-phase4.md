# Phase 4 gate evidence (AI and balance)

Gate (AGENTS §12.1): "Targets in GDD 16 met, `docs/STYLE.md` approved". The owner signs off; this file only collects the evidence.

| Item | Evidence | State |
|---|---|---|
| GDD §16 targets | `sim-all-2000runs-seed1.md` (2,000 runs per bot) and `sim-all-1000runs-seed50001.md` (fresh seeds): NullBot 2/2, RandomBot 2/2, NoviceBot 2/2, TrapperBot 12/12 | Met (rerun after the review fixes) |
| 6 obstacles, 5 tiers, loot, power-ups, 4 bots, tuning | Core in `src/core/`, view in `src/view/`, harness `npm run sim`; DECISIONS 2026-12-18/19 | Done |
| `npm run check` | typecheck, lint, 99 unit tests, 38 licensed assets, build, bundle 1.95 MiB | Green |
| `npm run e2e` | Mobile smoke test 390 × 844: boot, place, ad revive, Game Over → Results → Menu | Passed |
| Performance | `perf-phase4.md`: 60 fps (1×), 58.6 fps (4× throttle); 15-minute memory flat at 8.3–8.9 MB over 16 runs | Measured on desktop GPU; phone test is Phase 7 |
| Reviewer pass | `review-phase4.md`: 0 blockers, 4 majors (all fixed), 16 minors (5 fixed, the rest logged in DECISIONS 2026-12-19) | Done |
| Batch A (style test) | Art integrated and visually approved; `docs/STYLE.md` drafted | **Owner: approve STYLE.md; confirm the design tool's commercial-use terms** |
| Batch B (sound effects) | 23 WAVs, `npm run sfx`, wired and silenced by mute, pause and ads | **Owner: listening approval** |
| Owner reviews pending | DECISIONS entries marked "pending owner review" (AI details, crates and power-ups, harness bots, view choices, review items 6–8) | **Owner** |

Conventions: harness "time per bust" includes the 0.8 s bust hold (review m15).
