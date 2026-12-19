# Catch Me — Asset Manifest

**Status:** Owner-approved for Phase 2 (`AGENTS.md` §10.1, §12.1).
All visual items are currently represented by flat-coloured placeholder geometry at final size until their respective production batch (`A`–`H`) begins (`AGENTS.md` §10.1 #2).

**Design import (2026-12-18):** frame sizes and anchors follow the Claude Design handoff (owner decision 10, `docs/DECISIONS.md`). Manifest keys stay; design names map onto them in `assets/design-handoff-map.json`, which also lists design assets with no manifest row and why they are not integrated. Batch A items are `final`: owner approved them in game on 2026-12-18. Their commercial-use terms are still to be confirmed in `LICENSES.md`.

## Legend
- **Method:** `agent-svg` | `ai-image` | `sfx-procedural` | `ai-music` | `cc0` | `owner`
- **Status:** `placeholder` | `requested` | `received` | `final`

---

## 1. Characters (Batches A & C)

| Key | Description | Size (px) | Anchor | Hitbox | GDD Ref | Batch | Method | Status | License Entry |
|---|---|---|---|---|---|---|---|---|---|
| `thief_run_01` | Pip (raccoon thief) run cycle, 4 frames `thief_run_01`–`04` | 128 × 144 | (0.5, 0.5) | 1.0 m × 1.0 m (1 lane) | §13, §13.0.1 | A | owner | final | `LICENSES.md` 2026-12-18 |
| `thief_switch` | Pip lane-switch lean pose (flip X for left) | 128 × 144 | (0.5, 0.5) | 1.0 m × 1.0 m | §13, §13.0.1 | A | owner | final | `LICENSES.md` 2026-12-18 |
| `thief_jump` | Pip airborne jump pose + ground shadow | 128 × 144 | (0.5, 0.5) | Low-obstacle bypass | §13, §13.0.1 | A | owner | final | `LICENSES.md` 2026-12-18 |
| `thief_stumble` | Pip forward-pitch stumble & recovery pose | 128 × 144 | (0.5, 0.5) | 1.0 m × 1.0 m | §13, §13.0.1 | A | owner | final | `LICENSES.md` 2026-12-18 |
| `thief_slip` | Pip oil-slip arms-spread balance pose | 160 × 160 | (0.5, 0.5) | 1.0 m × 1.0 m | §13, §13.0.1 | C | owner | final | `LICENSES.md` 2026-12-19 |
| `thief_spooked` | Pip dog-spook head-snap & forced shift pose | 128 × 144 | (0.5, 0.5) | 1.0 m × 1.0 m | §13, §13.0.1 | C | owner | final | `LICENSES.md` 2026-12-19 |
| `thief_busted` | Pip comic collar-grabbed pose | 220 × 220 | (0.5, 0.5) | n/a (bust hold) | §13, §13.0.1 | C | owner | final | `LICENSES.md` 2026-12-19 |
| `thief_variant_hat` | Cosmetic thief hat/scarf variant overlays (×3) | 160 × 204 (slip 204 × 204, busted 220 × 236) | (0.5, 0.5) | n/a (cosmetic) | §7.9, §13 | C | owner | final | `LICENSES.md` 2026-12-19 (`thief_<cone|owl|crown>_<pose>.svg`, 30 files) |
| `chaser_run_01` | Chef Bruno 4–6 frame pursuit run rig | 120 × 172 (4 frames) | (0.5, 0.5) | 1.2 m × 1.2 m | §13, §13.0.1 | C | owner | final | `LICENSES.md` 2026-12-19 |
| `chaser_grab` | Chef Bruno collar-grab contact pose | 120 × 172 | (0.5, 0.5) | n/a (bust hold) | §13, §13.0.1 | C | owner | final | `LICENSES.md` 2026-12-19 |
| `chaser_satisfied` | Chef Bruno brief satisfied/proud pose | 120 × 172 | (0.5, 0.5) | n/a (bust transition) | §13, §13.0.1 | C | owner | final | `LICENSES.md` 2026-12-19 |
| `dog_run_01` | Stray dog energetic run cycle (4–6 frames) | 80 × 112 | (0.5, 0.5) | 1.0 m × 1.0 m (2 m spook) | §7.8, §13.0.1 | C | owner | final | `LICENSES.md` 2026-12-19 |
| `dog_bark` | Stray dog bark/spook lunge pose | 96 × 112 | (0.5, 0.5) | 2.0 m spook radius | §7.8, §13.0.1 | C | owner | final | `LICENSES.md` 2026-12-19 |

---

## 2. Obstacles & Effects (Batches A & C)

| Key | Description | Size (px) | Anchor | Hitbox | GDD Ref | Batch | Method | Status | License Entry |
|---|---|---|---|---|---|---|---|---|---|
| `obs_barrier` | Street sawhorse barrier (low, 1 lane) | 168 × 64 | (0.5, 0.5) | 1 lane × 1.0 m | §7.8, §13 | A | owner | final | `LICENSES.md` 2026-12-18 |
| `obs_barrier_break` | Barrier break-apart shards | 196 × 88 | (0.5, 0.5) | n/a (FX) | §7.6, §13 | C | owner | final | `LICENSES.md` 2026-12-19 |
| `obs_oil` | Puddle oil slick (low, 1 lane) | 156 × 116 | (0.5, 0.5) | 1 lane × 1.4 m | §7.8, §13 | C | owner | final | `LICENSES.md` 2026-12-19 |
| `obs_oil_dry` | Oil dry-up shrink/puff frame | 184 × 140 | (0.5, 0.5) | n/a (FX) | §13 | C | owner | final | `LICENSES.md` 2026-12-19 |
| `obs_van` | Yellow delivery van (tall, 2 lanes, wheel anim) | 344 × 232 | (0.5, 0.5) | 2 lanes × 2.8 m | §7.8, §13.0.1 | C | owner | final | `LICENSES.md` 2026-12-19 |
| `obs_scooter` | Delivery scooter + rider (tall, crosses 3 lanes) | 144 × 92 | (0.5, 0.5) | 1.4 m × 1.1 m moving | §7.8, §13.0.1 | C | owner | final | `LICENSES.md` 2026-12-19 |
| `obs_scooter_warn` | Scooter lane-edge telegraph arrow & horn badge | 136 × 80 | (0.5, 0.5) | n/a (telegraph) | §7.8, §13.0.1 | C | owner | final | `LICENSES.md` 2026-12-19 |
| `obs_scooter_horn` | Scooter telegraph horn badge (pairs with the arrow) | 72 × 56 | (0.5, 0.5) | n/a (telegraph) | §7.8, §13.0.1 | C | owner | final | `LICENSES.md` 2026-12-19 |
| `obs_barrel` | Rolling wooden barrel (medium, 1 lane) | 84 × 84 | (0.5, 0.5) | 1 lane × 1.4 m | §7.8, §13.0.1 | C | owner | final | `LICENSES.md` 2026-12-19 |

---

## 3. Biomes & Backgrounds (Batches A & E)

| Key | Description | Size (px) | Anchor | Hitbox | GDD Ref | Batch | Method | Status | License Entry |
|---|---|---|---|---|---|---|---|---|---|
| `bg_downtown_road` | Tileable 3-lane Downtown road strip + curbs | 540 × 960 | (0, 0) | n/a (background) | §13, §13.3 | A | owner | final | `LICENSES.md` 2026-12-18 |
| `bg_downtown_props` | Downtown sidewalk props (hydrants, café tables, bins) — design bakes props into the road tile | 96 × 96 | (0.5, 0.5) | n/a (side props) | §13 | C | owner | final | n/a: props are part of `bg_downtown_road` (design bakes them into the tile) |
| `bg_harbor_road` | Tileable 3-lane Harbor boardwalk/pier strip | 540 × 960 | (0, 0) | n/a (background) | §13, §13.3 | E | owner | received | `LICENSES.md` 2026-12-19 |
| `bg_harbor_props` | Harbor side props (crates, bollards, life buoys) — design bakes props into the road tile | 96 × 96 | (0.5, 0.5) | n/a (side props) | §13, §13.3 | E | owner | received | n/a: props are part of `bg_harbor_road` (design bakes them into the tile) |
| `bg_highway_road` | Tileable 3-lane Highway asphalt strip | 540 × 960 | (0, 0) | n/a (background) | §13, §13.3 | E | owner | received | `LICENSES.md` 2026-12-19 |
| `bg_highway_props` | Highway side props (cones, guardrails, signs) — design bakes props into the road tile | 96 × 96 | (0.5, 0.5) | n/a (side props) | §13, §13.3 | E | owner | received | n/a: props are part of `bg_highway_road` (design bakes them into the tile) |
| `bg_downtown_to_harbor` | Kerb-gate tile joining two biomes (Downtown to Harbor) | 540 × 960 | (0, 0) | n/a (background) | §13, §13.3 | E | owner | received | `LICENSES.md` 2026-12-19 |
| `bg_harbor_to_highway` | Kerb-gate tile joining two biomes (Harbor to Highway) | 540 × 960 | (0, 0) | n/a (background) | §13, §13.3 | E | owner | received | `LICENSES.md` 2026-12-19 |
| `bg_highway_to_downtown` | Kerb-gate tile joining two biomes (Highway to Downtown) | 540 × 960 | (0, 0) | n/a (background) | §13, §13.3 | E | owner | received | `LICENSES.md` 2026-12-19 |

---

## 4. UI & Icons (Batch D)

| Key | Description | Size (px) | Anchor | Hitbox | GDD Ref | Batch | Method | Status | License Entry |
|---|---|---|---|---|---|---|---|---|---|
| `ui_tray_barrier` | Bottom tray icon: Barrier | 64 × 64 | (0.5, 0.5) | 80 × 80 touch target | §10.2, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_tray_oil` | Bottom tray icon: Oil slick | 64 × 64 | (0.5, 0.5) | 80 × 80 touch target | §10.2, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_tray_van` | Bottom tray icon: Delivery van | 64 × 64 | (0.5, 0.5) | 80 × 80 touch target | §10.2, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_tray_dog` | Bottom tray icon: Stray dog | 64 × 64 | (0.5, 0.5) | 80 × 80 touch target | §10.2, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_tray_scooter` | Bottom tray icon: Scooter | 64 × 64 | (0.5, 0.5) | 80 × 80 touch target | §10.2, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_tray_barrel` | Bottom tray icon: Rolling barrel | 64 × 64 | (0.5, 0.5) | 80 × 80 touch target | §10.2, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_pw_double` | Power-up icon: Double Score | 64 × 64 | (0.5, 0.5) | 88 px hold slot | §7.11, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_pw_chaos` | Power-up icon: Chaos Surge | 64 × 64 | (0.5, 0.5) | 88 px hold slot | §7.11, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_pw_sprint` | Power-up icon: Sprint | 64 × 64 | (0.5, 0.5) | 88 px hold slot | §7.11, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_pw_radar` | Power-up icon: Radar | 64 × 64 | (0.5, 0.5) | 88 px hold slot | §7.11, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_btn_play` | Primary Play button frame | 96 × 96 | (0.5, 0.5) | 280 × 72 | §10.1, §13 | D | owner | final | n/a: built in code from the design tokens (handoff board 22: "build text live"; 9-slice and bars as shapes) |
| `ui_btn_pause` | Top-left Pause icon button | 64 × 64 | (0.5, 0.5) | 64 × 64 | §10.2, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_btn_sound_on` | Sound enabled icon | 64 × 64 | (0.5, 0.5) | 56 × 56 | §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_btn_sound_off` | Sound muted icon | 64 × 64 | (0.5, 0.5) | 56 × 56 | §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_coin` | Loot coin icon (HUD + road) | 64 × 64 | (0.5, 0.5) | 0.8 m auto-collect | §7.10, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_crate` | Power-up crate on road | 44 × 44 | (0.5, 0.5) | 1.0 m auto-collect | §7.10, §13 | D | agent-svg | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_play` | Play glyph | 64 × 64 | (0.5, 0.5) | parent button | §10, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_booster` | Score Booster item | 64 × 64 | (0.5, 0.5) | parent button | §10, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_multiplier` | Multiplier badge | 64 × 64 | (0.5, 0.5) | parent button | §10, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_back` | Back button glyph | 64 × 64 | (0.5, 0.5) | parent button | §10, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_close` | Close button glyph | 64 × 64 | (0.5, 0.5) | parent button | §10, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_arrow` | Arrow (points up; Radar turns it down) | 64 × 64 | (0.5, 0.5) | parent button | §10, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_ad` | Rewarded-ad marker | 64 × 64 | (0.5, 0.5) | parent button | §10, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_check` | Done tick | 64 × 64 | (0.5, 0.5) | parent button | §10, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_chaos_regen` | Chaos regen upgrade | 64 × 64 | (0.5, 0.5) | parent button | §10, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_chaos_cap` | Chaos cap upgrade | 64 × 64 | (0.5, 0.5) | parent button | §10, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_chaser_head` | Chef Bruno head (gap meter) | 64 × 64 | (0.5, 0.5) | parent button | §10, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_thief_head` | Pip head (gap meter) | 64 × 64 | (0.5, 0.5) | parent button | §10, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_settings` | Settings gear | 64 × 64 | (0.5, 0.5) | parent button | §10, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_key` | Revive key icon | 64 × 64 | (0.5, 0.5) | n/a (UI) | §9.1, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_heat` | Heat meter flame pip | 64 × 64 | (0.5, 0.5) | n/a (HUD) | §10.2, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_lock` | Locked obstacle padlock | 64 × 64 | (0.5, 0.5) | n/a (UI) | §9.3, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_icon_safetynet` | Safety Net shield/net icon | 64 × 64 | (0.5, 0.5) | n/a (UI) | §7.12, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_mission_icons` | Mission category badges (bust, distance, trap, coin) | 64 × 64 | (0.5, 0.5) | n/a (UI) | §9.2, §13 | D | owner | final | `LICENSES.md` 2026-12-19 |
| `ui_gap_bar` | Vertical 0–30 m gap bar + Chaser/Runner pips | 40 × 424 | (0, 0) | n/a (HUD) | §10.2, §13 | D | owner | final | n/a: built in code from the design tokens (handoff board 22: "build text live"; 9-slice and bars as shapes) |
| `ui_chaos_bar` | Bottom Chaos meter frame + fill | 96 × 34 | (0, 0.5) | n/a (HUD) | §10.2, §13 | D | owner | final | n/a: built in code from the design tokens (handoff board 22: "build text live"; 9-slice and bars as shapes) |

---

## 5. Visual FX (Batch F)

| Key | Description | Size (px) | Anchor | Hitbox | GDD Ref | Batch | Method | Status | License Entry |
|---|---|---|---|---|---|---|---|---|---|
| `fx_dust_puff` | Landing/switch dust puff particle (pooled) | 96 × 64 | (0.5, 0.5) | n/a (FX) | §10.3, §13 | F | agent-svg | placeholder | Pending Batch F |
| `fx_hit_star` | Comic stumble hit star particle | 128 × 120 | (0.5, 0.5) | n/a (FX) | §10.3, §13 | F | agent-svg | placeholder | Pending Batch F |
| `fx_coin_burst` | Coin pop/collect burst sprite | 160 × 160 | (0.5, 0.5) | n/a (FX) | §10.3, §13 | F | agent-svg | placeholder | Pending Batch F |
| `fx_drop_shadow` | Ground drop target shadow marker (0.30 s drop) | 152 × 64 | (0.5, 0.5) | n/a (FX) | §7.5, §13 | F | agent-svg | placeholder | Pending Batch F |
| `fx_drop_zone` | Drop-zone highlight — not used; the fixed 13 m marker is drawn in code (DECISIONS 2026-12-18) | 524 × 360 | (0.5, 0.5) | n/a (FX) | §7.5, §13 | F | agent-svg | placeholder | Pending Batch F |
| `fx_danger_vignette` | Red edge escape-danger overlay (`gap >= 20 m`) | 540 × 960 | (0, 0) | n/a (FX) | §7.1, §10.3 | F | agent-svg | placeholder | Pending Batch F |
| `fx_radar_arrow` | Radar intended-lane arrow indicator | 64 × 64 | (0.5, 0.5) | n/a (FX) | §7.11 | F | agent-svg | placeholder | Pending Batch F |

---

## 6. Sound Effects (Batch B)

All procedural SFX exported as WAV under 50 KB each (DECISIONS 2026-12-18) (`AGENTS.md` §10, GDD §14).

| Key | Description | Spec | Anchor | Hitbox | GDD Ref | Batch | Method | Status | License Entry |
|---|---|---|---|---|---|---|---|---|---|
| `ui_tap` | UI button tap click | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/ui_tap.wav`) |
| `ui_back` | UI back/cancel chirp | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/ui_back.wav`) |
| `ui_buzz` | Invalid placement / low chaos buzz | WAV < 50 KB | n/a | n/a | §7.5, §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/ui_buzz.wav`) |
| `drop_barrier` | Barrier landing thud | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/drop_barrier.wav`) |
| `drop_oil` | Oil slick splash | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/drop_oil.wav`) |
| `drop_van` | Delivery van heavy thump | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/drop_van.wav`) |
| `drop_dog` | Stray dog paw drop | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/drop_dog.wav`) |
| `drop_scooter` | Scooter drop cue | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/drop_scooter.wav`) |
| `drop_barrel` | Rolling barrel wood thud | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/drop_barrel.wav`) |
| `dog_bark` | Stray dog bark telegraph (sound; shares its key with the sprite, separate Phaser caches) | WAV < 50 KB | n/a | n/a | §13.0.1, §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/dog_bark.wav`) |
| `scooter_horn` | Scooter horn telegraph | WAV < 50 KB | n/a | n/a | §7.8, §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/scooter_horn.wav`) |
| `van_horn` | Delivery van horn | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/van_horn.wav`) |
| `stumble` | Runner stumble comic impact | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/stumble.wav`) |
| `slip` | Runner oil slip slide | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/slip.wav`) |
| `bust_jingle` | Bust fanfare jingle | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/bust_jingle.wav`) |
| `escape_sting` | Escape / run over sting | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/escape_sting.wav`) |
| `coin` | Coin pickup chime | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/coin.wav`) |
| `crate` | Crate pickup pop | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/crate.wav`) |
| `power_up` | Power-up activation chime | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/power_up.wav`) |
| `star` | Mission / bonus star chime | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/star.wav`) |
| `upgrade_buy` | Shop / upgrade purchase chime | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/upgrade_buy.wav`) |
| `countdown_go` | Run start countdown cue | WAV < 50 KB | n/a | n/a | §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/countdown_go.wav`) |
| `heartbeat` | Escape danger pulse (`gap >= 20 m`) | WAV < 50 KB | n/a | n/a | §10.3, §14 | B | sfx-procedural | final | `LICENSES.md` 2026-12-19 (`assets/audio/heartbeat.wav`) |

---

## 7. Music Loops (Batch G)

| Key | Description | Spec | Anchor | Hitbox | GDD Ref | Batch | Method | Status | License Entry |
|---|---|---|---|---|---|---|---|---|---|
| `bgm_menu` | Upbeat comic caper-chase menu loop | OGG 30–60 s, ≤ 1 MB | n/a | n/a | §14 | G | ai-music | placeholder | Pending Batch G |
| `bgm_run_base` | Brass & bass funk chase loop (base layer) | OGG 30–60 s, ≤ 1 MB | n/a | n/a | §14 | G | ai-music | placeholder | Pending Batch G |
| `bgm_run_heat6` | Extra percussion/brass layer unlocked at Heat 6 | OGG 30–60 s, ≤ 1 MB | n/a | n/a | §14 | G | ai-music | placeholder | Pending Batch G |
| `bgm_run_heat12` | High-intensity top layer unlocked at Heat 12 | OGG 30–60 s, ≤ 1 MB | n/a | n/a | §14 | G | ai-music | placeholder | Pending Batch G |

---

## 8. Store Kit (Batch H)

| Key | Description | Size (px) | Anchor | Hitbox | GDD Ref | Batch | Method | Status | License Entry |
|---|---|---|---|---|---|---|---|---|---|
| `store_icon` | Store app icon featuring Pip & Golden Donut | 1024 × 1024 | n/a | n/a | §13.3, §19 | H | ai-image | placeholder | Pending Batch H |
| `store_cover` | Promotional landscape cover art | 1920 × 1080 | n/a | n/a | §13.3, §19 | H | ai-image | placeholder | Pending Batch H |
| `store_screenshots` | Portrait in-game screenshots (×4) | 540 × 960 | n/a | n/a | §13.1, §13.3 | H | owner | placeholder | Pending Batch H |
| `store_clip` | Gameplay capture clip (15–30 s) | 540 × 960 | n/a | n/a | §13.3 | H | owner | placeholder | Pending Batch H |
