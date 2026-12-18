# Catch Me — Progress & Handoff

## Current Phase
- **Phase 3: Vertical Slice** (in progress; owner playtest gate pending).
- Owner approved the Phase 2 asset manifest and authorized Phase 3 after Phase 2 validation passed.

## Done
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
1. Owner playtest the fixed 13 m placement and partial-chaos behavior on a phone; confirm whether the Phase 3 loop is fun and runs at the target frame rate.
2. Address playtest feedback before proceeding to Phase 4.
3. Implement and run the headless bot harness before making balance claims against GDD §16.

## Known Issues
- Vitest intermittently failed every file with `TypeError: Cannot read properties of undefined (reading 'config')` while `npm run dev` was reloading edits at the same time; four consecutive reruns then passed. Re-run before treating it as a code failure.
- Key revive, double-coins ad, and saving run results (best score, lifetime busts) are Phase 5 meta and not wired yet.

## Blockers / Open Questions
- Phase 3 gate is pending owner playtest/sign-off.
- Full GDD §16 balance validation remains blocked because the headless bot simulation command is still a placeholder; this Tier 1 fix has focused unit-test evidence only.

## Handoff Command
```bash
npm run check && npm run e2e
```
