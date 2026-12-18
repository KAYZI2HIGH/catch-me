# Catch Me — Progress & Handoff

## Current Phase
- **Phase 4: AI and Balance** (started 2026-12-18). Phase 3 gate signed off by the owner.
- Design handoff import in progress (`docs/DESIGN-IMPORT.md`, decisions in `docs/DECISIONS.md` 2026-12-18): tasks A (tokens, fonts, HUD layout, placement) and B (batch A integration) done. Batch A awaits owner visual approval.

## Done
- Design import task B: batch A art (Pip run x4, lean, jump, stumble; barrier; Downtown tile) extracted from the design canvas into `assets/svg/`, loaded as SVG textures in Boot (`src/view/assets.ts`), rendered by `ThiefView` (speed-scaled 8-12 fps run, lean flipped for left, 1.15 jump peak) with pose logic in `src/view/thiefPose.ts`; road is a scrolling TileSprite; barriers use the art. Name map in `assets/design-handoff-map.json`; manifest sizes and anchors follow the handoff; `docs/STYLE.md` drafted; review captures in `docs/reports/batch-A/`.
- Design import task A: palette gains go green and chaos purple (`UI_CARD` retired); bundled font subsets in `public/fonts/` (Catch Me Display = renamed Titan One subset, Figtree 600/700) loaded in Boot; type tokens in `src/view/ui/theme.ts`; HUD rebuilt at the handoff positions from `src/view/ui/hudLayout.ts`, which `placement.ts` also uses for tap-blocking; 6-slot tray (`ObstacleTray.ts`); heat pips; depth sub-layers; tutorial line and GDD §10.2/§10.4/§13/§13.0.1 updated.
- Phase 0 and Phase 1 gates are recorded in `docs/DECISIONS.md`.
- Phase 2 architecture is implemented: deterministic core foundation, platform adapter interface/mock, eight scene shells, and the complete v1.0 asset manifest. All manifest assets remain placeholders.
- The core vertical slice now supports the countdown, Tier 1–2 runner decisions, barrier placement/landing/collision, stumble and loot, gap/heat progression, busts, escape, revive commands, and scoring.
- The Game scene now connects road taps to barrier commands, renders pooled barrier placeholders, updates the HUD, and transitions naturally to Game Over and Results.
- Fixed Tier 1 AI reachability: increased lookahead to 8 m so the runner can complete a lane switch after its existing reaction delay; low obstacles can still trigger the configured jump decision when switching is too late.
- Updated placement to a fixed 13 m point; tap x chooses the lane and tap y no longer changes obstacle distance.
- Any positive chaos now permits placement and consumes up to the obstacle's listed cost; an empty meter still rejects placement.
- A landed barrier collision applies the stumble slowdown and drops loot; the placeholder Runner now turns red and shows a `STUMBLE!` cue during the stun.
- Added an integration case that starts with 5 chaos, places a barrier, forces a collision, and verifies the stumble and gap reduction.
- Stub ads wired (GDD §10.5, §11): Game Over's ad revive now resumes the same run through the core `revive` command (once per run, button hidden after use or when `unavailable`); CONTINUE shows a paced interstitial on the Game Over → Results transition; buttons ignore input while an ad is showing. Session run count and the tutorial flag update only when the player leaves Game Over, so a revived first run still blocks the interstitial.
- Added placement mapping, AI reachability, and vertical-slice coverage. The Playwright flow now places a barrier and follows a natural tutorial escape through Game Over, Results, and Menu.

## Evidence
- `npm run check`: typecheck, lint, 23 unit tests (9 files, incl. interstitial pacing), license check, production build, and size check passed.
- `npx playwright test --retries=0`: 1 mobile smoke test passed first try (1.5 min): barrier placement, escape, ad revive back into the run, second escape, Game Over → Results → Menu.
- Bundle size: 1.52 MiB (under the 6 MiB goal).
- Tier 1 integration test now verifies a center-lane barrier is dodged at heat 0.

## Next
0. Owner: approve batch A art and `docs/STYLE.md`; confirm Claude Design commercial-use terms (`docs/asset-requests/batch-A.md`); decide the lane-2 thief / hold-slot overlap.
1. Owner playtest the fixed 13 m placement and partial-chaos behavior on a phone; confirm whether the Phase 3 loop is fun and runs at the target frame rate.
2. Address playtest feedback before proceeding to Phase 4.
3. Implement and run the headless bot harness before making balance claims against GDD §16.

## Known Issues
- Fixed: Vitest failed every file with `Cannot read properties of undefined (reading 'config')` whenever it started from a lower-case drive path (`c:\...`, as VS Code opens the folder), because the runner loaded twice. `npm test` now goes through `scripts/vitest.mjs`, which normalises the drive letter. Run tests via `npm test`, not bare `npx vitest`.
- Thief in lane 2 overlaps the hold slot (thief frame y 568–712, slot y 650–750); raised with the owner.
- Batch A loads 9 individual SVG textures; texture atlases wait for an approved atlas packer (AGENTS.md §2.10, §8).
- Key revive, double-coins ad, and saving run results (best score, lifetime busts) are Phase 5 meta and not wired yet.

## Blockers / Open Questions
- Full GDD §16 balance validation remains blocked because the headless bot simulation command is still a placeholder; this Tier 1 fix has focused unit-test evidence only.

## Handoff Command
```bash
npm run check && npm run e2e
```
