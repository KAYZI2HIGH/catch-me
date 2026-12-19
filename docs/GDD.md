# Catch Me — Game Design Document

**Version:** 2.0 (endless chase, Playgama-first). Replaces v1.0 (round-based).
**Source of truth for design.** Engineering rules live in `AGENTS.md`. If the two conflict, stop and ask the owner. Any design change is logged in `docs/DECISIONS.md` before code changes.

All numeric values below are **starting values**. They live in `src/core/tuning.ts` and are tuned by headless simulation (section 16), never by hand-feel alone.

---

## 1. Snapshot

| Item | Value |
|---|---|
| Working title | Catch Me |
| Genre | Endless reverse runner / trap action |
| Platform | HTML5, portrait, mobile-first |
| First publisher | **Playgama** (via Playgama Bridge SDK). More publishers later, so the platform layer stays swappable |
| Stack | Phaser 4 + TypeScript + Vite |
| Input | Tap only (one thumb) |
| Run structure | **Endless.** A run lasts until the Runner escapes. A good player lasts 3–5 min |
| Session target | 5–8 min (2–3 runs) |
| Monetization | Ads only (rewarded + interstitial through the platform). No IAP |
| Theme | Light, comedic, cartoon city. No real-world locale references |

## 2. Pitch

Every endless runner asks you to survive. In Catch Me you are the one making life hard for someone else. A cheeky raccoon thief, Pip, runs forever down the street with Chef Bruno's Golden Donut. You cannot touch Pip. You can only drop things in his way: barriers, oil slicks, delivery vans, stray dogs. Pip dodges intelligently, so you win by predicting him and building traps, not by reflex. Every time Chef Bruno catches a thief ("a bust"), the next thief is faster and smarter and the chase heats up. The run ends only when a thief finally gets away.

## 3. Reference model: Subway Surfers → Catch Me

The structure and systems of Subway Surfers are the reference. We copy the **systems** and flip the core verb: the original has you dodging obstacles, Catch Me has you placing them.

| Subway Surfers system | Catch Me adaptation | Ships in |
|---|---|---|
| 3-lane endless run, nonstop | Same 3 lanes. The AI Runner runs, the player acts on the road | v1.0 |
| Crash = run over | **Escape** = run over (the gap to the Runner reaches the escape distance) | v1.0 |
| Inspector + dog chasing you | The **Chaser** (Chef Bruno) is the pursuer and the win engine. Stumbling the Runner closes the gap | v1.0 |
| Score = distance × multiplier + coin bonus | Same formula (section 8) | v1.0 |
| Coins collected on the track | Loot dropped when the Runner stumbles, auto-collected by the Chaser | v1.0 |
| Power-ups (jetpack, magnet, 2× multiplier, sneakers) | 4 in-run power-ups (section 7.12) | v1.0 |
| Hoverboard absorbs a crash | **Safety Net** absorbs one escape | v1.0 |
| Keys revive after a crash, price doubling 1, 2, 4, 8 | Same revive rule, plus a free rewarded-ad revive once per run | v1.0 |
| Pre-run booster (score booster) | Same: a purchasable pre-run Score Booster | v1.0 |
| Missions in sets of 3; a full set raises the permanent multiplier | Same | v1.0 |
| Daily missions, mystery boxes | Same | v1.1 |
| Daily challenge (letter hunt), seasonal hunts, world tour | Daily letter hunt, rotating themes | v1.2 |
| Characters and boards | Thief and Chaser skins, Safety Net gadgets | v1.2 |

**IP guardrail:** mechanics and system structure are fair game. Do **not** copy names, characters, art, UI layout trade dress, music, or wording from Subway Surfers or anyone else. Everything the player sees and hears is original.

## 4. Design pillars

1. **Outsmart, don't outreact.** The skill is prediction and setup (block two lanes, trap the third). Fast taps alone should not win.
   *Test:* a bot that places randomly must end its run within about a minute.
2. **Readable in two seconds.** A new player understands the goal from one screen with no text longer than six words.
   *Test:* first-time players drop an obstacle within 5 s of the run starting.
3. **Every escape is the player's fault.** The AI follows visible rules. No hidden randomness decides a run.
   *Test:* same seed plus same inputs replays identically.
4. **One more run.** Restart in under 1.5 s. Every run advances something: coins, mission progress, rank, multiplier.
5. **Rising tension, clip-able busts.** Heat builds until the run breaks. Each bust is a funny 5-second moment the player wants to share.

**Non-goals:** multiplayer, IAP, accounts, 3D, story mode.

## 5. Fiction

Pip the raccoon snatched Chef Bruno's Golden Donut and bolted. Chef Bruno chases at a steady pace. The player is "the street": every obstacle is something the neighborhood throws in the thief's path. When Bruno catches a thief he grabs a collar, the loot spills, and the next thief steps up. Heat rises with every bust. No violence, no injury, only comic stumbles. (Pip and Chef Bruno are working names. Swap freely.)

## 6. Core loops

**Session loop:** Menu → (equip pre-run items) → Run → Game Over (revive option) → Results → Menu or Run again.

**Run loop:**

1. `t = -1.0 s` countdown, Runner already running. Input locked.
2. Player places obstacles. Runner dodges or stumbles. Stumbles close the gap and drop loot.
3. **Bust:** gap reaches 0. Heat +1, next thief enters. Run continues.
4. **Escape:** gap reaches the escape distance. Run over, unless a Safety Net or revive intervenes.
5. Difficulty (speed and AI skill) rises with heat until the player can no longer keep up.

## 7. Run rules (precise)

### 7.1 World and coordinates

- Logical screen **540 × 960**, portrait. Scale mode FIT, centered, letterboxed on other aspect ratios.
- 2D top-down. The world scrolls downward. The Runner is fixed at screen `y = 640`.
- **1 meter = 40 px.** Visible: 16 m ahead of the Runner, 8 m behind.
- **3 lanes**, 180 px wide, lane center x = 90, 270, 450. Lane indexes 0, 1, 2.
- The Chaser is visible only when `gap ≤ 8 m`. Otherwise an arrow at the bottom edge shows she is coming. When `gap ≥ 20 m` a red vignette pulses (escape danger).

### 7.2 Speeds, gap, bust and escape

| Parameter | Value |
|---|---|
| Runner base speed (heat 0) | 8.0 m/s |
| Heat speed ramp | +0.4 m/s per heat, cap 12.0 m/s |
| Chaser speed (constant) | 7.5 m/s |
| Starting gap | 12 m |
| **Escape gap** | 30 m |
| Gap after a bust (next thief head start) | 15 m |
| Bust when | `gap ≤ 0` |

The gap changes at `(runner_speed − chaser_speed)` per second. With no help the gap always grows, so a player who does nothing loses: **NullBot's run ends at 36 s** ((30 − 12) / 0.5). Stumbles cost the Runner distance and close the gap.

**Anti-marathon:** after 8:00 of run time the Runner gains +0.1 m/s every 10 s, hard cap 14 m/s. This guarantees every run ends.

### 7.3 Bust sequence

1. Gap ≤ 0: simulation holds for 0.8 s (animation only): Chaser grabs the thief, a loot bag pops.
2. Heat +1. Obstacles on the road are cleared. Chaos meter +50 (capped).
3. Next thief enters with a 15 m gap. Held power-up is kept.
4. Heat drives speed and AI tier (7.4).

### 7.4 Heat

| Heat | Runner speed | AI tier |
|---|---|---|
| 0–2 | 8.0–8.8 m/s | 1 |
| 3–5 | 9.2–10.0 | 2 |
| 6–9 | 10.4–11.6 | 3 |
| 10–14 | 12.0 | 4 |
| 15+ | 12.0 | 5 |

Formulas: `speed = min(8 + 0.4 × heat, 12)`. Tiers start at heat 0, 3, 6, 10 and 15 (aligned with the balance bands in section 16).

### 7.5 Placing obstacles

- Player selects an obstacle in the bottom tray (default: last used), then **taps the road**.
- Tap x chooses the lane. Every obstacle deploys at a fixed point **13 m ahead** of the Runner (screen y = 120); tap y does not change the deployment distance. A horizontal marker shows the deployment point. Taps on HUD do nothing.
- Obstacles land after a **0.30 s drop animation**. They are not collidable until landed, and the Runner cannot perceive them until landed.
- **Chaos meter** is the placement budget: max 100, regenerates 20/s. Each obstacle has a listed cost and cooldown (7.8). A placement needs the obstacle's full listed cost and consumes it; with less chaos than the cost, placement is rejected. The tray button shakes with a buzz sound when placement is rejected.

### 7.6 Stumbles

- A **stumble** sets the Runner's speed to `×0.20` for the stun duration, then ramps back over 0.4 s.
- Standard stumble (barrier): 1.2 s stun. Loss ≈ `0.8 × speed × 1.2 + 0.4 × speed × 0.4`: about 9 m at heat 0, about 13 m at heat 10+.
- After a stumble ends the Runner has **0.6 s immunity** to new stumbles (no chain-stun lock).
- Obstacles that caused a stumble disappear (barrier breaks, oil dries).

### 7.7 Obstacle roster hint

Six obstacles. Table in 7.8. They are unlocked by **Rank** (9.3), not by stage.

### 7.8 Obstacles

| # | Name | Height | Width | Chaos | Cooldown | Behaviour | Runner's counters | Rank |
|---|---|---|---|---|---|---|---|---|
| 1 | Barrier | Low | 1 lane | 20 | 0.6 s | Static. Stumble 1.2 s | Jump or switch lane | 1 |
| 2 | Oil slick | Low | 1 lane | 15 | 0.4 s | Static. Slip: speed ×0.6 for 0.8 s and **lane changes locked** for the duration. A slip counts as a stumble (drops coins, counts for missions) and the oil dries. More oil during a slip has no effect, and a slip ends with the 0.6 s post-stumble immunity | Jump or switch lane | 2 |
| 3 | Delivery van | Tall | 2 lanes | 50 | 3.0 s | Covers the tapped lane plus the neighbouring lane closest to the Runner's lane at placement (tapped lane = Runner's centre lane: seeded RNG picks the side). Drives forward at 4 m/s. Stumble 1.5 s | Switch lane only (cannot jump) | 3 |
| 4 | Stray dog | Medium | 1 lane | 35 | 1.5 s | Lands at the drop point in the tapped lane, then moves sideways toward the Runner's lane at 10 m/s, staying at that spot on the road. Within 2 m it spooks him: **forced lane shift** to the nearest free lane away from the dog, 0.3 s no control. No stumble | None once spooked | 4 |
| 5 | Scooter | Tall | Crosses all 3 lanes | 40 | 2.0 s | Telegraph: horn plus arrow 0.6 s before entering from the screen edge nearest the tapped lane (center lane: seeded RNG picks the side). Crosses at the drop point (fixed on the road) in 1.2 s. Stumble 1.5 s | Brake (speed ×0.5 for 0.5 s) or timing | 5 |
| 6 | Rolling barrel | Medium | 1 lane | 30 | 1.0 s | Rolls toward the Runner at 5 m/s along its lane. Stumble 1.4 s | Switch lane | 6 |

**Intended trap patterns** (the moments the design must support):
- **Pincer:** two barriers block two lanes, the Runner commits to the third, a third obstacle lands after his lane-change cooldown starts.
- **Slip-lock:** oil removes his ability to dodge, then a barrier lands on top.
- **Herding:** the dog pushes him into a lane that is already trapped.
- **Timing:** the scooter crosses exactly when he would switch lanes.

### 7.9 Runner AI

The AI must be **fair, rule-based and exploitable**. Decisions run at **10 Hz** on the simulation clock.

**Perception**
- Sees an obstacle only if it has landed and is within `lookahead` m ahead.
- Reacts only after `reaction` seconds since first seeing it. Ambushes inside the reaction window cannot be dodged.

**Actions**
- **Switch lane** to an adjacent lane: takes 0.25 s. Cannot abort once started. **0.5 s lane-change cooldown** afterward.
- **Jump** over a *low* obstacle: airtime 0.6 s, cooldown 1.2 s. Cannot jump tall obstacles. Cannot act while slipping or spooked.
- **Brake** (only vs the scooter): speed ×0.5 for 0.5 s.
- No lane skipping: lane 0 to lane 2 takes two switches.

**Decision rule** (each tick, for the current lane and its neighbours):
1. For each lane compute `threat(t)`: time until the first collidable obstacle plus its type.
2. If the current lane is safe for the next `lookahead / speed` seconds, stay.
3. Otherwise pick the reachable lane with the latest threat. Break ties toward the center lane.
4. If every lane is threatened: jump if the nearest threat is low and jump is ready, otherwise take the lowest-stun hit.
5. With probability `mistake_rate`, take the second-best option instead.
6. Tier 5 only: remembers the last three placement lanes and discounts lanes that were recently trapped.

**Skill tiers** (selected by heat, section 7.4)

| Tier | Reaction | Lookahead | Mistake rate | Notes |
|---|---|---|---|---|
| 1 | 0.60 s | 8 m | 20% | Jumps 50% of the time when able |
| 2 | 0.52 s | 8 m | 12% | |
| 3 | 0.40 s | 11.2 m | 8% | |
| 4 | 0.38 s | 11 m | 4% | |
| 5 | 0.34 s | 11.2 m | 2% | Pattern memory |

Reaction below 0.20 s is forbidden.

Each new thief has a cosmetic variant (hat, scarf colour). Behavior depends only on heat.

### 7.10 Loot and crates

- Every stumble drops **coins = 3 + heat** where the Runner stumbled. A bust drops a **loot bag of 20 + 5 × heat** coins.
- Loot stays on the road until the Chaser passes over it and collects it automatically. No extra input.
- **Crates:** 12% chance per stumble, minimum 20 s between crates. When collected, a crate gives a random power-up into the hold slot. If the slot is full it converts to 25 coins.

### 7.11 Hold slot and power-ups (in-run)

One **hold slot**, right edge of the screen. Tap the slot to activate. Random weights in brackets.

| Power-up | Effect | Duration |
|---|---|---|
| Double Score [20] | Doubles the current multiplier | 15 s |
| Chaos Surge [30] | Refills chaos to 100 and doubles regeneration | 8 s |
| Sprint [30] | Chaser speed ×1.4 (closes ~3 m of gap per second) | 6 s |
| Radar [20] | Shows the lane the Runner intends to take as an arrow | 8 s |

Each power-up has 5 upgrade levels (+10% duration each), bought with coins (9.5).

### 7.12 Escape, Safety Net and revive

When `gap ≥ 30 m`:

1. **Safety Net** (if equipped): absorbs the escape once per run. Gap resets to 20 m (level 1), 16 m (level 2) or 12 m (level 3), and the Runner is slowed ×0.6 for 2 s. Safety Net is a consumable bought with coins before the run.
2. Otherwise the run ends and the **Game Over** screen offers a revive.

**Revive** (copy of the reference system):
- **Ad revive:** free, once per run, via rewarded ad.
- **Key revive:** costs 1 key the first time, then 2, 4, 8 for each additional key revive in the same run (ad revives do not raise the price).
- Effect: gap set to 10 m, Runner ×0.5 speed for 4 s, chaos refilled, road cleared. Heat unchanged.

### 7.13 Hidden assist

After 2 consecutive runs that end before 60 s, chaos regeneration is +25% during the next run's first 90 s. Never shown. Score and rank progress are unaffected.

## 8. Scoring and multiplier

`Score = floor(distance_m) × M + coins_collected_this_run + busts × 150 × M`

- `distance_m` is the distance the Runner has covered since the run began.
- `M` = permanent multiplier (starts at 1, +1 per completed mission set, cap 30) + 5 if a Score Booster was equipped. **Double Score** doubles `M` while active.
- Best score and best distance are saved. The platform leaderboard is used only if the capability exists (12).

## 9. Meta progression

### 9.1 Currencies

- **Coins:** earned from loot. Spent on boosters, upgrades, consumables.
- **Keys:** scarce. Sources: completing a mission set (+1), daily rewarded-ad bonus (v1.1, up to 2 a day), daily missions (v1.1), mystery boxes (v1.1). Spent on revives and (v1.2) cosmetics. Keys cannot be bought.

### 9.2 Missions

- Missions come in **sets of 3**. Completing all three raises the permanent multiplier by 1 and gives 1 key. Targets scale with set number `n`: `target = round(base × (1 + 0.25 × n))`.
- Early sets teach mechanics. Later sets test skill.
- Once the multiplier reaches 30, set completion rewards a **Super Mystery Box** (v1.1) or a coin bundle in v1.0.

**Mission pool** (base value in brackets):

| Mission | Notes |
|---|---|
| Bust N thieves in one run [2] | |
| Reach N meters in one run [500] | |
| Collect N coins in one run [150] | |
| Use N power-ups in one run [1] | |
| Reach heat N [3] | |
| Make N trap stumbles [1] | A trap stumble is a stumble within 1.0 s of a lane change, with both other lanes blocked |
| Stumble the Runner N times with an obstacle type [8] | Type rotates through the unlocked obstacles (barrier, oil, van, scooter, barrel; the dog never causes a stumble) |
| Finish a run without using Safety Net or revive after N busts [4] | |

Mission progress persists across runs unless the mission says "in one run".

### 9.3 Rank and unlocks

Rank is based on **lifetime busts**. It unlocks obstacles.

| Rank | Lifetime busts | Unlock |
|---|---|---|
| 1 | 0 | Barrier |
| 2 | 5 | Oil slick |
| 3 | 15 | Delivery van |
| 4 | 35 | Stray dog |
| 5 | 70 | Scooter |
| 6 | 120 | Rolling barrel |

A new obstacle shows a 2-second intro card (icon plus three words).

### 9.4 Pre-run items (shop)

| Item | Effect | Cost |
|---|---|---|
| Score Booster | +5 to `M` for one run | 120 coins |
| Safety Net | One absorbed escape in the next run | 100 coins |

Only one of each can be equipped per run.

### 9.5 Upgrades

Permanent, bought with coins. Cost at level `L` (starting at 0): `round(100 × 1.6^L)`.

- Chaos regen: 5 levels, +10% per level.
- Chaos cap: 5 levels, +10 per level (max 150).
- Power-up duration: 5 levels per power-up (+10% each).
- Safety Net strength: 3 levels (gap reset 20 / 16 / 12 m).
- Obstacle potency: 3 levels per obstacle, +0.1 s stun per level (v1.0 if time allows, otherwise v1.2).

### 9.6 Later content

- **v1.1:** daily missions (3 a day, resets 24 h, all three give a mystery box), mystery boxes, daily rewarded-ad key bonus, one free Safety Net a day.
- **v1.2:** daily letter hunt (letters drop in loot to spell a word), rotating themes, thief and Chaser skins, Safety Net gadgets, platform leaderboard.

### 9.7 Save data

Coins, keys, multiplier, mission set progress, lifetime busts, best score, best distance, upgrade levels, inventory (boosters, Safety Nets), sound setting, tutorial-complete flag, save version. Saved through the platform adapter only. Save format has a version number and migration function.

## 10. Controls and UI

### 10.1 Screens

Boot → Menu → (Missions, Shop/Upgrades, Settings) → Game → Game Over (revive) → Results → Menu. Pause is an overlay.

### 10.2 HUD layout (logical 540 × 960)

| Element | Position |
|---|---|
| Pause button | Top left: 64 px tile in an 80 px touch area at (8, 8) |
| Score (large) plus multiplier chip `×M` | Top center, y 40 |
| Coins | Top right |
| Heat meter (flame pips) | Top center, y 72–112: 5 pips fill orange for heat 1–5; from heat 6 they recolour gold from the left (all gold at 10+), with a small heat number beside them |
| Gap meter (vertical bar 0–30 m, green/yellow/red zones, Chaser icon bottom, Runner icon top) | Left edge, x 17–47, y 143–557; 0 m at y 536, 30 m at y 164 |
| Hold slot (88 px circle) | Right edge, centre (484, 700), 100 × 100 touch area |
| Obstacle tray (up to 6 buttons, 80 × 80 touch targets) | Bottom, y 790–870, slots at x 10 + 88 × index; the selected slot rises 10 px |
| Chaos meter | Bottom, y 878–908, x 10–530 |
| Chaser arrow (gap > 8 m) | Bottom edge, y 914–958, under the Runner's lane |

Everything reachable by one thumb.

### 10.3 Feedback ("juice") budget

- Hit-stop 60 ms on stumble. Camera shake ≤ 6 px on tall-obstacle hits.
- Coin burst when the Chaser collects loot, count-up at Results.
- Bust grab animation 0.8 s with a freeze-frame at contact.
- `navigator.vibrate` 20 ms on stumble only if available (guarded).
- Escape danger: red vignette pulse plus a heartbeat sound at `gap ≥ 20 m`.
- Effects must never drop the frame rate below target (section 15).

### 10.4 First-run tutorial

- Run 1 has only the Barrier. Escape is disabled until 45 s (gap clamped to 29 m).
- Prompts (≤ 6 words each): "Tap the road to drop." → "Block his lane!" → "Chef Bruno is closing in!" → after the first bust: "Bust! Keep it going."
- No tutorial text after the first bust.

### 10.5 Game Over screen

Shows score, distance, busts, coins, and best-score marker. Buttons, in priority order: **Revive (free ad)**, **Revive (N keys)**, **Double coins (ad)**, **Run again**, **Menu**. If a capability is missing (no rewarded ads), the ad buttons are hidden, not disabled.

## 11. Monetization and ad placement

All ads go through `PlatformAdapter`. Nothing in `core/` or `view/` knows which SDK is in use. **Publisher or platform rules always override the rules below**, including interstitial frequency limits.

| Ad | When | Rule |
|---|---|---|
| Pre-roll | Game launch | Platform handled, do not touch |
| Interstitial | Game Over → Results transition | Only if the run lasted ≥ 60 s and ≥ 90 s since the last interstitial. Never in the first run of a player's first session. Never mid-run |
| Rewarded: revive | Game Over | Once per run |
| Rewarded: double coins | Game Over / Results | Optional |
| Rewarded: daily key bonus | Menu (v1.1) | Up to twice a day |

- The adapter returns `completed`, `skipped` or `unavailable`. The game must play normally on every outcome, pause simulation and audio while an ad is showing, and resume cleanly.
- Realistic target: 2–3 ad impressions per 6-minute session (pre-roll, one interstitial, 0–1 rewarded). Endless runs mean fewer ad breaks per minute than rounds, so the plan relies on longer sessions and on rewarded revives for revenue.

## 12. Platform and publishing

### 12.1 Playgama (first publisher)

- Integration is through the **Playgama Bridge SDK**, a single SDK that covers multiple platforms, including YouTube Playables. With Playgama publishing, no separate YouTube developer account is needed.
- Upload through the Playgama developer portal. Playgama provides a self-service **QA Tool** to check the SDK integration before submission.
- Requirements as stated by Playgama for YouTube: HTML5, **initial size under 30 MB**, **portrait required**, landscape optional (letterboxing satisfies this, confirm in the QA Tool).
- Typical time to live: 2–4 weeks (integration, testing, YouTube review).
- Startup order: initialize Bridge → load save data → send the game-ready message → show the menu.
- Bridge exposes modules for platform, player, device, storage, advertisement, leaderboards and others. **Which features exist differs per portal**, so the adapter exposes capability flags and the game degrades gracefully (hide, don't break).
- If the Bridge script fails to load, the game must still run in a no-op mode (no ads, in-memory save).

### 12.2 Other publishers later

- Every publisher or SDK gets its own file under `src/platform/`. Game code never references a vendor SDK directly.
- Capability flags drive UI: `rewardedAds`, `interstitialAds`, `persistentSave`, `leaderboards`.
- Adding a publisher must not change anything in `core/` or `view/` beyond reading capability flags.

### 12.3 Owner-side tasks (not for the agent)

- Create the Playgama developer account and read the current terms.
- Confirm in writing: revenue split, minimum payout, payout methods and any tax or identity requirements for an individual developer, exclusivity, IP ownership.
- Run the QA Tool on a real build before submitting.

## 13. Art direction

- **Style:** flat vector, 2–3 tones per object, thick dark outline, no gradients. Consistency over detail.
- **Palette:** Road `#3A3F5C`, lane marks `#F4D35E`, van yellow `#FFC93C`, Chaser red `#E4572E`, Runner teal `#2EC4B6`, UI panel `#1B1B2F`, UI text `#FFF8E7`, warning `#FF3B3B`, go green `#6CC551` (safe gap, done, sound on), chaos purple `#9B6BDF` (chaos meter, costs, oil sheen).
- **Camera:** top-down with a slight 3/4 hint on characters. Same angle for every asset.
- **Animation:** character artwork is built from separable body parts wherever practical (head, torso, arms, legs, tail/accessories). Use short, readable loops and pose changes rather than complex frame-by-frame animation. Run cycles are 4–6 frames maximum. Cosmetic animation must never determine gameplay outcomes; simulation state and timers remain authoritative.
- **Authoring:** SVG written by the agent is the default, rasterised to atlases at build time. Max atlas 2048 × 2048. AI-generated images are accepted only through the batch process in 13.3, using the style block in 13.2, and are logged in `LICENSES.md`.
- **Biomes:** the world rotates by distance. 0–1,000 m **Downtown**, 1,000–2,000 m **Harbor**, 2,000–3,000 m **Highway**, then repeat. Only background strips and side props change.

**Asset list (v1.0)**

| Group | Items |
|---|---|
| Characters | Thief (run, jump, switch, stumble, slip, spooked, busted) with 3 cosmetic variants, Chaser (run, grab, satisfied), stray dog |
| Obstacles | Barrier, oil slick, van, scooter, barrel, plus break and dry-up effects |
| Backgrounds | 3 tileable road strips with side props |
| UI | Tray icons ×6, bars, buttons, coin, key, heat flame, power-up icons ×4, mission icons, pause, sound on/off, lock, Safety Net |
| FX | Dust puff, hit stars, coin burst, drop-shadow marker, drop-zone highlight, vignette |

Roughly 50 art items. Every asset is logged in `LICENSES.md`.

### 13.0.1 Animation specification

The following are the required animation states and starting presentation targets. These timings describe the visual performance; the simulation remains the source of truth for gameplay timing. If a visual duration conflicts with a gameplay duration in sections 7 or 10, preserve the gameplay duration and fit the animation to it. Do not add gameplay effects through animation callbacks.

| Character / state | Required visual behaviour | Starting duration / loop | Implementation notes |
|---|---|---|---|
| Thief — run | Clear alternating footfalls, compact body bounce, slight arm swing and tail follow-through | 4-frame loop at 8 fps at base speed (0.5 s per cycle), scaling linearly with Runner speed to 12 fps at 12 m/s and capped there | Seamless loop; readable at normal gameplay scale. Cosmetic variants reuse the same rig and timing. |
| Thief — lane switch | Lean and shift toward the destination lane; feet and tail trail the movement | Match the 0.25 s lane-switch action | Directional left/right versions may share one rig with mirrored transforms. Do not change the simulation's lane-switch duration. |
| Thief — jump | Brief anticipation, take-off, raised airborne pose, then landing/compression back into the run | Match 0.6 s airtime | Use a simple arc and shadow separation; no extra jump height or collision logic from the visual tween. |
| Thief — stumble | Sudden forward pitch, arms out, feet scramble, then recover into the run | Match the obstacle's stun duration; standard stumble is 1.0 s | The recovery must communicate loss of control without looking like a full fall. Respect the 0.4 s speed recovery and 0.6 s post-stumble immunity in the simulation. |
| Thief — slip | Feet slide forward, arms spread, a 720° spin, then regain footing | Match the oil slip's 0.8 s effect | Make the locked-lane-change state visually obvious. Return smoothly to run. |
| Thief — spooked | Sharp head/ear reaction followed by a forced lean and lane shift away from the dog | Match the 0.3 s forced lane shift | Must read as a reaction to the dog, not a player-commanded switch. |
| Thief — busted | Short comic grab/collar reaction, loot bag pop and a clear held contact pose | 0.8 s total; preserve the 60 ms contact hit-stop | No injury or violence. The next thief enters only when the simulation's bust hold completes. |
| Chaser — run | Determined pursuit run with readable arm/leg motion | 4–6 frame loop; roughly 0.5–0.7 s per cycle | Only shown when the Chaser is within the visibility threshold. |
| Chaser — grab | Reach, grab the thief's collar, contact hold, then release as loot pops | 0.8 s total | Coordinate with the thief's busted pose and loot event; never trigger the bust in the simulation from the animation. |
| Chaser — satisfied | Brief proud/relieved pose after the grab before returning to pursuit | Fit within the bust transition | Keep it brief so it does not delay the next thief. |
| Dog — run | Low, energetic run with body bob and tail movement | 4–6 frame loop; roughly 0.4–0.6 s per cycle | Must remain legible at gameplay scale and match its movement direction. |
| Dog — spook/bark | Head lift and bark pose, then forward lunge/pressure toward the Runner | Telegraph before and during the existing dog approach; no added gameplay delay | Bark sound is a separate event. The bark pose plays when the dog is within 3 m of the thief, as a cosmetic tell; the simulation's spook stays at 2 m (§7.8). The visual must communicate the threat before the forced lane shift. |

**Obstacle and world animation**

- **Obstacle placement:** every placed obstacle uses the existing 0.30 s drop-in animation. Show a clear landing/contact cue; it becomes collidable and perceptible only when the simulation says it has landed.
- **Barrier:** static after landing; on a successful stumble, play a quick break/pop effect and remove it when the simulation removes the obstacle.
- **Oil slick:** subtle, low-motion surface glint or wobble only if it remains readable and does not introduce gradients/glow; dry-up effect on use/removal.
- **Delivery van:** wheels rotate and the body has a restrained suspension bounce while moving. Motion speed follows the simulation's 4 m/s movement.
- **Scooter:** wheel rotation and a small body lean; horn/arrow telegraph must remain visible for the existing 0.6 s warning. Crosses according to the simulation's 1.2 s movement.
- **Rolling barrel:** rotate in proportion to its 5 m/s movement; do not let the visual rotation alter collision timing.
- **Dog and moving obstacles:** visual positions interpolate toward the latest simulation snapshot; never use tweens as the authoritative movement system.

**Shared animation rules**

1. Use consistent pivots/anchor points so body parts do not visibly detach or slide between states.
2. Use ease-out for quick reactions and ease-in-out for recoveries; avoid elastic/bouncy easing unless explicitly approved for a comic beat.
3. State transitions must not pop: run → action → run should preserve position, facing and scale. Interruptions must resolve safely when a run ends, pauses or restarts.
4. Keep silhouettes distinct. At actual phone scale, a player must distinguish run, jump, stumble, slip, spooked and busted without relying on colour alone.
5. Prefer tweened layered SVG parts for character motion. Use sprite frames only where a drawn pose materially improves the result. Keep atlas and bundle budgets in section 15.
6. Animation values are starting targets. Record any change that affects gameplay timing as a design decision; purely cosmetic timing may be tuned without changing simulation rules.

### 13.1 How each kind of asset is made

| Asset kind | Default method | Who does it |
|---|---|---|
| Obstacles, UI, icons, road strips, FX, power-up icons | **Agent writes SVG in code** (flat shapes suit this style) | Agent only. Nothing for the owner to do |
| Characters (Pip, Chef Bruno, dog) | Agent writes layered SVG (head, body, limbs as separate parts so they can be tweened). AI image generation is optional, only to get a reference look first | Agent, with optional owner step |
| Sound effects | Procedural generator script (sfxr-style) | Agent only |
| Music loops | AI music generator or CC0 tracks. Owner must read the tool's commercial-use terms and save a copy | Owner |
| Store icon, cover image, screenshots, gameplay clip | AI image generation for the cover and icon, real screenshots and a screen recording from the final build | Owner, with agent-written prompts |

### 13.2 Style block (prefix for every AI image prompt)

> Flat vector cartoon illustration, top-down with a slight 3/4 view, thick dark navy outline, 2 to 3 flat colour tones per object, no gradients, no textures, no soft shadows, simple clean shapes, mobile game asset, centered on a plain solid background, even lighting from the top left. Palette: dark navy, warm yellow, orange-red, teal, cream, slate blue-grey.

**Negative prompt:** photorealistic, 3D render, gradients, glow, blur, text, watermark, busy background, extra characters, perspective distortion, sketchy lines.

**Consistency rules:** generate one character sheet first, pick the best, then upload that approved image as a style reference for every later image. Do not describe the palette with hex codes alone, since image tools often ignore them. Use colour names plus the reference image.

### 13.3 Production batches

The agent announces each batch when its phase begins, before doing anything else. It posts an **asset request** (`docs/asset-requests/batch-X.md`) listing exactly what is needed, how to get it, and a ready-to-paste prompt for every AI-generated item.

| Batch | When | Contents |
|---|---|---|
| A: Style test | Start of Phase 4 (right after the Phase 3 gate) | Pip's run, lane-switch, jump and stumble animations; the barrier; the Downtown road strip. Locks the look, validates animation readability and proves the pipeline. Produces `docs/STYLE.md` |
| B: Sound effects | Phase 4 | All procedural SFX (section 14) |
| C: Gameplay-critical art | Phase 5 | Pip (all states) and thief variants, Chef Bruno, dog, six obstacles, full Downtown props |
| D: UI and icons | Phase 5 | Tray icons, power-up icons, HUD, buttons, coin, key, heat flame, mission icons, Safety Net |
| E: Biomes | Phase 5 | Harbor and Highway strips and props |
| F: FX | Phase 5 | Dust, hit stars, coin burst, vignette, drop-zone highlight |
| G: Music | Phase 5 | Menu loop and gameplay loop |
| H: Store kit | Phase 8 | Icon, cover image, screenshots, 15 to 30 s gameplay clip |

Before Batch A, everything in the game is a flat coloured box at its final size (placeholders). The agent makes the placeholders itself. Never make final assets for a feature that has not survived balancing.


## 14. Audio direction

- **Mood:** upbeat, comic caper-chase. Brass and bass-driven funk feel.
- **Music:** one menu loop and one gameplay loop, 30–60 s each, OGG, ≤ 1 MB each. Gameplay music gains an extra layer at heat 6 and heat 12. Music ducks −6 dB during stumbles and fully pauses during ads.
- **Effects (procedural, tiny WAV files, each < 50 KB):**

| Key | Trigger |
|---|---|
| `ui_tap`, `ui_back`, `ui_buzz` | Buttons, invalid placement |
| `drop_barrier`, `drop_oil`, `drop_van`, `drop_dog`, `drop_scooter`, `drop_barrel` | Obstacle lands |
| `dog_bark`, `scooter_horn`, `van_horn` | Telegraphs |
| `stumble`, `slip` | Runner hit |
| `bust_jingle`, `escape_sting` | Bust, game over |
| `coin`, `crate`, `power_up`, `star`, `upgrade_buy` | Rewards |
| `countdown_go`, `heartbeat` | Start, danger |

- Audio starts only after the first user tap and obeys the platform mute and pause signals at all times.

## 15. Technical targets

| Target | Value |
|---|---|
| Frame rate | 60 fps. Floor 45 fps on a low-end 2 GB Android phone |
| Initial bundle | ≤ 15 MiB hard cap, ≤ 6 MiB goal (platform limit is 30 MB, we stay well under) |
| First interactive frame | ≤ 3 s on throttled mobile |
| Simulation | Fixed timestep 1/60 s, deterministic |
| Long-run stability | A 15-minute run produces no memory growth (pooling verified) |
| Orientation | Portrait primary, letterboxed in landscape |

## 16. Balance targets and acceptance bots

The headless harness (`npm run sim`) runs **≥ 2,000 runs per bot** with fixed seeds, all obstacles unlocked.

**Bots**
- **NullBot:** never places. Run must end at 36 s ± 1 s.
- **RandomBot:** random affordable obstacle at a random valid point whenever possible.
- **NoviceBot:** uses a new player's obstacles only (barrier, or oil when the barrier is not ready) and drops them at the fixed 13 m deployment point in the lane the Runner is heading for (the lane he is switching into or aiming at).
- **TrapperBot:** scripted skilled-human proxy. Blocks two lanes, waits for the commitment, then closes the third. Uses oil and dog to disable dodges.

**Run-length and heat targets**

| Bot | Median run length | Median heat reached |
|---|---|---|
| NullBot | 36 s | 0 |
| RandomBot | 45–90 s | ≤ 2 |
| NoviceBot | 90–180 s | 3–6 |
| TrapperBot | 3–5 min | 10–16 |

**TrapperBot per-bust targets**

| Heat band | Median time per bust | Escape probability per bust attempt |
|---|---|---|
| 0–5 | 8–14 s | ≤ 2% |
| 6–9 | 10–20 s | 4–7% |
| 10–14 | 12–24 s | 10–18% |
| 15+ | 15–28 s | 25–40% |

**Hard limits:** P(TrapperBot run exceeds 12 min) ≤ 2%. p10 TrapperBot run ≥ 60 s.

**Determinism:** same seed plus same inputs must produce a byte-identical final state, including heat, loot and power-up rolls. CI test.

If a target fails, the agent tunes `tuning.ts` values (reaction, mistake rate, costs, stun durations, ramp, gaps) and logs the change in `docs/DECISIONS.md`. It does not change design rules without owner approval.

## 17. Scope tiers and cut order

**v1.0 (ship to Playgama):** endless loop, heat ramp, 6 obstacles with rank unlocks, 5 AI tiers, loot and crates, 4 power-ups, scoring and multiplier, mission sets, coins and keys, ad and key revive, Safety Net, Score Booster, upgrades (chaos regen, chaos cap, power-up duration), 3 biomes, music and SFX, Playgama adapter, save data.

**v1.1:** daily missions, mystery boxes, daily ad key bonus, free daily Safety Net.

**v1.2:** skins and gadgets, daily letter hunt, rotating themes, leaderboard, obstacle potency upgrades.

**If behind schedule, cut in this order:**
1. Biomes → 2 biomes
2. Scooter and rolling barrel (4 obstacles)
3. Radar power-up
4. Tier 5 pattern memory
5. Upgrades beyond chaos regen and chaos cap

**Never cut:** determinism, platform adapter, tutorial, headless sim, ad-failure handling, revive, anti-marathon rule.

## 18. Risks

| Risk | Mitigation |
|---|---|
| AI feels unfair or random | Phase 3 gate: owner plays 20 runs before content work |
| Too many meta systems for a first game | Strict v1.0/v1.1/v1.2 tiers, cut order above |
| Endless runs lower ad frequency per minute | Rewarded revive, 6-minute session target, tune interstitial gap after real data |
| Players never reach late heat | Per-bust targets in section 16 keep the ramp gentle |
| Mobile tap precision | Fixed deployment point, clear lane markers, 80 px touch targets |
| Art inconsistency from AI generation | One style spec, SVG authoring, reviewer checks |
| Portal differences in Bridge features | Capability flags, no-op fallbacks, QA Tool run |
| Bundle bloat | CI size check, atlas packing, audio ≤ 1 MB per track |

## 19. Milestones and gates

| Phase | Deliverable | Gate (evidence required) |
|---|---|---|
| 0 Setup | Repo, pinned Phaser 4, skills installed, scripts | Empty scene runs on a phone |
| 1 Design | This GDD and AGENTS.md | Owner sign-off logged in DECISIONS.md |
| 2 Architecture | `core` sim, `view` shell, `platform` mock, **asset manifest `docs/ASSETS.md`** (every asset listed with size, method and batch) | Determinism test passes, scenes boot, owner approves the manifest |
| 3 Vertical slice | Endless loop: barrier only, Tier 1 to 2 AI, gap, heat ramp, bust, escape, scoring, box art, stub ads | Owner plays on phone, the loop is fun, 60 fps |
| 4 AI and balance | 6 obstacles, 5 tiers, loot, power-ups, 4 bots, tuning. **Asset batch A (style test) at the start, batch B (sound effects) during** | All targets in section 16 met, `docs/STYLE.md` approved by owner |
| 5 Meta and content | Missions, shop, keys, revive, rank. **Asset batches C to G** (section 13.3) | Manifest 100% final, `LICENSES.md` clean |
| 6 Platform layer | Playgama adapter, ads, save, pause/mute | Ad failure paths verified, Playgama QA Tool passes |
| 7 Verification | Full tests, device test, perf, reviewer pass | All checks green, reviewer report filed |
| 8 Submission | Pitch kit (**asset batch H**: icon, cover, screenshots, gameplay clip), uploaded build | Build accepted in the Playgama developer portal |

## 20. Open decisions for the owner

| Question | Default if no answer |
|---|---|
| Keep working names Pip and Chef Bruno? | Keep |
| Raccoon thief and baker theme OK? | Keep |
| Daily features (v1.1) before or after first submission? | After |
| Test device for the low-end check | Any 2 GB Android available |

## 21. Change control

Format for `docs/DECISIONS.md`:

```
## YYYY-MM-DD — <short title>
Context: <why>
Decision: <what changed>
Impact: <GDD sections / tuning values affected>
Approved by: <owner | agent (tuning only)>
```
