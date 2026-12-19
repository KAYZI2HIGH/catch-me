# Phase 4 review (AI and balance)

Reviewer: fresh session with no memory of the implementation. Date: 2026-12-19. HEAD `8a219c8` plus uncommitted perf work (`package.json`, `playwright.perf.config.ts`, `tests/perf/`); the perf work was not reviewed.
Scope: the Phase 4 commits (`716f06b` … `8a219c8`) and the whole tree checked against the AGENTS.md §13 checklist.
Not run (on instruction, because a perf measurement was using `dist/`): `npm run build`, `npm run check`, `npm run e2e`, `npm run perf`.

**Result: 0 blockers, 4 majors, 16 minors.** The balance gate evidence holds. `src/core` and `src/sim-cli` have not changed since the report was generated (`git diff --stat 71764da HEAD -- src/core src/sim-cli` is empty). I rebuilt the harness and got the same numbers, and they still meet the targets with the M1 fix applied.

## Checklist summary

| # | Check (AGENTS §13) | Result |
|---|---|---|
| 1 | Phaser 3 APIs or patterns | Pass. One minor: `Phaser.AUTO` (m1) |
| 2 | `core/` free of Phaser, DOM, SDK, `Math.random`, `Date.now`, `performance.now` | Pass (grep plus `corePurity.test.ts`) |
| 3 | Vendor SDK names only under `src/platform/` | Pass |
| 4 | Balance numbers in `tuning.ts` and matching the GDD tables | Pass. Every table value matches. Minors m2, m3 |
| 5 | UI gated by `Capabilities`; works without the SDK | Pass. Related major M2 (audio signal overrides the player's mute) |
| 6 | Cleanup on shutdown, no leaks, pooling | Pass. Minor m4 (Chaser not rendered) |
| 7 | Per-frame allocations | Pass with minors m5, m6. The immutable core is judged low risk |
| 8 | Determinism test present and meaningful | Pass with minor m7 (flaky timeout, busts not asserted) |
| 9 | Save versioned with a migration path | Pass. Minor m8 |
| 10 | Bundle size, licences, imitation | Size 1.95 MiB, licence check passes, nothing imitated. Major M4 (commercial-use terms for the batch A art still unconfirmed) |
| 11 | Ads: three `AdResult` paths, pause during ads, interstitial rules | Pass |
| 12 | Features not in the GDD, or GDD scope missing | Majors M1, M3. Minors m9, m10, m11 |
| 13 | Files over ~300 lines, `any`, unexplained `!` | Pass. No `any`, no `!`. Two files close to the limit (m12) |
| — | Core correctness against GDD §7.8–§7.13 | M1 (state carries into the next thief), m13 (AI jumps too early when slow) |
| — | Harness and report against GDD §16 | Pass: all targets met. Minors m14, m15 |

### Gate prerequisites (owner actions, not code findings)

The Phase 4 gate is "GDD §16 targets met, `docs/STYLE.md` approved". These items are still open:
- `docs/STYLE.md:3` still reads "Status: draft, awaiting owner approval".
- Batch B sound effects are awaiting the owner's listening approval (DECISIONS 2026-12-19).
- DECISIONS entries still marked "pending owner review": Runner AI details (tiers 3–5), crates/power-ups/assist, the harness bot definitions, and the Phase 4 view work (step 8).
- The commercial-use terms of the design tool are unconfirmed (M4).
- Gate evidence still to collect (PROGRESS step 10): `npm run check` and `npm run e2e`. Neither was run in this review.

## Commands run

```
$ npm run typecheck        → tsc --noEmit, no output (pass)
$ npm run lint             → eslint src tests, no output (pass)
$ npm test   (1st run, while the perf job was using the CPU)
  FAIL tests/unit/determinism.test.ts > … identical final state hashes … across 100 runs
  TestTimeoutError: Test timed out in 5000ms.
  Test Files 1 failed | 15 passed (16); Tests 1 failed | 97 passed (98)
$ npm test -- tests/unit/determinism.test.ts → 3 passed, Duration 3.58s (test body ≈ 3.3 s)
$ npm test   (2nd run)     → Test Files 16 passed (16); Tests 98 passed (98)
$ npm run licenses         → License check passed (38 asset(s) verified in LICENSES.md).
$ npm run size             → Bundle size: 1.95 MiB (2041715 bytes) [goal <= 6.00 MiB, hard cap <= 15.00 MiB]
                             (reads the existing dist/; it does not build)
$ git diff --stat 71764da HEAD -- src/core src/sim-cli   → empty (sim report still matches the code)
$ grep core for Math.random|Date.now|performance.now|phaser|window.|document.|localStorage|bridge|ytgame → none
$ grep src for bridge|ytgame|playgama outside src/platform → only the __PLATFORM__ build-flag type in src/vite-env.d.ts
$ grep src for Phaser 3 trap APIs → only `type: Phaser.AUTO` (src/main.ts:14)
$ grep src+tests for `any` / non-null `!` → none
```

Verification scripts. These compiled `src/core` and `src/sim-cli` with `tsc --module commonjs` into the scratchpad and ran them with Node. No repository file was changed.

```
bust carry-over probe (slip 0.8, reviveSlow 3, brake 0.4 at the bust):
  hold steps 48 status running heat 1 slip 0.783 reviveSlow 2.983 brake 0.383
  first step of next thief: speed 1.260 (base at heat 1 = 8.4)
leftover state at the start of the next thief, 300 seeds:
  NoviceBot: busts 1201, leftover slip/brake/spook 684 (57.0%) [slip 684]
  TrapperBot: busts 3865, leftover 13 (0.3%) [slip 1, spook 12]
2,000 seeds, current code (matches docs/reports/sim-all-2000runs-seed1.md):
  NoviceBot median run 120.5 s, median heat 5
  TrapperBot median run 199.8 s, heat 12 | 0-5: 0.0%, 8.2 s | 6-9: 4.4%, 17.2 s | 10-14: 16.5%, 15.7 s | 15+: 37.6%, 20.0 s
2,000 seeds, bust also clearing slip/spook/brake/reviveSlow (scratch patch only):
  NoviceBot median run 123.4 s, median heat 5        (still inside 90–180 s / 3–6)
  TrapperBot identical to the above
jump timing probe (barriers in all three lanes 9 m ahead):
  slow=false heat=0: jumped (barrier 2.47 m ahead at jump) stumbled=false
  slow=true  heat=0: jumped (barrier 5.33 m ahead at jump) stumbled=true
  slow=true  heat=3: jumped (barrier 5.24 m ahead at jump) stumbled=true
determinism schedule (900 ticks, 100 seeds): seeds with ≥1 bust 14/100, max heat 2
```

## Findings

### Blockers

None.

### Major

**M1. The next thief inherits the previous thief's slip, spook, brake and revive slow-down.** `src/core/bust.ts:37-48`
- **What's wrong:** At the end of the bust hold, `stepBustHold` resets stun, ramp, immunity, jump and switch. It does not reset `slipRemainingS`, `spookRemainingS`, `brakeRemainingS` or `reviveSlowRemainingS`. Runner timers do not tick during the 0.8 s hold, so all of these carry over in full to the new thief.
- **Evidence:** In the probe, the new thief at heat 1 ran at 1.26 m/s instead of 8.4 m/s (×0.6 slip × 0.5 brake × 0.5 revive). He also could not act, because the slip blocks AI decisions. In real bot runs, 57% of NoviceBot busts hand a leftover slip to the next thief.
- **Why it matters:** GDD §7.3 describes a new thief entering at a 15 m gap. Inheriting a slip, or the 4 s revive slow-down, is a hidden rule that hands the player free gap. The NoviceBot acceptance numbers were tuned with this bug in place.
- **Impact on the gate:** I re-ran 2,000 seeds with the fix (scratch copy only). NoviceBot moves from 120.5 s to 123.4 s with median heat unchanged at 5, and TrapperBot is unchanged. All §16 targets still pass, so this is not a gate blocker.
- **Fix:** Reset all four timers in `bust.ts`, and also `switchCooldownS` and `jumpCooldownS` so the new thief starts fresh. Add a unit test. Re-run `npm run sim` and replace the reports.

**M2. The platform's audio signal overrides the player's own mute.** `src/view/services.ts:221-224`
- **What's wrong:** `onAudioEnabledChange` writes `audioMuted = !enabled`, the same variable the Menu sound toggle uses (`Menu.ts:75`). Suppose the player mutes the game, then the platform sends audio-enabled `true` (Playgama sends this on visibility changes). The game unmutes against the player's choice, and the Menu toggle then shows the wrong state.
- **Why it matters:** DECISIONS 2026-12-19 #3 and PROGRESS describe mute as "player mute OR platform pause OR platform audio off OR ad". The code implements something else. AGENTS §9.1 requires respecting the platform signal without discarding the player setting. `tests/unit/audio.test.ts:39-49` never covers player-muted followed by platform-enabled.
- **Fix:** Keep a separate `platformAudioOff` flag. `applyMute` becomes `audioMuted || platformAudioOff || platformPaused || adShowing`. Add the missing test case.

**M3. Every run uses seed 1.** `src/view/scenes/Game.ts:91`
- **What's wrong:** The seed is `1 + save.lifetimeBusts`, and nothing writes `lifetimeBusts` (grep finds it only in `save.ts` and here; run results are saved in Phase 5). So every run's RNG stream starts from the same state. That stream drives the van side, the centre-lane scooter side, AI mistake and jump rolls, crate drops and power-up types.
- **Why it matters:** The intent in AGENTS §6.2 is one seeded generator per run. With a fixed seed, players who repeat an opening get the same AI mistakes and crate outcomes, which makes the AI exploitable and the runs samey. The gate playtest runs on this. Even after Phase 5, every 0-bust run would repeat the seed.
- **Fix:** The view should pick a fresh seed per run, e.g. from `Date.now()` or a counter kept in the save. Wall-clock time is allowed outside `core/`. The seed stays recorded in `RunSummary` for reproduction.

**M4. The batch A art is marked `final`, but its licence is still "Pending owner confirmation".** `LICENSES.md` (the 9 `assets/svg/*` rows), `docs/ASSETS.md` (6 `final` rows)
- **What's wrong:** AGENTS §10 requires confirming that an AI tool's terms allow commercial use. `npm run licenses` passes because it only checks that an entry exists, not its content.
- **Why it matters:** It does not block the Phase 4 gate, but it blocks the Phase 5 gate ("licenses clean") and submission.
- **Fix:** The owner confirms the terms (with a screenshot if required). Optionally, make `check-licenses.mjs` fail on "Pending" entries for assets marked `final`.

### Minor

**m1. `src/main.ts:14` uses `type: Phaser.AUTO`.** AUTO falls back to the deprecated Canvas renderer (AGENTS §3: target WebGL). Use `Phaser.WEBGL`, and decide what should happen when WebGL is missing. Pre-dates Phase 4.

**m2. A few rule numbers are hard-coded in core.**
- `src/core/powerups.ts:25` and `:40`: the ×2 factors for Double Score and Chaos Surge.
- `src/core/loot.ts:26`: `VISIBLE_BEHIND_M * 4` as the loot cull distance.

The ×2 factors are written as "doubles" in the GDD, so the risk is low. Move them to `tuning.ts` (`DOUBLE_SCORE_FACTOR`, `CHAOS_SURGE_REGEN_FACTOR`, `LOOT_CULL_BEHIND_M`) to keep AGENTS §2.7 literal.

**m3. Unused or unenforced tuning values.**
- `AI_TICK_HZ` (`tuning.ts:90`) is unused and duplicates `AI_DECISION_INTERVAL_S`.
- `AI_MIN_REACTION_S` (`tuning.ts:96`) is enforced nowhere. GDD §7.9 says "Reaction below 0.20 s is forbidden".

Add a unit test asserting every `AI_TIERS[i].reactionS >= AI_MIN_REACTION_S`, and drop `AI_TICK_HZ`.

**m4. The Chaser (Chef Bruno) is not drawn at all.** `src/view/scenes/Game.ts` has no chaser object, and `ASSET_KEYS.CHASER_RUN_01` (`keys.ts:24`) is unused. GDD §7.1 says she is visible when gap ≤ 8 m, and AGENTS §10.1.2 asks for a placeholder box at final size until her batch. Loot pickup and the bust are invisible as a result. Add a pooled placeholder box at `worldY(-gapM)` shown when gap ≤ 8 m. Pre-dates Phase 4. (The juice items in GDD §10.3 — hit-stop, shake, particles — are also absent. They are probably later scope but are not tracked in PROGRESS.)

**m5. Per-frame allocations in the view.**
- `ObstacleLayer.ts:124` calls `box.rect.setSize(...)` for every visible box every frame.
- `ObstacleLayer.ts:85/88` does the same for every loot piece.

In Phaser 4.3.0, `Rectangle.setSize → updateData` builds a new `pathData` array (`node_modules/phaser/src/gameobjects/shape/rectangle/Rectangle.js:172`). Text `setText` is fine: it returns early when the text is unchanged (`Text.js:653`). Fix: remember the last type or size per pooled item and skip `setSize` and `setFillStyle` when nothing changed. Also `Game.ts:149` sets `this.pendingCommands = []` on every step; use `length = 0` after the step instead (core does not keep the array).

**m6. Core sim allocations, judged rather than flagged blindly.** `step()` is immutable by design. It allocates about 15–25 short-lived objects per step: a state spread of about 45 fields, several runner spreads, a new obstacle array from `updatePerception`, and copies of the cooldown, loot, stumble and lane arrays. That is roughly 1–1.5k objects per second at 60 Hz. Young-generation GC handles this pattern well, and it buys determinism and testability, so I do not consider it a real risk unless the pending perf report shows GC pauses. One allocation is pure waste: `sim.ts:230` `effectiveMultiplier({ ...state, ...power })` spreads the whole state every step just to read two fields. Pass `{ activePowerUp: power.activePowerUp, multiplier: state.multiplier }` instead, or pass the two values.

**m7. The determinism test is flaky and partly toothless.** `tests/unit/determinism.test.ts`
- **Flaky:** The 100-run test body takes about 3.3 s alone against Vitest's 5 s default timeout. It timed out in one of my two full `npm test` runs while the perf job was loading the CPU. That can turn `npm run check` red at random. Fix: give the test an explicit timeout (e.g. 30 s) or fewer ticks.
- **Toothless:** GDD §16 says the test must cover heat. The schedule does produce busts (14/100 seeds, max heat 2), but nothing asserts it, so a schedule change could silently drop heat coverage. Assert at least one bust.
- **Improvement:** Pin one golden hash so cross-version regressions are caught, not only same-process repeats.

**m8. `save.ts:158-160` does not validate `seenObstacles` entries.** Any string passes as an `ObstacleType`. Filter against the known types. Otherwise migration is sound: `SAVE_VERSION` exists, `migrateSave` clamps every field, and `save.test.ts` covers old data. There is no per-version step chain yet; add one when v2 arrives.

**m9. The dog's forced shift overrides the oil lane lock.** `src/core/contacts.ts:60-65` lets the spook switch lanes during a slip. GDD §7.8 says oil locks lane changes "for the duration". The comment explains the choice, but it is not in DECISIONS. Log it for the owner, since it decides whether Slip-lock plus Herding combine.

**m10. A revive grants 0.6 s immunity.** `src/core/revive.ts:21` does this, but GDD §7.12 does not list it. Log it or remove it.

**m11. Trap stumbles are almost unreachable by the pincer at low heat.** The trap window is `TRAP_STUMBLE_WINDOW_S` = 1.0 s (`tuning.ts:75`, used at `collision.ts:75`).
- **The geometry:** A closer placed the moment he commits sits 13 m ahead. He reaches it about `12.5 / v − 0.25` s after his lane change ends. That is ≤ 1.0 s only when v ≥ 10 m/s, which means heat ≥ 5.
- **Evidence:** TrapperBot averages 0.4 trap stumbles per run against 68 stumbles per run (sim report).
- **Why it matters:** The Phase 5 mission "Make N trap stumbles [3]" (GDD §9.2) may be very hard for real players. A trap is still possible by placing the closer before he commits, so this is a risk to check, not a proven defect.
- **Suggestion:** Raise it with the owner before the missions are tuned. Options include widening the window or measuring it from the start of the switch.

**m12. Two files are close to the ~300-line limit.** `src/view/ui/GameHud.ts` is 297 lines and `src/core/sim.ts` is 290. Split before adding more, e.g. move the gap meter or vignette out of `GameHud`, and move the crate payout loop in `sim.ts` (`:201-212`) into `loot.ts` or `powerups.ts`.

**m13. The AI jumps too early when he is slow.** `src/core/ai/runnerAi.ts:178-185`
- **What's wrong:** When every lane is threatened, he jumps as soon as the nearest threat is low, whatever its time-to-hit. At normal speed, the reaction delay means the jump comes 2.4–2.5 m before the obstacle and works. When he is slowed (revive ×0.5, stumble ramp, brake), he jumps about 5.3 m early, lands before the obstacle and stumbles anyway (probe above). The 1.2 s jump cooldown then blocks a retry.
- **Fix:** Jump only when `current.timeToHitS <= AI_JUMP_AIRTIME_S` (minus a small margin). Otherwise stay and re-decide on the next 10 Hz tick. This will change balance a little, so re-run the sim.

**m14. Stale comments and docs.**
- `src/core/obstacles/barrier.ts:3` says "Stumble 1.0 s"; it is now 1.2 s.
- `src/core/obstacles/barrel.ts:4` says "Stumble 1.2 s"; it is now 1.4 s.
- `src/core/placement.ts:42` says "consumes up to the listed cost"; placement now takes the full cost.
- `src/sim-cli/bots/trapperBot.ts:143` says "tall or medium, so he cannot jump it", but `CLOSERS` starts with `barrier` (low). The code matches DECISIONS tuning pass 1; the comment does not.
- `docs/GDD.md:420` (§13.0.1) says "standard stumble is 1.0 s".
- The `docs/PROGRESS.md` "Blockers" section still says the sim harness is a placeholder.

**m15. Harness bust times include the 0.8 s bust hold.** `src/sim-cli/harness.ts:51-56` measures from the end of one hold to the end of the next, so each "time per bust" includes the hold. It is consistent across bands and all medians clear their minimums by at least 0.2 s (heat 0–5: 8.2 s against a minimum of 8 s), so there is no pass/fail impact today. Heat 0–5 would drop to about 7.4 s if the hold were excluded. State the convention in the report header, or record the attempt start at the `busted` event minus the hold.

**m16. Rewarded and interstitial `.then` handlers have no `.catch`.** `src/view/scenes/GameOver.ts:81, 109`. If an adapter ever rejects, `adShowing` and `services.setAdShowing(true)` stick: the buttons stay dead and the audio stays muted. Today's adapters never reject, but the Phase 6 Bridge adapter might. Add `.catch(() => 'unavailable')`, or guarantee non-rejection in the `PlatformAdapter` contract and test it.

## Notes on items checked and found fine

- **Phaser 4:**
  - No trap-table APIs (pipelines, `Geom.Point`, `Struct`, `setTintFill`, `PI2`, `GenerateTexture`, `Mesh`, `RenderTexture`).
  - `load.font`, `killTweensOf`, `tileSprite`, `triangle` and `anims.timeScale` exist in `node_modules/phaser/types/phaser.d.ts`, and typecheck passes.
- **Tuning against the GDD:** Every value in the tables in §7.2, §7.3, §7.4 (tier thresholds 0/3/6/10/15), §7.5, §7.6, §7.8 (costs, cooldowns, stuns, speeds, ranks), §7.9 (reactions, lookaheads, mistake rates, jump rate, action timings), §7.10, §7.11 (weights 20/30/30/20, durations 15/8/6/8, sprint ×1.4) and §7.13 matches `tuning.ts`.
- **Cleanup:**
  - `Game` removes its scene-level pointer listener on SHUTDOWN.
  - Game objects, tweens and the `delayedCall` die with the scene.
  - `anims.create` is guarded.
  - Obstacles, boxes, warnings, barks and loot are pooled (`ObjectPool`) and redrawn from the snapshot.
- **Ads:**
  - Revive is hidden when `rewardedAds` is false or already used.
  - `completed` resumes through the core `revive` command; `skipped` keeps the button; `unavailable` hides it.
  - Every interstitial result continues to Results.
  - Pacing is ≥ 60 s run, ≥ 90 s cooldown, and never on the first tutorial run (`services.ts:266-277`, `interstitialPacing.test.ts`).
  - Ads only show on Game Over, so the sim is never running during an ad, and audio is muted through `setAdShowing`. Platform pause stops `Game.update`.
- **Harness:**
  - ≥ 2,000 runs per bot with fixed seeds and all obstacles unlocked.
  - Bots use the full-cost rule.
  - All 16 checks pass in `docs/reports/sim-all-2000runs-seed1.md`, confirmed on seeds 50001+.
  - I reproduced NoviceBot and TrapperBot exactly from a fresh compile.
- **Imitation:** Nothing named after or copied from another game. Assets are owner-supplied design art (batch A) or procedurally generated WAVs (batch B), all listed in `LICENSES.md`.
