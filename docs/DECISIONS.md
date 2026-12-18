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

