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
