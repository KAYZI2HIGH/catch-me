# Catch Me — Asset Manifest

**Status:** Draft for Phase 2 owner gate approval (`AGENTS.md` §10.1, §12.1).
All visual items are currently represented by flat-coloured placeholder geometry at final size until their respective production batch (`A`–`H`) begins (`AGENTS.md` §10.1 #2).

## Legend
- **Method:** `agent-svg` | `ai-image` | `sfx-procedural` | `ai-music` | `cc0` | `owner`
- **Status:** `placeholder` | `requested` | `received` | `final`

---

## 1. Characters (Batches A & C)

| Key | Description | Size (px) | Anchor | Hitbox | GDD Ref | Batch | Method | Status | License Entry |
|---|---|---|---|---|---|---|---|---|---|
| `thief_run_01` | Pip (raccoon thief) 4–6 frame run rig (separable parts) | 64 × 64 | (0.5, 0.7) | 1.0 m × 1.0 m (1 lane) | §13, §13.0.1 | A | agent-svg | placeholder | Pending Batch A |
| `thief_switch` | Pip lane-switch lean pose (mirrored L/R) | 64 × 64 | (0.5, 0.7) | 1.0 m × 1.0 m | §13, §13.0.1 | A | agent-svg | placeholder | Pending Batch A |
| `thief_jump` | Pip airborne jump pose + ground shadow | 64 × 72 | (0.5, 0.7) | Low-obstacle bypass | §13, §13.0.1 | A | agent-svg | placeholder | Pending Batch A |
| `thief_stumble` | Pip forward-pitch stumble & recovery pose | 68 × 68 | (0.5, 0.7) | 1.0 m × 1.0 m | §13, §13.0.1 | A | agent-svg | placeholder | Pending Batch A |
| `thief_slip` | Pip oil-slip arms-spread balance pose | 68 × 68 | (0.5, 0.7) | 1.0 m × 1.0 m | §13, §13.0.1 | C | agent-svg | placeholder | Pending Batch C |
| `thief_spooked` | Pip dog-spook head-snap & forced shift pose | 68 × 68 | (0.5, 0.7) | 1.0 m × 1.0 m | §13, §13.0.1 | C | agent-svg | placeholder | Pending Batch C |
| `thief_busted` | Pip comic collar-grabbed pose | 72 × 72 | (0.5, 0.7) | n/a (bust hold) | §13, §13.0.1 | C | agent-svg | placeholder | Pending Batch C |
| `thief_variant_hat` | Cosmetic thief hat/scarf variant overlays (×3) | 64 × 64 | (0.5, 0.7) | n/a (cosmetic) | §7.9, §13 | C | agent-svg | placeholder | Pending Batch C |
| `chaser_run_01` | Chef Bruno 4–6 frame pursuit run rig | 76 × 76 | (0.5, 0.7) | 1.2 m × 1.2 m | §13, §13.0.1 | C | agent-svg | placeholder | Pending Batch C |
| `chaser_grab` | Chef Bruno collar-grab contact pose | 84 × 76 | (0.5, 0.7) | n/a (bust hold) | §13, §13.0.1 | C | agent-svg | placeholder | Pending Batch C |
| `chaser_satisfied` | Chef Bruno brief satisfied/proud pose | 76 × 76 | (0.5, 0.7) | n/a (bust transition) | §13, §13.0.1 | C | agent-svg | placeholder | Pending Batch C |
| `dog_run_01` | Stray dog energetic run cycle (4–6 frames) | 56 × 56 | (0.5, 0.6) | 1.0 m × 1.0 m (2 m spook) | §7.8, §13.0.1 | C | agent-svg | placeholder | Pending Batch C |
| `dog_bark` | Stray dog bark/spook lunge pose | 60 × 60 | (0.5, 0.6) | 2.0 m spook radius | §7.8, §13.0.1 | C | agent-svg | placeholder | Pending Batch C |

---

## 2. Obstacles & Effects (Batches A & C)

| Key | Description | Size (px) | Anchor | Hitbox | GDD Ref | Batch | Method | Status | License Entry |
|---|---|---|---|---|---|---|---|---|---|
| `obs_barrier` | Street sawhorse barrier (low, 1 lane) | 120 × 44 | (0.5, 0.5) | 1 lane × 1.0 m | §7.8, §13 | A | agent-svg | placeholder | Pending Batch A |
| `obs_barrier_break` | Barrier break-apart shards | 120 × 60 | (0.5, 0.5) | n/a (FX) | §7.6, §13 | C | agent-svg | placeholder | Pending Batch C |
| `obs_oil` | Puddle oil slick (low, 1 lane) | 110 × 64 | (0.5, 0.5) | 1 lane × 1.4 m | §7.8, §13 | C | agent-svg | placeholder | Pending Batch C |
| `obs_oil_dry` | Oil dry-up shrink/puff frame | 110 × 64 | (0.5, 0.5) | n/a (FX) | §13 | C | agent-svg | placeholder | Pending Batch C |
| `obs_van` | Yellow delivery van (tall, 2 lanes, wheel anim) | 290 × 120 | (0.5, 0.5) | 2 lanes × 2.8 m | §7.8, §13.0.1 | C | agent-svg | placeholder | Pending Batch C |
| `obs_scooter` | Delivery scooter + rider (tall, crosses 3 lanes) | 88 × 52 | (0.5, 0.5) | 1.4 m × 1.1 m moving | §7.8, §13.0.1 | C | agent-svg | placeholder | Pending Batch C |
| `obs_scooter_warn` | Scooter lane-edge telegraph arrow & horn badge | 56 × 56 | (0.5, 0.5) | n/a (telegraph) | §7.8, §13.0.1 | C | agent-svg | placeholder | Pending Batch C |
| `obs_barrel` | Rolling wooden barrel (medium, 1 lane) | 72 × 72 | (0.5, 0.5) | 1 lane × 1.4 m | §7.8, §13.0.1 | C | agent-svg | placeholder | Pending Batch C |

---

## 3. Biomes & Backgrounds (Batches A & E)

| Key | Description | Size (px) | Anchor | Hitbox | GDD Ref | Batch | Method | Status | License Entry |
|---|---|---|---|---|---|---|---|---|---|
| `bg_downtown_road` | Tileable 3-lane Downtown road strip + curbs | 540 × 480 | (0, 0) | n/a (background) | §13, §13.3 | A | agent-svg | placeholder | Pending Batch A |
| `bg_downtown_props` | Downtown sidewalk props (hydrants, café tables, bins) | 96 × 96 | (0.5, 0.5) | n/a (side props) | §13 | C | agent-svg | placeholder | Pending Batch C |
| `bg_harbor_road` | Tileable 3-lane Harbor boardwalk/pier strip | 540 × 480 | (0, 0) | n/a (background) | §13, §13.3 | E | agent-svg | placeholder | Pending Batch E |
| `bg_harbor_props` | Harbor side props (crates, bollards, life buoys) | 96 × 96 | (0.5, 0.5) | n/a (side props) | §13, §13.3 | E | agent-svg | placeholder | Pending Batch E |
| `bg_highway_road` | Tileable 3-lane Highway asphalt strip | 540 × 480 | (0, 0) | n/a (background) | §13, §13.3 | E | agent-svg | placeholder | Pending Batch E |
| `bg_highway_props` | Highway side props (cones, guardrails, signs) | 96 × 96 | (0.5, 0.5) | n/a (side props) | §13, §13.3 | E | agent-svg | placeholder | Pending Batch E |

---

## 4. UI & Icons (Batch D)

| Key | Description | Size (px) | Anchor | Hitbox | GDD Ref | Batch | Method | Status | License Entry |
|---|---|---|---|---|---|---|---|---|---|
| `ui_tray_barrier` | Bottom tray icon: Barrier | 76 × 76 | (0.5, 0.5) | 80 × 80 touch target | §10.2, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_tray_oil` | Bottom tray icon: Oil slick | 76 × 76 | (0.5, 0.5) | 80 × 80 touch target | §10.2, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_tray_van` | Bottom tray icon: Delivery van | 76 × 76 | (0.5, 0.5) | 80 × 80 touch target | §10.2, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_tray_dog` | Bottom tray icon: Stray dog | 76 × 76 | (0.5, 0.5) | 80 × 80 touch target | §10.2, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_tray_scooter` | Bottom tray icon: Scooter | 76 × 76 | (0.5, 0.5) | 80 × 80 touch target | §10.2, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_tray_barrel` | Bottom tray icon: Rolling barrel | 76 × 76 | (0.5, 0.5) | 80 × 80 touch target | §10.2, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_pw_double` | Power-up icon: Double Score | 72 × 72 | (0.5, 0.5) | 88 px hold slot | §7.11, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_pw_chaos` | Power-up icon: Chaos Surge | 72 × 72 | (0.5, 0.5) | 88 px hold slot | §7.11, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_pw_sprint` | Power-up icon: Sprint | 72 × 72 | (0.5, 0.5) | 88 px hold slot | §7.11, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_pw_radar` | Power-up icon: Radar | 72 × 72 | (0.5, 0.5) | 88 px hold slot | §7.11, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_btn_play` | Primary Play button frame | 280 × 72 | (0.5, 0.5) | 280 × 72 | §10.1, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_btn_pause` | Top-left Pause icon button | 48 × 48 | (0.5, 0.5) | 64 × 64 | §10.2, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_btn_sound_on` | Sound enabled icon | 44 × 44 | (0.5, 0.5) | 56 × 56 | §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_btn_sound_off` | Sound muted icon | 44 × 44 | (0.5, 0.5) | 56 × 56 | §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_icon_coin` | Loot coin icon (HUD + road) | 32 × 32 | (0.5, 0.5) | 0.8 m auto-collect | §7.10, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_icon_crate` | Power-up crate on road | 44 × 44 | (0.5, 0.5) | 1.0 m auto-collect | §7.10, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_icon_key` | Revive key icon | 32 × 32 | (0.5, 0.5) | n/a (UI) | §9.1, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_icon_heat` | Heat meter flame pip | 28 × 32 | (0.5, 0.5) | n/a (HUD) | §10.2, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_icon_lock` | Locked obstacle padlock | 32 × 32 | (0.5, 0.5) | n/a (UI) | §9.3, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_icon_safetynet` | Safety Net shield/net icon | 48 × 48 | (0.5, 0.5) | n/a (UI) | §7.12, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_mission_icons` | Mission category badges (bust, distance, trap, coin) | 40 × 40 | (0.5, 0.5) | n/a (UI) | §9.2, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_gap_bar` | Vertical 0–30 m gap bar + Chaser/Runner pips | 36 × 420 | (0.5, 0.5) | n/a (HUD) | §10.2, §13 | D | agent-svg | placeholder | Pending Batch D |
| `ui_chaos_bar` | Bottom Chaos meter frame + fill | 500 × 24 | (0.5, 0.5) | n/a (HUD) | §10.2, §13 | D | agent-svg | placeholder | Pending Batch D |

---

## 5. Visual FX (Batch F)

| Key | Description | Size (px) | Anchor | Hitbox | GDD Ref | Batch | Method | Status | License Entry |
|---|---|---|---|---|---|---|---|---|---|
| `fx_dust_puff` | Landing/switch dust puff particle (pooled) | 32 × 32 | (0.5, 0.5) | n/a (FX) | §10.3, §13 | F | agent-svg | placeholder | Pending Batch F |
| `fx_hit_star` | Comic stumble hit star particle | 28 × 28 | (0.5, 0.5) | n/a (FX) | §10.3, §13 | F | agent-svg | placeholder | Pending Batch F |
| `fx_coin_burst` | Coin pop/collect burst sprite | 24 × 24 | (0.5, 0.5) | n/a (FX) | §10.3, §13 | F | agent-svg | placeholder | Pending Batch F |
| `fx_drop_shadow` | Ground drop target shadow marker (0.30 s drop) | 96 × 48 | (0.5, 0.5) | n/a (FX) | §7.5, §13 | F | agent-svg | placeholder | Pending Batch F |
| `fx_drop_zone` | Valid 4–13 m drop zone border/tint strip | 524 × 360 | (0.5, 0.5) | n/a (FX) | §7.5, §13 | F | agent-svg | placeholder | Pending Batch F |
| `fx_danger_vignette` | Red edge escape-danger overlay (`gap >= 20 m`) | 540 × 960 | (0, 0) | n/a (FX) | §7.1, §10.3 | F | agent-svg | placeholder | Pending Batch F |
| `fx_radar_arrow` | Radar intended-lane arrow indicator | 48 × 48 | (0.5, 0.5) | n/a (FX) | §7.11 | F | agent-svg | placeholder | Pending Batch F |

---

## 6. Sound Effects (Batch B)

All procedural SFX exported as OGG/MP3 under 50 KB each (`AGENTS.md` §10, GDD §14).

| Key | Description | Spec | Anchor | Hitbox | GDD Ref | Batch | Method | Status | License Entry |
|---|---|---|---|---|---|---|---|---|---|
| `ui_tap` | UI button tap click | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `ui_back` | UI back/cancel chirp | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `ui_buzz` | Invalid placement / low chaos buzz | OGG < 50 KB | n/a | n/a | §7.5, §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `drop_barrier` | Barrier landing thud | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `drop_oil` | Oil slick splash | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `drop_van` | Delivery van heavy thump | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `drop_dog` | Stray dog paw drop | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `drop_scooter` | Scooter drop cue | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `drop_barrel` | Rolling barrel wood thud | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `dog_bark` | Stray dog bark telegraph | OGG < 50 KB | n/a | n/a | §13.0.1, §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `scooter_horn` | Scooter horn telegraph | OGG < 50 KB | n/a | n/a | §7.8, §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `van_horn` | Delivery van horn | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `stumble` | Runner stumble comic impact | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `slip` | Runner oil slip slide | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `bust_jingle` | Bust fanfare jingle | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `escape_sting` | Escape / run over sting | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `coin` | Coin pickup chime | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `crate` | Crate pickup pop | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `power_up` | Power-up activation chime | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `star` | Mission / bonus star chime | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `upgrade_buy` | Shop / upgrade purchase chime | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `countdown_go` | Run start countdown cue | OGG < 50 KB | n/a | n/a | §14 | B | sfx-procedural | placeholder | Pending Batch B |
| `heartbeat` | Escape danger pulse (`gap >= 20 m`) | OGG < 50 KB | n/a | n/a | §10.3, §14 | B | sfx-procedural | placeholder | Pending Batch B |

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
| `store_icon` | Store app icon featuring Pip & Golden Donut | 512 × 512 | n/a | n/a | §13.3, §19 | H | ai-image | placeholder | Pending Batch H |
| `store_cover` | Promotional landscape cover art | 1280 × 720 | n/a | n/a | §13.3, §19 | H | ai-image | placeholder | Pending Batch H |
| `store_screenshots` | Portrait in-game screenshots (×4) | 540 × 960 | n/a | n/a | §13.1, §13.3 | H | owner | placeholder | Pending Batch H |
| `store_clip` | Gameplay capture clip (15–30 s) | 540 × 960 | n/a | n/a | §13.3 | H | owner | placeholder | Pending Batch H |
