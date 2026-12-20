# AGENTS.md — Catch Me

Instructions for the AI coding agent working in this repository. Read this file and `docs/GDD.md` fully before touching code. Re-read the relevant section before each task.

**Precedence:** `docs/GDD.md` = what the game is. This file = how it is built. If they conflict, or the GDD is ambiguous, **stop and ask the owner**. Do not invent mechanics.

---

## 1. Project snapshot

- Game: *Catch Me*, an endless reverse runner. The player drops obstacles to trap an AI Runner. A run ends when a thief escapes. Difficulty rises with "heat" (busts so far).
- Target: HTML5, portrait, mobile-first. **First publisher: Playgama** (Playgama Bridge SDK). More publishers will follow, so the platform layer must stay swappable.
- Stack: **Phaser 4**, TypeScript (strict), Vite, Vitest, Playwright.
- Design reference: the structure of Subway Surfers (see GDD section 3). Copy systems only. **Never** use its names, characters, art, UI trade dress, music or wording.
- The owner plans, the agent executes. The owner is a TypeScript/React developer: explain only what is surprising, and prefer clean code over long commentary.

## 2. Non-negotiables

1. **Phaser 4 only.** Never write Phaser 3 code or copy Phaser 3 tutorials. See section 3.
2. **Pin the Phaser version** at setup: check the current stable release on npm, install that exact version (no `^`), and record it in `docs/DECISIONS.md`. Never upgrade without owner approval.
3. **`src/core/` has zero Phaser, DOM or vendor-SDK imports.** All game and meta logic lives there and is deterministic.
4. **No `Math.random()`, `Date.now()` or `performance.now()` in `core/`.** Use the seeded RNG and the simulation clock. Wall-clock time (daily resets, v1.1) is passed in as a parameter by the caller.
5. **All platform features go through `PlatformAdapter`.** Vendor SDK objects (`bridge`, `ytgame`, or any other) are referenced **only inside `src/platform/`**. Never guess SDK method names: read the vendor documentation first.
6. **No network requests at runtime and no external assets**, with one exception: the publisher's SDK script that the publisher requires, loaded only by code in `src/platform/`. No analytics SDKs, external fonts or CDN assets.
7. **All balance numbers live in `src/core/tuning.ts`** and mirror the GDD tables. No magic numbers elsewhere.
8. **Nothing is "done" without evidence** (section 11). Paste command output in your report.
9. **Never mark a phase gate passed yourself.** The owner signs off the gates in section 12.
10. **No new dependencies** without asking. Allowed up front: `phaser`, `typescript`, `vite`, `vitest`, `@playwright/test`, `eslint`, `prettier`, `svgo`, and a texture-atlas packer (propose it first).
11. **No IAP, no real-money features, no other publisher SDKs** until the owner says so.

## 3. Phaser 4 rules

Your training data contains far more Phaser 3 than Phaser 4. Treat memory of the Phaser API as untrusted.

**Setup step 0:** install the official agent skills (`npx skills add phaser.io`, or pin a release with `npx skills add https://phaser.io/skills/v<version>`), restart the agent, and load the relevant skill before writing code in that area (scenes, tweens, input, audio, scale, textures, etc.). If skills are unavailable, use the official docs and examples for the pinned version, and say so in your report.

**Known Phaser 3 traps (do not use):**

| Phaser 3 habit | Phaser 4 reality |
|---|---|
| Custom WebGL pipelines | Replaced by render nodes. Do not write pipelines |
| Canvas renderer | Deprecated. Target WebGL |
| `Phaser.Geom.Point` | Use `Phaser.Math.Vector2` |
| `Phaser.Struct.Set` / `Map` | Use native `Set` / `Map` |
| `setTintFill()` | `setTintMode(Phaser.TintModes.FILL)` |
| `Math.PI2` | `Math.TAU` |
| `Create.GenerateTexture`, `Mesh`, `Plane`, `Camera3D`, `Layer3D` | Removed |
| `DynamicTexture` / `RenderTexture` drawing | Needs an explicit `render()` call |
| `roundPixels` default | Now `false` |

Rule: when you are not sure an API exists in the pinned version, check the installed type definitions (`node_modules/phaser/types`) or the official examples before using it. Do not guess.

## 4. Repository layout

```
/
├─ AGENTS.md
├─ LICENSES.md                # every asset: file, source, license, commercial use OK
├─ docs/
│  ├─ GDD.md
│  ├─ DECISIONS.md            # decision log (format in GDD section 21)
│  ├─ PROGRESS.md             # current phase, task list, blockers, handoff notes
│  ├─ ASSETS.md               # asset manifest (every asset, size, method, batch, status)
│  ├─ STYLE.md                # approved style block and reference images (created in batch A)
│  ├─ asset-requests/         # one request file per asset batch, for the owner
│  └─ reports/                # sim reports, reviewer reports, perf reports
├─ src/
│  ├─ core/                   # pure TS, deterministic, no Phaser/DOM/SDK
│  │  ├─ tuning.ts            # ALL balance numbers
│  │  ├─ rng.ts               # seeded RNG
│  │  ├─ sim.ts               # step(state, commands, dt) → StepResult
│  │  ├─ state.ts             # SimState, Command, SimEvent, RunSummary
│  │  ├─ heat.ts              # heat → speed, AI tier
│  │  ├─ ai/                  # Runner brain and tiers
│  │  ├─ obstacles/           # one file per obstacle behaviour
│  │  ├─ loot.ts              # loot drops, crates
│  │  ├─ powerups.ts          # 4 in-run power-ups
│  │  ├─ scoring.ts           # score and multiplier
│  │  ├─ meta/
│  │  │  ├─ save.ts           # SaveData type, version, migrations
│  │  │  ├─ missions.ts       # mission sets and progress reducer
│  │  │  ├─ rank.ts           # rank and unlocks
│  │  │  ├─ economy.ts        # coins, keys, upgrades, shop, revive pricing
│  │  │  └─ applyRun.ts       # applyRunResult(save, RunSummary) → save
│  ├─ view/                   # Phaser only
│  │  ├─ scenes/              # Boot, Menu, Missions, Shop, Game, GameOver, Results, Pause
│  │  ├─ objects/             # sprite wrappers that render snapshots
│  │  ├─ ui/
│  │  ├─ audio.ts
│  │  └─ keys.ts              # all asset and event keys as constants
│  ├─ platform/
│  │  ├─ PlatformAdapter.ts   # interface, Capabilities, AdResult
│  │  ├─ mock.ts              # dev and test implementation
│  │  ├─ playgama.ts          # Playgama Bridge adapter (first publisher)
│  │  └─ index.ts             # picks the adapter from a build flag
│  ├─ sim-cli/                # headless harness and bots
│  │  ├─ bots/                # NullBot, RandomBot, NoviceBot, TrapperBot
│  │  └─ run.ts
│  └─ main.ts
├─ assets/
│  ├─ incoming/               # files the owner drops here (by batch), processed by the agent
│  ├─ svg/                    # source art
│  ├─ audio/                  # source audio
│  └─ build/                  # generated atlases
├─ tests/
│  ├─ unit/                   # Vitest
│  └─ e2e/                    # Playwright
└─ scripts/                   # size check, atlas build, license check
```

## 5. Commands

Define these npm scripts in Phase 0 and keep them working at all times:

| Script | Purpose |
|---|---|
| `npm run dev` | Vite dev server (mock adapter) |
| `npm run build` | Production build. Accepts `PLATFORM=mock|playgama` to pick the adapter |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit tests |
| `npm run sim -- --bot <name> --runs <k> --seed <s>` | Headless balance harness. Writes JSON and a markdown summary to `docs/reports/` |
| `npm run e2e` | Playwright mobile-viewport smoke test |
| `npm run size` | Fails if the built bundle exceeds the budget (hard 15 MiB, warn above 6 MiB) |
| `npm run assets` | Rebuild atlases from `assets/svg` |
| `npm run check` | typecheck + lint + test + size (run before every report) |

## 6. Architecture rules

### 6.1 Layers

```
input (view) ──commands──▶ core.step() ──StepResult──▶ view renders + plays sound
                                │
                                └─ run ends ─▶ RunSummary ─▶ meta.applyRunResult(save, summary)

PlatformAdapter (ads, save, pause, mute, ready) is used by view/scenes and the save service only.
```

- `core` is a pure function of `(state, commands, dt)`. It never reads input devices, plays sounds, draws or talks to a platform.
- `view` converts pointer events into **commands**, feeds them to core, and renders the returned snapshot. It holds no game rules.
- `core` emits **events** in each step result. `view` maps events to sound, shake, particles.
- Meta (missions, rank, economy, shop, revive pricing) is **pure reducers in `core/meta/`**. The view calls them and persists the result through the adapter.

### 6.2 Simulation

- Fixed timestep: `DT = 1/60`. The Phaser update accumulates frame time and calls `step` zero or more times per frame (cap at 5 to avoid a spiral of death).
- Units in `core` are **meters and seconds**. Pixel conversion (`1 m = 40 px`) happens only in `view`.
- RNG: seeded generator (e.g. mulberry32) created per run from `seed`, stored in state. Heat progression, loot, crate rolls and scooter side choice all use it. No other randomness sources.
- Same `(seed, commands[])` must produce a byte-identical final state. Unit test required (section 11).

### 6.3 Key types (starting point; refine as needed)

```ts
// core/state.ts
export type Lane = 0 | 1 | 2;
export type ObstacleType = 'barrier' | 'oil' | 'van' | 'dog' | 'scooter' | 'barrel';
export type PowerUpType = 'double_score' | 'chaos_surge' | 'sprint' | 'radar';

export type Command =
  | { kind: 'place'; type: ObstacleType; lane: Lane }
  | { kind: 'usePowerUp' }
  | { kind: 'revive'; source: 'ad' | 'key' };

export type SimEvent =
  | { kind: 'landed'; id: number; type: ObstacleType; lane: Lane }
  | { kind: 'stumble'; type: ObstacleType; trap: boolean }
  | { kind: 'lootDropped'; coins: number }
  | { kind: 'crateCollected' }
  | { kind: 'busted'; heat: number }
  | { kind: 'safetyNetUsed' }
  | { kind: 'escaped' }
  | { kind: 'placeRejected'; reason: 'chaos' | 'cooldown' | 'zone' | 'locked' };

export interface StepResult {
  state: SimState;
  events: SimEvent[];
}

export interface RunSummary {
  seed: number;
  durationS: number;
  distanceM: number;
  busts: number;
  heatMax: number;
  score: number;
  coins: number;
  trapStumbles: number;
  stumblesByType: Record<ObstacleType, number>;
  powerUpsUsed: number;
  usedSafetyNetOrRevive: boolean;
}

// core/sim.ts
export function step(state: SimState, commands: Command[], dt: number): StepResult;

// core/meta/applyRun.ts
export function applyRunResult(save: SaveData, run: RunSummary): { save: SaveData; completedMissionSets: number };
```

```ts
// platform/PlatformAdapter.ts  (names are ours; each adapter maps them to its vendor SDK)
export type AdResult = 'completed' | 'skipped' | 'unavailable';
export type RewardedReason = 'revive' | 'double_coins' | 'daily_keys';

export interface Capabilities {
  rewardedAds: boolean;
  interstitialAds: boolean;
  persistentSave: boolean;
  leaderboards: boolean;
}

export interface PlatformAdapter {
  readonly id: string;                  // 'mock' | 'playgama' | ...
  readonly capabilities: Capabilities;  // UI hides features that are false
  init(): Promise<void>;                // SDK ready. Must resolve even if the SDK is missing (no-op mode)
  gameReady(): void;                    // send the platform's "game is ready" signal
  onPause(cb: () => void): void;
  onResume(cb: () => void): void;
  onAudioEnabledChange(cb: (enabled: boolean) => void): void;
  showInterstitial(): Promise<AdResult>;
  showRewarded(reason: RewardedReason): Promise<AdResult>;
  loadSave(): Promise<SaveData | null>;
  save(data: SaveData): Promise<void>;
  submitScore?(score: number): Promise<void>;
}
```

### 6.4 Scenes

- Scenes: `Boot` (load assets, init adapter, load save, signal ready), `Menu`, `Missions`, `Shop`, `Game`, `GameOver` (revive options), `Results`, `Pause` (overlay).
- Scene data is passed explicitly. No hidden globals. Shared services (adapter, save store, audio) are created once in `Boot` and passed through a typed service object.
- Every scene cleans up on `shutdown` (listeners, timers, tweens). Starting a new run must not leak. A 15-minute run must show no memory growth.

## 7. Coding standards

- TypeScript `strict: true`, `noUncheckedIndexedAccess: true`. No `any`. No non-null `!` without a comment.
- Named exports, no default exports (unless a tool requires it).
- Files under ~300 lines. One responsibility per file.
- Pure functions in `core`. Classes only where state genuinely needs methods.
- Constants for all asset keys, event names, depth values and layer names (`view/keys.ts`).
- Comments explain *why*, not *what*.
- `camelCase` values, `PascalCase` types, `SCREAMING_SNAKE` only for true constants.
- Formatting by Prettier, linting by ESLint. Do not hand-format.

## 8. Performance rules

- No allocations in per-frame hot paths (`update`, per-obstacle logic). Reuse objects and arrays.
- **Pool** obstacles, loot, particles and floating text. Never create or destroy per placement. Endless runs make leaks fatal.
- Use texture atlases. Keep draw calls low. No per-frame texture generation.
- Tweens for cosmetic motion, simulation for gameplay motion. Never drive gameplay from tweens.
- Keep live particles ≤ 30. Respect the juice budget in GDD 10.3.
- Biome transitions swap background strips from a pool. Do not rebuild scenes.
- Measure, don't guess: Playwright with CPU throttling, fps recorded in `docs/reports/perf-*.md`.

## 9. Platform rules

### 9.1 General (every publisher)

- Single HTML5 bundle. Initial load ≤ 15 MiB hard cap (goal ≤ 6 MiB). Publisher limits are looser, we stay under ours.
- Respond to platform **pause/resume** and **audio enabled** signals at all times. Audio must not start before a user gesture.
- Save data goes through the adapter only. Do not assume `localStorage` exists.
- While an ad is showing: pause simulation, silence audio, ignore input. Resume cleanly on any `AdResult`.
- The game must be fully playable when ads return `unavailable` or a capability is `false`. Hide the feature, never break the screen.
- Never block gameplay on the platform: if `init()` fails or times out (5 s), continue in no-op mode.

### 9.2 Playgama (first publisher)

Read the official Playgama Bridge documentation (wiki.playgama.com, JS Core for Phaser and plain web engines) before writing the adapter. Do not rely on memory for method names.

Known requirements and behaviours to respect (verify each against the docs and the Playgama QA Tool in Phase 6):

- Integration is through the **Playgama Bridge SDK**. The build must contain the Bridge as the platform requires. Follow the docs on how it is included. If it is loaded as a script from a CDN, that is the one allowed external script (non-negotiable 6), added only by `platform/playgamaBuild.mjs` (Playgama requires a static tag, first in `<head>`).
- Startup order: initialize Bridge → wait until ready → load the game, reporting progress → load save data → show the menu → send the game-ready message.
- Bridge modules include platform, player, device, storage, advertisement, leaderboards and more. **Availability differs by portal.** Check capabilities at runtime and set `Capabilities` accordingly. Missing features degrade gracefully.
- If the Bridge never arrives (script blocked, portal differences, local dev), the adapter runs in no-op mode: no ads, in-memory save, game still playable.
- YouTube-related requirements as stated by Playgama: initial size under 30 MB, portrait required (landscape optional, letterboxing is fine).
- Interstitial pacing belongs to the Bridge. Never add our own cooldown or minimum run time (Playgama required step 7); the game only decides where an ad fits.
- Use the Playgama **QA Tool** on a real build before submission and paste the result in `docs/reports/`.

### 9.3 Adding another publisher later

1. Create `src/platform/<publisher>.ts` implementing `PlatformAdapter`.
2. Add it to `platform/index.ts` and the `PLATFORM` build flag.
3. Add adapter tests (init failure, `completed`, `skipped`, `unavailable`, pause/resume, mute, save/load).
4. Do not change anything in `core/` or `view/`. If you feel you must, stop and ask.

## 10. Asset pipeline rules

- **Art:** authored as SVG in `assets/svg/`. Use only the palette in GDD section 13. Flat fills, thick dark outline, no gradients, no filters or blur. Run `svgo`. `npm run assets` rasterises to atlases (max 2048 × 2048).
- **Originality:** all visuals and audio are original. Do not reference or imitate Subway Surfers (or any specific game) assets, characters or UI.
- **Naming:** `group_name_state` in snake_case, e.g. `thief_run_01`, `obs_barrier`, `ui_btn_play`. Keys mirrored in `view/keys.ts`.
- **Audio:** effects are short MP3 files, each < 50 KB, recorded or produced with audio tools. Playgama refuses sound synthesized in code, so never generate effects procedurally (owner decision 2026-12-20). `npm run sfx` rebuilds them from public-domain recordings in `assets/incoming/B2/`. Music loops < 1 MB each. Sound keys are listed in GDD section 14.
- **Licensing:** every file goes into `LICENSES.md` when added (source, license, commercial use allowed, date). CC0 or self-generated only. If an AI tool generated an asset, record the tool and confirm its terms allow commercial use. `npm run check` includes a script that fails if an asset has no `LICENSES.md` entry.
- **Consistency:** view new art next to existing assets at game scale before reporting done.
- **Completion standard (mandatory):** never consider an asset complete merely because it has been generated, exported or implemented. An asset is complete only after it is integrated into the game, viewed at its intended gameplay scale in its real scene/context, checked against the approved visual direction, and visually approved by the owner. Until then its manifest status must not be `final`.
- **Animation:** follow the state, timing and readability requirements in GDD section 13.0.1. Gameplay movement and outcomes come from the simulation; tweens and animation callbacks are cosmetic only. Character state changes must not introduce visual popping, detachments, inconsistent pivots or unapproved gameplay timing changes.

### 10.1 Asset production workflow

The owner is new to game development. Never assume they know what to make, when, or how. **You plan the assets and tell them when it is time.**

1. **Phase 2: write the manifest** at `docs/ASSETS.md`. One row per asset: key, description, size in px, anchor point, hitbox, GDD reference, batch (A to H, see GDD 13.3), source method (`agent-svg`, `ai-image`, `sfx-procedural`, `ai-music`, `cc0`, `owner`), status (`placeholder`, `requested`, `received`, `final`), license entry. The owner approves it.
2. **Placeholders are yours.** Until a batch is done, every asset is a flat coloured box at its final size, generated by you. Do not ask the owner for anything during phases 0 to 3.
3. **Announce each batch** when its phase begins, before starting the phase's other work. Write `docs/asset-requests/batch-<X>.md` and say in your report: "Asset batch X is due: here is what I need from you." Never wait for the owner to remember.
4. **What an asset request must contain** (only for items the owner has to produce):
   - What the asset is and where it appears in the game.
   - Exact file spec: format, pixel size, transparent or solid background, filename.
   - The method and tool type to use, in plain language, step by step.
   - For `ai-image` and `ai-music`: a **complete copy-paste prompt**. Image prompts start with the style block from GDD 13.2 (or `docs/STYLE.md` once it exists), then subject, pose, view and canvas, plus the negative prompt. State how many variants to generate, how to pick the best one, and which approved reference image to upload for consistency.
   - What to save for `LICENSES.md` (tool name, date, the commercial-use terms, a screenshot of the terms if the tool requires one).
   - A short "done when" checklist and the drop folder: `assets/incoming/<batch>/`.
5. **Assets you can make yourself** (`agent-svg`, `sfx-procedural`) you simply make. Do not ask the owner to do work you can script. Report what you made.
6. **Processing and visual approval:** when files land in `assets/incoming/<batch>/`, validate them (size, transparency, palette fit, clean background), convert and optimise them, add them to the atlases, and update `LICENSES.md` and the manifest status. Then integrate the assets into the actual game scene and show the owner (a) a contact sheet of the whole batch at game scale and (b) an in-game capture or short recording showing the assets in context. For animated assets, include the full state/loop playback, not just a still frame. Ask for explicit visual approval. Do not mark any item `final`, close the batch, or proceed to dependent art production until the owner approves it. If rejected, record the issue, revise and repeat the review.
7. **Style lock:** batch A produces `docs/STYLE.md` (final style block, approved reference images, do and don't list) and demonstrates Pip's required prototype animations in-game. The owner approves both the visual style and animation readability before any other final art is made.
8. **One batch at a time.** Never create or request assets for a later batch, and never create final art for a feature that has not survived balancing.
9. **If an AI-generated image breaks the style** (gradients, wrong palette, wrong angle), do not "fix it by hand". Reject it and give the owner a revised prompt.


## 11. Testing and evidence

| Change type | Required evidence |
|---|---|
| Any change | `npm run check` output, all green |
| `core/` logic | Unit tests for the new behaviour. **Determinism test:** same seed plus commands gives an identical state hash over 100 runs. **Purity test:** `core` imports no Phaser, DOM or SDK (lint rule or test) |
| AI, heat or balance | `npm run sim` report in `docs/reports/` compared with GDD section 16 targets, with seeds and run counts |
| Meta (missions, rank, economy, save) | Unit tests for each reducer, mission-set completion, multiplier cap at 30, revive pricing 1/2/4/8, **save migration test** (old version loads cleanly) |
| View and scenes | Playwright smoke test in a 390 × 844 viewport: boots, starts a run, places an obstacle by pointer, run ends, Game Over then Results show |
| Performance | fps and frame-time numbers with and without CPU throttle, plus a 15-minute memory check, in `docs/reports/` |
| Ads and platform | Tests for `completed`, `skipped`, `unavailable`, no-SDK no-op mode, pause/resume, mute, and capability flags hiding UI |
| Assets | `LICENSES.md` entries, `npm run size` output, manifest status, game-scale contact sheet, and owner-approved in-game capture/animation playback. An asset cannot be marked `final` without this visual approval. |

Report format after each task (keep it short):

```
Task: <what>
Changed: <files>
Evidence: <commands + key output lines>
GDD refs: <sections>
Deviations/risks: <anything not matching GDD, or "none">
Next: <proposed next task>
```

## 12. Workflow protocol

### 12.1 Phases and gates

| Phase | Work | Gate (owner signs off) |
|---|---|---|
| 0 Setup | Repo, Vite+TS, pinned Phaser, skills, scripts, lint/test/e2e skeleton | Empty scene runs on a real phone |
| 1 Design | GDD and AGENTS.md reviewed | Sign-off in `DECISIONS.md` |
| 2 Architecture | `core` skeleton plus determinism test, `view` shell, `platform` mock, **asset manifest `docs/ASSETS.md`** | Tests green, scenes boot, owner approves the manifest |
| 3 Vertical slice | Endless loop: barrier only, Tier 1–2 AI, gap, heat ramp, bust, escape, scoring, box art, stub ads | **Owner plays it and says it is fun** |
| 4 AI and balance | 6 obstacles, 5 tiers, loot, power-ups, 4 bots, tuning. **Asset batch A (style test) first, batch B (SFX) during** | Targets in GDD 16 met, `docs/STYLE.md` approved |
| 5 Meta and content | Missions, shop, keys, revive, rank. **Asset batches C to G** | Manifest 100% final, licenses clean |
| 6 Platform layer | Playgama adapter, ads, save, pause/mute | Ad failure paths verified, Playgama QA Tool passes |
| 7 Verification | Full tests, device test, perf, reviewer pass | All checks green, reviewer report |
| 8 Submission | Pitch kit (**asset batch H**), upload to the Playgama developer portal | Build accepted by the portal |

Do not start phase N+1 work until phase N's gate is signed off. If you finish early, improve tests or docs for the current phase, do not jump ahead.

### 12.2 Task loop

1. Read the task, the GDD sections it cites, and `docs/PROGRESS.md`.
2. Write a short plan (files to touch, tests to write, risks). For anything above ~150 lines of change, post the plan and wait for approval.
3. Write tests first for `core/` work where practical.
4. Implement in small commits. Message format: `phase<N>: <imperative summary>`.
5. Run `npm run check` plus the evidence items in section 11.
6. Update `docs/PROGRESS.md` (current phase, done, next, blockers).
7. Send the report (format in section 11).

### 12.3 Session handoff

At the end of every session update `docs/PROGRESS.md` with: current phase, last completed task, open questions, known bugs, the exact next command to run. Assume the next session starts with no memory.

### 12.4 When to stop and ask

Stop and ask the owner when:
- The GDD is ambiguous, contradictory, or silent on a mechanic.
- A balance target cannot be met by tuning alone and would need a rule change.
- A dependency, license, vendor API or platform rule is unclear.
- A change touches more than one phase's scope.
- You are about to delete or rewrite a significant amount of existing work.
- Documentation for a vendor SDK is missing or contradicts what you see in the QA Tool.

Do not stop to ask about: naming, internal structure, test layout, or tuning values within the ranges the GDD allows.

## 13. Reviewer session checklist

A **fresh session** (no memory of the implementation) reviews each phase before the gate. Output goes to `docs/reports/review-phase<N>.md`.

- [ ] Any Phaser 3 API or pattern present? (Search against the trap table in section 3.)
- [ ] `core/` free of Phaser, DOM, vendor SDKs, `Math.random`, `Date.now`, `performance.now`?
- [ ] Vendor SDK names (`bridge`, `ytgame`, etc.) appear only under `src/platform/`?
- [ ] All balance numbers in `tuning.ts` and matching GDD tables?
- [ ] UI gated by `Capabilities`; no feature breaks when a capability is false or the SDK is missing?
- [ ] Listeners, timers, tweens cleaned up on scene shutdown? Back-to-back runs leak nothing? Pooling used for obstacles, loot, particles?
- [ ] Per-frame allocations?
- [ ] Determinism test present and meaningful (includes heat, loot and crate rolls)?
- [ ] Save versioned with a migration path?
- [ ] Bundle size and asset licenses OK? Anything copied from or imitating another game?
- [ ] Ads: all three `AdResult` paths handled, sim and audio paused during ads, interstitial rules from GDD 11 respected?
- [ ] Anything implemented that is not in the GDD? Anything in the GDD that is missing?
- [ ] Files over ~300 lines, `any` usage, unexplained non-null assertions?

Findings are tagged blocker, major or minor. Blockers must be fixed before the gate.

## 14. Forbidden

- Writing Phaser 3 code or relying on memory for Phaser or vendor SDK APIs.
- Adding features, obstacles, modes, currencies or screens not in the GDD. Respect the v1.0 / v1.1 / v1.2 tiers.
- Referencing any vendor SDK outside `src/platform/`.
- Network calls, analytics SDKs, trackers or external fonts (the publisher SDK script, loaded from `platform/`, is the only exception).
- Copying names, art, characters, audio or wording from Subway Surfers or any other game.
- Editing `docs/GDD.md` without a `DECISIONS.md` entry approved by the owner.
- Tuning outside the ranges allowed by the GDD 16 targets without logging it.
- Shipping assets without a `LICENSES.md` entry.
- Declaring a task done without evidence, or declaring a gate passed.
- Silently skipping a failing test. Fix it or report it.
