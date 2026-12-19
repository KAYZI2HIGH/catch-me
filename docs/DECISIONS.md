# Catch Me — Decisions Log

Format: GDD section 21.

## 2026-12-16 — Fixed Obstacle Deployment and Partial-Chaos Placement
Context: The owner reported that obstacles placed at close distances were not detected in time and requested placements with any remaining chaos to remain effective.
Decision: Deploy obstacles at a fixed 13 m ahead of the Runner, independent of tap y. Allow placement whenever chaos is positive; consume the lesser of remaining chaos and the obstacle's listed cost. An obstacle that collides continues to apply its configured effect.
Impact: GDD §7.5, §16; `src/core/tuning.ts`, placement input and simulation.
Approved by: owner

## 2026-12-16 — Pin Phaser 4.3.0
Context: Setup step requires checking the latest stable release of Phaser on npm, pinning an exact version (no `^`), and recording it here (`AGENTS.md` §2.2). The Vite template initially listed `4.0.0`, while npm `latest` is `4.3.0`.
Decision: Pin `phaser` to exact `4.3.0` in `package.json` and install the matching Phaser `v4.3.0` agent skills into `.agents/skills/`.
Impact: `package.json`, `.agents/skills/`, `AGENTS.md` §2.2 & §3.
Approved by: owner

## 2026-12-16 — GDD Section 20 Open Defaults Accepted
Context: GDD Section 20 lists open owner decisions (character names, theme, v1.1 daily features timing, low-end test device) with defaults if not overridden.
Decision: Keep all GDD Section 20 defaults: working names **Pip** and **Chef Bruno**, raccoon thief and baker theme, daily features (v1.1) after first submission, and any available 2 GB Android phone for low-end testing.
Impact: GDD Section 20.
Approved by: owner

## 2026-12-16 — Phase 0 and Phase 1 Gates Signed Off
Context: Phase 0 setup verification (`npm run check`, `npm run e2e` on `390x844` portrait viewport) and Phase 1 GDD/AGENTS review completed.
Decision: Sign off Phase 0 Setup and Phase 1 Design gates and proceed to Phase 2 Architecture.
Impact: `docs/PROGRESS.md`, Phase 2 Architecture kickoff.
Approved by: owner

## 2026-12-16 — Phase 2 Manifest Approved and Phase 3 Authorized
Context: Phase 2 was awaiting owner approval of the asset manifest and green validation. The owner approved the manifest and authorized Phase 3 after those blockers were cleared.
Decision: Approve `docs/ASSETS.md`; proceed to Phase 3 after Phase 2 checks pass.
Impact: `docs/ASSETS.md`, `docs/PROGRESS.md`, Phase 3 Vertical Slice.
Approved by: owner

## 2026-12-16 — Increase Tier 1 Lookahead for Lane-Switch Feasibility
Context: At 8 m/s, Tier 1's 6 m lookahead, 0.55 s reaction, 0.1 s decision interval, and 0.25 s lane switch did not leave enough time to avoid a barrier.
Decision: Increase Tier 1 lookahead to 8 m so the runner can complete a lane switch after reacting while retaining the existing reaction and mistake rate.
Impact: `src/core/tuning.ts`, GDD §7.9 starting-value tuning.
Approved by: agent (tuning only)


## 2026-12-18 — Phase 3 Gate Signed Off, Phase 4 Authorized
Context: The Phase 3 vertical slice (barrier only, Tier 1–2 AI, gap, heat ramp, bust, escape, scoring, box art, stub ads) was committed as `62d35c6` with `npm run check` and the mobile e2e smoke test green. The owner played it.
Decision: Sign off the Phase 3 Vertical Slice gate and proceed to Phase 4 AI and Balance, starting with asset batch A (style test).
Impact: `docs/PROGRESS.md`, `docs/asset-requests/batch-A.md`, Phase 4 kickoff.
Approved by: owner

## 2026-12-18 — Design Handoff Import Decisions
Context: Visual design was produced separately in Claude Design from the GDD's numbers. `docs/DESIGN-IMPORT.md` reconciles GDD, as-built code and the design handoff and listed 11 open decisions.
Decision:
1. Keep the fixed 13 m drop marker at y 120; the design's 4–13 m drop band is not used.
2. Tray y 790–870 with 80 px slots, selected slot rises 10 px; placement tap-blocks follow (GDD §10.2).
3. First tutorial prompt is "Tap the road to drop." (GDD §10.4; the old line broke the 6-word limit).
4. Add go green `#6CC551` and chaos purple `#9B6BDF` to the palette (GDD §13). Retire the code-only `UI_CARD` `#262844`; the design uses road `#3A3F5C` for inner cards.
5. Bundle Titan One and Figtree (600, 700) locally as woff2 subsets of the used characters, OFL texts shipped and logged in `LICENSES.md`; nothing loaded from the web. Titan One's subset is renamed "Catch Me Display" for its Reserved Font Name.
6. Biomes stay at 1,000 m each.
7. Thief run cycle: 8 fps at base speed, scaling with Runner speed to 12 fps at max; slip shown as a 720° spin (GDD §13.0.1).
8. Dog bark plays at 3 m as a cosmetic tell; the core spook stays at 2 m (Phase 4).
9. `thief_head_back` is not integrated.
10. Keep manifest keys; map design names in `assets/design-handoff-map.json`; adopt design frame sizes and anchors in `docs/ASSETS.md`.
11. Integrate the batch A subset only. Broken states for van, scooter and barrel are not integrated.
All ⚠️ rows in `DESIGN-IMPORT.md` are accepted as mechanical work: HUD geometry, hold-slot tap zone, chaser arrow moved into the tray band (its own tap zone removed), depth sub-layers, chaos bar. Heat meter: 5 pips fill orange, from heat 6 they recolour gold from the left, with a small heat number.
Impact: GDD §10.2, §10.4, §13, §13.0.1; `src/view/keys.ts`, `src/view/ui/*`, `src/view/placement.ts`, `public/fonts/`, `LICENSES.md`, `docs/ASSETS.md`.
Approved by: owner

## 2026-12-18 — Batch A Art Approved; Hold-Slot Overlap Accepted
Context: Batch A (Pip run, lean, jump, stumble; barrier; Downtown road) was integrated from the design handoff and shown in game with a contact sheet and captures. In lane 2 the thief's frame overlaps the hold slot.
Decision: Batch A art approved; manifest status `final`. The hold slot stays at centre (484, 700); the lane-2 overlap is accepted as seen in game.
Impact: `docs/ASSETS.md`, `docs/asset-requests/batch-A.md`. Open: `docs/STYLE.md` approval and confirmation of the design tool's commercial-use terms.
Approved by: owner

## 2026-12-18 — Phase 4 Plan Approved; Sound Effects as WAV
Context: The Phase 4 plan (`docs/PROGRESS.md`) was posted for approval. No OGG/MP3 encoder is installed, and adding one would be a new dependency.
Decision: Phase 4 plan approved. Procedural sound effects ship as WAV files, each under 50 KB. Music (batch G) stays OGG.
Impact: AGENTS.md §10 (audio line), GDD §14, `docs/ASSETS.md` batch B rows.
Approved by: owner

## 2026-12-18 — Obstacle Rules Clarified (GDD §7.8)
Context: GDD §7.8 left four obstacle rules open; the owner chose each.
Decision:
1. Van covers the tapped lane plus the neighbour closest to the Runner's lane at placement; if the tapped lane is the Runner's centre lane, the seeded RNG picks the side.
2. Dog lands at the drop point and moves sideways toward the Runner's lane at 10 m/s, staying at that road position; within 2 m it spooks him (unchanged).
3. Scooter crosses at the drop point, fixed on the road.
4. An oil slip counts as a stumble: it drops coins, counts for stumble missions, and the oil dries.
Impact: GDD §7.8; `src/core/obstacles/`, `src/core/sim.ts`, `src/core/ai/runnerAi.ts`.
Approved by: owner

## 2026-12-18 — Runner AI Details for Tiers 3–5 (GDD §7.9)
Context: Phase 4 step 4. GDD §7.9 names the brake and tier 5 memory but not how the AI uses them. Agent choices within the GDD rules, for owner review.
Decision:
1. Brake is an option only when the nearest threat in his lane is a scooter and he is not already braking. He takes it when braking (×0.5 for 0.5 s) makes his lane clear of that scooter by the time he arrives; on a tie with a free lane switch, the switch wins (braking costs gap).
2. Rule 4 is now literal: when every option leads to a hit, jump if the nearest threat is low and jump is ready, otherwise take the hit with the shortest stun (oil counts its 0.8 s slip).
3. Tier 5 memory holds the last 3 tapped lanes (kept across busts). Each entry makes that lane score 0.15 s less safe (`AI_PATTERN_PENALTY_S`, a new tuning value). Safe lanes are capped at the lookahead horizon so the penalty can split them.
4. The AI tier cap default rises from 2 (vertical slice) to 5, so heat 12+ reaches tier 5.
Impact: `src/core/ai/runnerAi.ts`, `src/core/sim.ts`, `src/core/placement.ts`, `src/core/tuning.ts`. Tuning is revisited in step 7 against GDD §16.
Approved by: owner, 2026-12-19 (Phase 4 sign-off)

## 2026-12-18 — Crates, Power-ups and Hidden Assist Details (GDD §7.10, §7.11, §7.13, §8)
Context: Phase 4 step 5. Agent choices where the GDD is silent, for owner review.
Decision:
1. A crate drops on the road where the stumble happened and is collected by the Chaser like coins. The 20 s minimum counts from the last crate drop.
2. Tapping the hold slot while another power-up is running does nothing (they do not stack); the held one stays. Taps during the countdown are ignored too.
3. Chaos Surge refills chaos to the current maximum (100 without upgrades).
4. Score is accrued step by step (distance points × M at that moment, bust points × M at the bust), so Double Score doubles only what is earned while it runs. Without Double Score this equals the §8 formula exactly.
5. Radar's lane is the lane the Runner's latest decision aims for (`runner.intentLane`); the arrow itself is view work in step 8.
6. The short-run streak for the hidden assist is updated when the player leaves Game Over (after any revive). Power-up duration upgrades and Safety Net arrive with the Phase 5 meta work.
Impact: `src/core/powerups.ts`, `src/core/contacts.ts`, `src/core/assist.ts`, `src/core/loot.ts`, `src/core/scoring.ts`, `src/core/sim.ts`, `src/view/scenes/Game.ts`, `src/view/scenes/GameOver.ts`.
Approved by: owner, 2026-12-19 (Phase 4 sign-off)

## 2026-12-18 — Balance Harness and Bot Definitions (GDD §16)
Context: Phase 4 step 6. GDD §16 describes the four bots in one line each; these are the agent's concrete readings, for owner review.
Decision:
1. `npm run sim` bundles `src/sim-cli/run.ts` with Vite's SSR build (no new dependency) and runs it in Node. Default: all bots, 2,000 runs each, seeds from 1. Reports go to `docs/reports/sim-<bot>-<runs>runs-seed<seed>.md/.json`; per-run rows only with `--per-run` (every run is reproducible from its seed).
2. Runs use all obstacles, multiplier 1, no tutorial, AI tier cap 5, no revive or Safety Net, and end at the first escape (30 min safety cap).
3. Bots tap at most every 0.25 s (RandomBot, NoviceBot) or 0.15 s (TrapperBot), a human pace. All but NullBot activate a held power-up as soon as they get one.
4. NoviceBot uses the cheapest unlocked obstacle only (oil), in the Runner's lane, whenever it is off cooldown.
5. TrapperBot alternates two patterns (65% pincer, 35% herding) and waits until it can afford the whole pattern. Pincer: barrier in his lane, oil in one neighbour, wait up to 2 s for him to commit to the open lane, then close it with a barrel (else barrier, else van). Herding: dog on one side, then a barrier on the other, so the spook pushes him into it.
Impact: `scripts/sim.mjs`, `src/sim-cli/`, `tests/unit/simHarness.test.ts`. Baseline: `docs/reports/sim-all-2000runs-seed1.md`.
Approved by: owner, 2026-12-19 (Phase 4 sign-off)

## 2026-12-18 — Full-Cost Placement and Slip Protection (GDD §7.5, §7.8)
Context: Phase 4 step 6 baseline sim: RandomBot (median heat 12) beat TrapperBot (heat 4) because any chaos above zero bought any obstacle, and NoviceBot chained oil slips (200 per run) because oil recharges faster than a slip ends.
Decision:
1. A placement needs the obstacle's full listed cost; with less chaos the tap is rejected (`placeRejected: chaos`).
2. A slip ends with the 0.6 s post-stumble immunity, and oil hit while already slipping has no effect.
Impact: GDD §7.5 and §7.8 updated; `src/core/placement.ts`, `src/core/runner.ts`, `src/core/collision.ts`.
Approved by: owner, 2026-12-18

## 2026-12-18 — Phase 4 Tuning Pass 1 (GDD §16)
Context: step 7. Baseline after the full-cost and slip rules: RandomBot met its targets; TrapperBot reached median heat 4 (target 10–16). At heat 10+ the gap grows 4.5 m/s, and the GDD §7.6 stumble (×0.30 for 1.0 s, 0.4 s ramp, 0.6 s immunity) gains only about 1 m net per 2 s stumble cycle even with perfect play.
Decision (tuning within the §16 levers: reaction, stun durations, ramp, gaps):
| Value | GDD / before | Now |
|---|---|---|
| Stumble speed factor (§7.6) | ×0.30 | ×0.20 |
| Barrier stun (§7.8) | 1.0 s | 1.2 s |
| Barrel stun (§7.8) | 1.2 s | 1.4 s |
| Gap after a bust (§7.2) | 14 m | 15 m |
| Tier 3 / 4 / 5 reaction (§7.9) | 0.35 / 0.28 / 0.22 s | 0.40 / 0.38 / 0.34 s |
Harness: TrapperBot's pincer now blocks his lane with a barrel (he cannot jump it) and closes with a barrier; with a jumpable barrier the tier 2 AI jumped out of most pincers. `npm run sim -- --set PATH=value` runs tuning experiments without editing `tuning.ts`.
Result (2,000 runs per bot, seeds 1–2000, `docs/reports/sim-all-2000runs-seed1.md`): NullBot 2/2, RandomBot 2/2 (median 66 s, heat 1), TrapperBot 9/12 (median 182 s, heat 12; bust times met in every band), NoviceBot 0/2 (median 51 s, heat 0).
Open: escape chance by band does not match §16 because §7.4 tiers (6–8, 9–11, 12+) do not line up with the §16 bands (6–9, 10–14, 15+); NoviceBot cannot beat a dodging AI by targeting only his lane. Both raised with the owner.
Impact: `src/core/tuning.ts`, `src/sim-cli/`. GDD tables §7.2, §7.6, §7.8, §7.9 to be updated once the owner approves these values.
Approved by: owner, 2026-12-19 (Phase 4 sign-off)

## 2026-12-18 — AI Tiers Aligned With §16 Bands; NoviceBot Revised; Tuning Pass 2
Context: tuning pass 1 left TrapperBot escape chances out of range because the §7.4 tiers (6–8, 9–11, 12+) did not match the §16 bands, and NoviceBot could not beat a dodging AI. Owner chose the recommended options.
Decision:
1. AI tiers start at heat 0, 3, 6, 10 and 15 (`AI_TIER_MIN_HEAT`), matching the §16 bands. GDD §7.4 updated.
2. NoviceBot uses barrier (oil when the barrier is not ready) in the lane the Runner is heading for. GDD §16 updated.
3. Bots' placement check now uses the full cost (it still used the old any-chaos rule).
4. Tuning pass 2: tier 1 / 2 reaction 0.60 / 0.52 s; tier 3 / 4 / 5 lookahead 11.2 / 11 / 11.2 m; tier 5 reaction 0.34 s. With pass 1 (stumble ×0.20, barrier 1.2 s, barrel 1.4 s, post-bust gap 15 m, tier 3 / 4 reaction 0.40 / 0.38 s) the GDD tables §7.2, §7.3, §7.4, §7.6, §7.8 and §7.9 now match `tuning.ts`. Tier 1's lookahead in the GDD now shows the 8 m set in Phase 3.
Notes: AI decisions run at 10 Hz, so reaction acts in 0.1 s steps (0.33 vs 0.34 s flips heat 15+ escapes from 40% to 23%); fine tuning used lookahead. Tier 3 sees slightly further than tier 4 (11.2 vs 11 m); tier 4 is still sharper by reaction and mistake rate.
Result: all GDD §16 targets met. 2,000 runs per bot, seeds 1–2000 (`docs/reports/sim-all-2000runs-seed1.md`), and confirmed on 1,000 fresh seeds from 50001 (`docs/reports/sim-all-1000runs-seed50001.md`). Heat 10–14 and 15+ escape chances sit near the top of their ranges (17.7% of 18%, 38.5% of 40% on the fresh seeds).
Approved by: owner (tier alignment, NoviceBot, GDD table updates), 2026-12-18

## 2026-12-18 — Phase 4 View Work (Step 8)
Context: the view had to show every Phase 4 mechanic before the gate playtest. Agent choices, for owner review.
Decision:
1. Until rank unlocks arrive (Phase 5), a run after the tutorial offers all six obstacles; the tutorial run offers the barrier only.
2. Tray: tap a slot to select it (it rises 10 px); taps on locked slots and the gaps between slots do nothing; the selection persists between runs in the session (GDD §7.5 "default: last used"). The cost pill turns red when chaos is below the cost; a cooldown overlay drains on the slot.
3. Hold slot: tap to use the held power-up; a running power-up shows a draining ring; crate pick-ups and activations show a short toast under the slot.
4. Radar: a teal arrow marks the lane his latest decision aims for (`runner.intentLane`).
5. The dog's "WOOF!" tell shows from 3 m (GDD §13.0.1); since the 3 m → 2 m window lasts only about 0.1 s at run speed, the bubble lingers 0.5 s after the spook (cosmetic only).
6. Everything except the barrier and Pip is a flat placeholder box at its manifest size until batches C and D. Brake has no pose yet; the slower run cycle shows it.
Impact: `src/view/` (placement, hudLayout, worldLayout, placeholders, ObstacleTray, HoldSlot, ObstacleLayer, ThiefView, Game).
Approved by: owner, 2026-12-19 (Phase 4 sign-off)

## 2026-12-19 — Batch B Sound Effects (GDD §14)
Context: Phase 4 step 9; owner chose WAV effects (2026-12-18).
Decision:
1. Effects are synthesised by `scripts/gen-sfx.mjs` (Node built-ins only, seeded noise, so regenerating gives identical files): 16-bit mono 22.05 kHz, peak-normalised, 3–41 KB each.
2. Triggers: drop sounds when an obstacle lands (the scooter's when it starts crossing), `scooter_horn` on its telegraph, `van_horn` 0.15 s after the van lands, `dog_bark` when a dog's 3 m tell starts, `slip` for oil and `stumble` for other hits, `ui_buzz` on a rejected placement, `crate` on pick-up, `power_up` on use, `coin` when the Chaser collects loot, `countdown_go` at the start, `heartbeat` every 0.9 s while the gap is in the red zone (≥ 20 m), `bust_jingle` and `escape_sting`. Buttons play `ui_tap`, back and menu buttons `ui_back`.
3. One global mute: player setting, platform pause, platform audio signal or an ad on screen each silence the game's sound manager.
4. `star` and `upgrade_buy` are generated now but first used on the Phase 5 results and shop screens. Music (two loops, batch G) is not part of this step.
Impact: `scripts/gen-sfx.mjs`, `assets/audio/`, `src/view/audio.ts`, `src/view/services.ts`, `src/view/scenes/*`, `src/view/ui/button.ts`.
Approved by: owner, 2026-12-19 (Phase 4 sign-off)

## 2026-12-19 — Phase 4 Review Follow-ups (docs/reports/review-phase4.md)
Context: independent reviewer pass for the Phase 4 gate: 0 blockers, 4 majors, 16 minors.
Decision (fixed by the agent):
1. M1: a busted thief's slip, spook, brake and revive slow no longer carry over to the next thief (`bust.ts`). Sims rerun: all GDD §16 targets still met (seeds 1–2000 and 50001–51000).
2. M2: the platform's audio signal is kept apart from the player's mute setting; a platform "audio on" no longer unmutes a player who muted (`services.ts`, test added).
3. M3: each run gets its own seed from the view (`Date.now()`); core stays deterministic for a given seed. Before, every run used seed 1.
4. M4: batch A art is `received` in the manifest until the owner confirms the design tool's commercial-use terms.
5. m4: the Chaser is drawn (placeholder box) when the gap is 8 m or less; m6: one whole-state spread per step removed; m7: determinism tests get a 30 s timeout and assert that busts happen; m16: rejected ads count as `unavailable` so buttons and audio never stay locked.
For owner review (rules the GDD does not state):
6. m9: the dog's forced shift can move the thief while oil has locked his own lane changes (a forced shift is not his choice). This lets Slip-lock and Herding combine.
7. m10: a revive gives the 0.6 s post-stumble immunity, so he cannot be hit the instant the run resumes.
8. m11: the trap-stumble rule (lane change within 1 s and both other lanes threatened) is rarely met (TrapperBot 0.3 per run). The Phase 5 "trap stumbles" mission needs a decision: a looser trap rule or a lower mission target.
Known, not fixed in Phase 4: m1 `Phaser.AUTO` (pre-dates Phase 4; switch to WebGL in Phase 7 with a no-WebGL message), m13 the AI can jump too early when slowed (AI change, needs a sim rerun), m12 `GameHud.ts`/`sim.ts` near 300 lines (split before adding more), m15 harness bust times include the 0.8 s hold (stated in the perf/gate report).
Approved by: owner, 2026-12-19 (Phase 4 sign-off), including items 6–8 as written; the trap-stumble choice in item 8 is still open

## 2026-12-19 — Phase 4 Gate Signed Off
Context: gate evidence in `docs/reports/gate-phase4.md`.
Decision: the owner signed off Phase 4 and approved all Phase 4 work: the tuning and rule choices logged 2026-12-18/19, `docs/STYLE.md` (style lock), and the batch B sounds (now `final`). Still open: the design tool's commercial-use terms for the batch A art (rows stay `received` until confirmed) and the trap-stumble rule for the Phase 5 mission (review m11).
Impact: Phase 5 may start.
Approved by: owner, 2026-12-19

## 2026-12-19 — Claude Design Commercial-Use Terms Checked; Phase 5 Plan Approved
Context: the owner asked the agent to check the design tool's terms online and to decide the open Phase 5 questions, accepting all recommendations.
Decision:
1. Commercial use of the owner's Claude Design art is allowed. Anthropic's live Consumer Terms (https://www.anthropic.com/legal/consumer-terms, effective 2025-10-08, covering Free, Pro and Max plans) §4: "Subject to your compliance with our Terms, we assign to you all of our right, title, and interest—if any—in Outputs." No clause restricts commercial use of Outputs (the only "non-commercial" wording covers evaluation access; §3's limits concern competing AI products and reselling the service). The Commercial Terms (Team, Enterprise, API) also give the customer ownership of Outputs. No service-specific terms name Claude Design (https://www.anthropic.com/legal/service-specific-terms, checked 2026-12-19). Caveat: the assignment is "if any" rights, so AI-assisted art may carry limited copyright protection of its own; this does not restrict our use. Batch A moves to `final`.
2. Batches C–F come from the owner's Claude Design canvas, like batch A; the agent draws only what the canvas lacks (Downtown, Harbor and Highway props, the road crate icon, the drop-zone highlight). Batch G (music) is produced by the owner with an AI music tool from the agent's prompts.
3. Trap-stumble mission (review m11): keep the trap rule; the mission's base target drops from 3 to 1 (progress persists across runs). GDD §9.2 updated.
4. The Phase 5 plan is approved: missions, rank and unlocks, economy and shop (upgrades, Score Booster, Safety Net), key revive, Missions/Shop/Results screens, intro cards, double-coins ad; batches C to G one at a time with in-game approval; a balance check with upgrades.
Approved by: owner, 2026-12-19

## 2026-12-19 — Batch C Integration Choices
Context: batch C cut from the owner's canvas (DECISIONS 2026-12-19, art source).
Decision:
1. Frames bigger than the handoff where the art would clip, anchors unchanged (centre): Chef Bruno 120 × 172 (handoff 112 × 160), thief skins 160 × 204 (slip 204 × 204, busted 220 × 236; handoff 128 × 160). The scooter frame is 144 × 92 as in the handoff (the manifest had it transposed).
2. Thief skins ("all thief states, parts swap"): every pose gets the skin's scarf, and the skin's hat on top of the pose's own head, so expressions survive. Each new thief wears the next skin: classic, cone, owl, crown.
3. Chef Bruno shows his grab pose within 1.5 m of the thief and is hidden during the bust hold, where the busted sprite shows him holding Pip. `chaser_satisfied` waits for the Phase 5 results screen.
4. Broken states: a barrier hit leaves `obs_barrier_break`, an oil slip leaves `obs_oil_dry`, each fading over 0.6 s (handoff). The van, scooter and barrel have broken drawings on the canvas but no manifest rows, so they simply vanish when hit.
5. `bg_downtown_props` needs no file: the design bakes the props into the approved Downtown tile. A new manifest row `obs_scooter_horn` pairs with the arrow.
Approved by: owner, 2026-12-19 (batch C visually approved)

## 2026-12-19 — Phase 5 Meta Rules (GDD §9)
Context: core meta reducers in `src/core/meta/` (missions, rank, economy, run setup, apply run). Agent choices where the GDD is silent, for owner review.
Decision:
1. Mission sets rotate through the GDD §9.2 pool in a fixed order (busts, distance, coins / power-ups, heat, stumbles with a type / trap stumbles, clean run, ...); set n starts at entry 3n. The "stumble with a type" mission uses an obstacle the player has already unlocked, rotating by set.
2. "In one run" missions keep the best single run; the others add up across runs. The clean-run mission counts a run's busts only if it used no Safety Net or revive.
3. One run completes at most one set; its rewards are +1 multiplier (cap 30) and +1 key. At the cap the set pays a 250-coin bundle (`MISSION_SET_MAXED_COINS`, a new tuning value: the GDD names a bundle without an amount).
4. Safety Net strength: the net as bought is strength 1 (gap reset 20 m); the upgrade can be bought twice (16 m, 12 m), so `SAFETY_NET_MAX_LEVEL` is 2 purchases. Score Booster and Safety Net are used up when a run starts with them equipped; an item not owned is ignored.
5. Applying a run also ends the tutorial and updates the hidden-assist streak (moved from the Game Over screen when the view is wired). Rank-ups report the newly unlocked obstacles for the intro card.
Approved by: owner, 2026-12-19

## 2026-12-19 — Batch D Integration Choices
Context: batch D cut from the owner's canvas (board 15) and integrated.
Decision:
1. All 32 icons on the board are cut, including 13 not in the manifest (play, score booster, multiplier, back, close, arrow, ad, check, chaos regen, chaos cap, Bruno's head, Pip's head, settings); manifest rows added. The agent drew `ui_icon_crate` (44 × 44).
2. Buttons, panels, bars, tray slots and the gap meter stay built in code from the design tokens (handoff board 22), so `ui_btn_play`, `ui_gap_bar` and `ui_chaos_bar` have no files.
3. Heat pips use the flame icon: dim (40%) when off, full when lit, on a gold disc above heat 5 (keeps the approved orange-then-gold rule).
4. The gap meter shows Bruno's head at 0 m and Pip's head at the current gap; the Radar marker is the arrow icon turned to point down.
Approved by: owner, 2026-12-19 (batch D visually approved)

## 2026-12-19 — Meta Screens and Run Flow (GDD §9, §10.1, §10.5, §11)
Context: Phase 5 screens built from the owner's canvas boards 2 to 11 (Menu, Missions, Set complete, Shop, Pre-run, Pause, Game Over, Results, New obstacle, Settings). Agent choices where the GDD and the boards leave a gap, for owner review.
Decision:
1. Prices and mission texts follow the GDD (`tuning.ts`), not the mockups (which show 300 / 500 coins and other missions).
2. Game Over: "Menu" goes through Results, with the paced interstitial on that step (GDD §11). "Run again" goes straight to the next run, so it shows no interstitial. A completed mission set shows its card first either way.
3. Double coins settles the run: the revive buttons disappear after it. It is hidden when the run earned no coins.
4. The pre-run strip appears only when the player owns a Score Booster or Safety Net; otherwise PLAY starts the run directly. Items are used up when the run starts.
5. The new-obstacle card shows at the next run start, closes by itself after 2 s (GDD §9.3) or on "Got it", and appears once per obstacle.
6. Restart and Quit from Pause bank the run so far (coins, busts, missions). The tutorial run is not banked and starts over.
7. The "stumble him with X" mission skips the dog: a dog never causes a stumble (GDD §7.8), so it could not be finished. GDD §9.2 still lists the dog in that rotation.
8. The menu logo is live text until the logo arrives with batch H.
9. Balance with every permanent upgrade (`npm run sim -- --upgraded`, 1,000 runs): TrapperBot median heat 14 (12 without), median run 213 s (200 s), no run over 12 min. Upgrades help without breaking the curve, so no tuning was changed.
Approved by: owner, 2026-12-19

## 2026-12-19 — Phase 5 Screens Approved; Batch E Integration Choices
Context: the owner approved the meta screens and every choice marked pending, then asked for batch E.
Decision:
1. "Run again" on Game Over stays without an interstitial, as built. GDD §9.2 now leaves the dog out of the "stumble with a type" rotation.
2. Biomes keep the 1,000 m length (DECISIONS 2026-12-18 #6); the board's suggested distances are not used.
3. The canvas's three gate tiles join the biomes (manifest rows added). Tiles are 24 m long, so a gate falls within 12 m of its 1,000 m mark.
4. The road is two recycled strips placed on whole pixels, so no seam shows.
5. Draw calls: Phase 5's icons had raised them from 24 to 35 per frame (batch breaks between shapes, icons and text). Boot now packs every sprite and icon into one 2048 × 2048 texture at load (`src/view/spriteSheet.ts`, no new dependency) and the tray is drawn in layers: 19 per frame (26 in phone mode, Phase 4: 28). This replaces the atlas packer that AGENTS §10 expected as a build step.
6. Frame rate under 4× CPU throttle, measured back to back on battery power: 21.8 fps now, 21.6 fps for the Phase 4 build. The 58.6 fps in `perf-phase4.md` was measured in a faster power state; both need a rerun on mains power before the Phase 5 gate.
Approved by: owner, 2026-12-19 (item 1); items 2–6 pending owner visual approval of batch E
