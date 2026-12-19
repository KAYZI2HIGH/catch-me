# Catch Me — Progress & Handoff

## Current Phase
- **Phase 4: AI and Balance** (2026-12-18 → 2026-12-19): gate signed off by the owner 2026-12-19.
- Design handoff import in progress (`docs/DESIGN-IMPORT.md`, decisions in `docs/DECISIONS.md` 2026-12-18): tasks A (tokens, fonts, HUD layout, placement) and B (batch A integration) done. Owner approved batch A art in game (2026-12-18).
- **Status (2026-12-19):** Phase 4 gate signed off. **Phase 5 (meta and content) started**, plan approved 2026-12-19 (DECISIONS). Batch C approved and closed.

## Handoff
- **Waiting on the owner:** visual approval of batch E (`docs/reports/batch-E/`).
- **Known issues (logged, not fixed):** `Phaser.AUTO` instead of WebGL (Phase 7); AI can jump too early when slowed (review m13, needs a sim rerun); `GameHud.ts` and `sim.ts` near 300 lines; no music yet (batch G); a run is lost if the player closes the page on Game Over, because it is banked on leaving (a revive may still continue it).
- **Before the Phase 5 gate:** rerun `npm run perf` with the laptop on mains power (battery throttling makes the frame rates incomparable).
- **Gotchas:** e2e and perf serve `dist/`, so build first after view changes (`npm run perf` builds itself). Run e2e and perf alone; in parallel they starve each other. Vitest needs the `scripts/vitest.mjs` drive-letter wrapper (`npm test`).
- **Next command:** `npm run check`; then asset batch F.

## Done
- Phase 5: batch E cut from the canvas (`extract-design.py ... E`): Harbor and Highway tiles and three gate tiles. `src/view/biomes.ts` picks the strip for a distance, `RoadView` recycles two strips. Sprites and icons share one texture built at load (`spriteSheet.ts`); 19 draw calls per frame. Captures in `docs/reports/batch-E/`. Awaiting owner visual approval. Next: batch F (effects), then G (music).
- Phase 5: meta screens from the canvas boards (Menu, Missions, Shop, Settings, pre-run strip, Pause, Game Over with ad and key revive and double coins, set-complete and new-obstacle cards, Results). Shared UI kit in `src/view/ui/kit.ts`, texts in `src/view/copy.ts`, run flow in `src/view/flow.ts`. Runs now use rank unlocks, upgrades and equipped items, and are banked once on leaving. Captures in `docs/reports/phase5-screens/`. Sim with max upgrades: `docs/reports/sim-all-1000runs-seed1-upgraded.md`. Next: batch E (Harbor and Highway), then F (effects), then G (music, owner-made).
- Phase 5: batch D cut from the canvas (`scripts/extract-design.py <boards> D`, 32 icons + agent-drawn crate), logged and integrated in the HUD, tray, hold slot, road loot and Radar. Captures in `docs/reports/batch-D/`. Owner approved 2026-12-19; batch D closed. Next: meta screens (Menu, Missions, Shop, pre-run, Results, Game Over key revive, unlock card) using these icons.
- Phase 5: core meta in `src/core/meta/` — `rank.ts`, `missions.ts`, `economy.ts`, `runSetup.ts`, `applyRun.ts`; sim gains chaos regen and power-up duration upgrades and the Safety Net (absorbs one escape). 17 new tests (`tests/unit/meta.test.ts`), save migration test included. Sim targets unchanged (300-run check). Choices logged in DECISIONS (pending review). Next: announce batch D (UI art), then wire Menu/Missions/Shop/pre-run/Results/Game Over and rank unlocks.
- Phase 5: batch C cut from the canvas (`scripts/extract-design.py`, 50 SVGs incl. 30 skin poses), logged and integrated: ThiefView (skins, slip spin, spooked, busted), ChaserView (Bruno run and grab), ObstacleLayer (all obstacle art, dog run and bark, scooter arrow and horn, broken barrier and dried oil). Captures in `docs/reports/batch-C/`. Owner approved 2026-12-19; batch C closed. Next: core meta (missions, rank, economy, applyRun), then the screens, then batches D–G.
- Phase 4 step 10 (gate evidence): `docs/reports/gate-phase4.md` collects everything. Reviewer pass `review-phase4.md` (0 blockers, 4 majors fixed: bust carry-over, platform audio vs player mute, per-run seed, batch A licence status). Perf `perf-phase4.md` via `npm run perf` (GPU flags; 60 fps, 15-minute memory flat). Sims rerun after the fixes: all §16 targets met. Gate sign-off is the owner's.
- Phase 4 step 9: batch B sounds. `npm run sfx` (`scripts/gen-sfx.mjs`) writes 23 deterministic 16-bit mono 22.05 kHz WAVs to `assets/audio/` (3–41 KB each, 360 KB total), logged in `LICENSES.md`, manifest status `received`. `src/view/audio.ts` maps sim events to sounds; Game adds coin, countdown "go", dog bark, van horn and the danger heartbeat; buttons tap (`ui_back` for back/menu). Mute = player mute OR platform pause OR platform audio off OR ad showing, applied to Phaser's global sound manager by the services. Verified: all 23 load (HTTP 200) in the browser. `star` and `upgrade_buy` wait for the Phase 5 screens. Owner listening approval pending.
- Phase 4 step 8: all six obstacles in the tray (selection, cost, cooldown, lock looks) and on the road (placeholder boxes; van across two lanes; dog sliding sideways with a 3 m "WOOF!" tell; scooter telegraph arrow then crossing; barrel rolling), coins and crates on the road, hold slot with power-up use, ring and toasts, Radar arrow. Non-tutorial runs unlock all six until Phase 5 rank unlocks. Verified in a recorded Playwright run (van, oil, dog spook, scooter telegraph and crossing, barrel, crate → Chaos Surge with ring). Note: Playwright e2e serves `dist/`, so run `npm run build` before e2e after view changes.
- Phase 4 step 7 done: AI tiers start at heat 0/3/6/10/15; NoviceBot revised; tuning pass 2. All GDD §16 targets met (2,000 runs per bot, seeds 1–2000; confirmed on seeds 50001–51000). GDD tables match `tuning.ts`. Heat 10–14 and 15+ escape chances are near the top of their ranges.
- Phase 4 step 7 (in progress): owner approved full-cost placement and post-slip immunity (GDD §7.5, §7.8 updated). Tuning pass 1 in `tuning.ts` (stumble ×0.20, barrier 1.2 s, barrel 1.4 s, post-bust gap 15 m, tier 3–5 reaction 0.40/0.38/0.34) logged in DECISIONS, pending owner approval before the GDD tables change. TrapperBot pincer uses a barrel blocker. `--set` tuning experiments in the harness. Result: NullBot, RandomBot pass; TrapperBot 9/12; NoviceBot 0/2. Two design questions open (tier/band alignment, NoviceBot).
- Phase 4 step 6: `npm run sim` harness (`scripts/sim.mjs` → Vite SSR bundle of `src/sim-cli/run.ts`), bots NullBot, RandomBot, NoviceBot, TrapperBot, stats and GDD §16 checks in the markdown report. Baseline (2,000 runs per bot, seeds 1–2000) in `docs/reports/sim-all-2000runs-seed1.md`: NullBot meets its targets; RandomBot (median heat 12) beats TrapperBot (median heat 4); NoviceBot's oil spam chains slips (200 stumbles per run). Rule question raised with the owner before tuning (step 7).
- Phase 4 step 5: crates (12% per stumble, 20 s apart, collected by the Chaser → hold slot or 25 coins), hold slot activation (`usePowerUp`), Double Score (incremental scoring), Chaos Surge, Sprint, Radar intent lane (`runner.intentLane`), hidden assist (`src/core/assist.ts`, wired through Game and Game Over). Determinism test now taps power-ups and asserts crates and power-ups occur. Choices logged in DECISIONS 2026-12-18 (pending owner review).
- Phase 4 step 4: AI reaches tier 5 by default (cap 2 → 5); scooter brake (×0.5 for 0.5 s) chosen when it lets the scooter pass; rule 4 takes the lowest-stun hit; tier 5 remembers the last 3 tapped lanes (`recentPlacementLanes`) and penalises them 0.15 s each. Slip and spook lockouts were done in step 3. Choices logged in DECISIONS 2026-12-18 (pending owner review). Tests in `tests/unit/aiTiers.test.ts`.
- Phase 4 step 3: all six obstacles in core (`src/core/obstacles/`, one behaviour per file behind `ObstacleBehaviour`; collisions and hits in `src/core/collision.ts`). Oil slips (×0.6, actions locked, counts as a stumble, dries); van covers the tapped lane plus the neighbour toward the Runner and drives at 4 m/s; dog moves sideways at the drop point and spooks within 2 m (forced shift away, 0.3 s no control, no stumble, dog leaves); scooter telegraphs 0.6 s, then crosses at the drop point in 1.2 s; barrel rolls at 5 m/s. Jumping clears low obstacles only. AI threat timing uses closing speed and per-type hitboxes. Owner rules logged in DECISIONS 2026-12-18. The view still offers only the barrier (step 8 adds the rest).
- Design import task B: batch A art (Pip run x4, lean, jump, stumble; barrier; Downtown tile) extracted from the design canvas into `assets/svg/`, loaded as SVG textures in Boot (`src/view/assets.ts`), rendered by `ThiefView` (speed-scaled 8-12 fps run, lean flipped for left, 1.15 jump peak) with pose logic in `src/view/thiefPose.ts`; road is a scrolling TileSprite; barriers use the art. Name map in `assets/design-handoff-map.json`; manifest sizes and anchors follow the handoff; `docs/STYLE.md` drafted; review captures in `docs/reports/batch-A/`.
- Design import task A: palette gains go green and chaos purple (`UI_CARD` retired); bundled font subsets in `public/fonts/` (Catch Me Display = renamed Titan One subset, Figtree 600/700) loaded in Boot; type tokens in `src/view/ui/theme.ts`; HUD rebuilt at the handoff positions from `src/view/ui/hudLayout.ts`, which `placement.ts` also uses for tap-blocking; 6-slot tray (`ObstacleTray.ts`); heat pips; depth sub-layers; tutorial line and GDD §10.2/§10.4/§13/§13.0.1 updated.
- Phase 0 and Phase 1 gates are recorded in `docs/DECISIONS.md`.
- Phase 2 architecture is implemented: deterministic core foundation, platform adapter interface/mock, eight scene shells, and the complete v1.0 asset manifest. All manifest assets remain placeholders.
- The core vertical slice now supports the countdown, Tier 1–2 runner decisions, barrier placement/landing/collision, stumble and loot, gap/heat progression, busts, escape, revive commands, and scoring.
- The Game scene now connects road taps to barrier commands, renders pooled barrier placeholders, updates the HUD, and transitions naturally to Game Over and Results.
- Fixed Tier 1 AI reachability: increased lookahead to 8 m so the runner can complete a lane switch after its existing reaction delay; low obstacles can still trigger the configured jump decision when switching is too late.
- Updated placement to a fixed 13 m point; tap x chooses the lane and tap y no longer changes obstacle distance.
- (Superseded 2026-12-18: placement now needs the full listed cost.)
- A landed barrier collision applies the stumble slowdown and drops loot; the placeholder Runner now turns red and shows a `STUMBLE!` cue during the stun.
- Added an integration case that starts with 5 chaos, places a barrier, forces a collision, and verifies the stumble and gap reduction.
- Stub ads wired (GDD §10.5, §11): Game Over's ad revive now resumes the same run through the core `revive` command (once per run, button hidden after use or when `unavailable`); CONTINUE shows a paced interstitial on the Game Over → Results transition; buttons ignore input while an ad is showing. Session run count and the tutorial flag update only when the player leaves Game Over, so a revived first run still blocks the interstitial.
- Added placement mapping, AI reachability, and vertical-slice coverage. The Playwright flow now places a barrier and follows a natural tutorial escape through Game Over, Results, and Menu.

## Evidence
- `npm run check`: typecheck, lint, 23 unit tests (9 files, incl. interstitial pacing), license check, production build, and size check passed.
- `npx playwright test --retries=0`: 1 mobile smoke test passed first try (1.5 min): barrier placement, escape, ad revive back into the run, second escape, Game Over → Results → Menu.
- Bundle size: 1.52 MiB (under the 6 MiB goal).
- Tier 1 integration test now verifies a center-lane barrier is dodged at heat 0.

## Next — Phase 4 plan (approved 2026-12-18)
0. Owner: approve the plan below and the SFX file format; approve `docs/STYLE.md`; confirm Claude Design commercial-use terms.
1. Announce batch B (SFX): `docs/asset-requests/batch-B.md`. Agent-made, nothing for the owner to produce.
2. Split `src/core/sim.ts` (396 lines) into one file per obstacle under `src/core/obstacles/` before adding more; determinism hash must not change.
3. ~~Core: oil, van, dog, scooter, barrel (GDD §7.8), each with unit tests.~~ Done.
4. ~~Core: AI tiers 3–5, scooter brake, slip/spook lockouts, tier 5 pattern memory (§7.9).~~ Done.
5. ~~Core: crates, hold slot and the four power-ups (§7.10–7.11), hidden assist (§7.13); determinism test covers loot, crate and power-up rolls.~~ Done.
6. ~~Headless harness `npm run sim` with NullBot, RandomBot, NoviceBot, TrapperBot (§16); reports in `docs/reports/`.~~ Done.
7. ~~Tune `tuning.ts` to the §16 targets, each change logged in `DECISIONS.md`.~~ Done.
8. ~~View: tray selection for all six obstacles (placeholder boxes until batch C), power-up slot, radar arrow, dog bark tell at 3 m.~~ Done.
9. ~~Batch B: procedural SFX generator, `src/view/audio.ts` mapping sim events to sounds, mute/pause/ad silence (§14, AGENTS §9.1).~~ Done (owner listening approval pending).
10. ~~Phase 4 gate evidence: sim reports against §16, `npm run check`, e2e.~~ Done; awaiting owner sign-off.

## Known Issues
- Fixed: Vitest failed every file with `Cannot read properties of undefined (reading 'config')` whenever it started from a lower-case drive path (`c:\...`, as VS Code opens the folder), because the runner loaded twice. `npm test` now goes through `scripts/vitest.mjs`, which normalises the drive letter. Run tests via `npm test`, not bare `npx vitest`.
- Thief in lane 2 overlaps the hold slot (thief frame y 568–712, slot y 650–750); owner reviewed it in game and accepted it (2026-12-18).
- Batch A loads 9 individual SVG textures; texture atlases wait for an approved atlas packer (AGENTS.md §2.10, §8).
- Key revive, double-coins ad, and saving run results (best score, lifetime busts) are Phase 5 meta and not wired yet.

## Blockers / Open Questions
- Full GDD §16 balance validation remains blocked because the headless bot simulation command is still a placeholder; this Tier 1 fix has focused unit-test evidence only.

## Handoff Command
```bash
npm run check && npm run e2e
```
