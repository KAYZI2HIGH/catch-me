# Design Import — Reconciliation

Status: **inspection only.** Nothing from the design has been integrated, no gameplay value has changed, and no art has been redrawn. Every row marked ❗ below needs an owner decision before integration starts.

- **Design source:** Claude Design canvas `a2f093bf-53b1-4d51-9378-7f4d1121e775`, version `1797609564-22d8`, read 2026-12-18. 61 artboards. The numbers below come mainly from the handoff boards *21 Handoff, game assets*, *22 Handoff, UI, icons and effects*, *23 Handoff, layout and open points*, *2 Design tokens* and *14 Environment rules*, cross-checked against *HUD a* and *HUD h*.
- **GDD:** `docs/GDD.md` as of commit `62d35c6`.
- **Code:** commit `62d35c6`, the Phase 3 vertical slice with placeholder boxes.

Legend: ✅ all three agree · ⚠️ small or cosmetic difference · ❗ conflict that needs a decision · — not defined or not built yet.

## 1. World geometry

| Item | GDD | As-built code (file → constant) | Design handoff | |
|---|---|---|---|---|
| Canvas size | 540 × 960, FIT, letterboxed (§7.1) | `src/view/keys.ts` → `LOGICAL_WIDTH` 540, `LOGICAL_HEIGHT` 960; `src/core/tuning.ts` → `LOGICAL_WIDTH_PX`, `LOGICAL_HEIGHT_PX`; `src/main.ts` → `scale.mode: Phaser.Scale.FIT` | 540 × 960 (tokens) | ✅ |
| Lane width | 180 px (§7.1) | `tuning.ts` → `LANE_WIDTH_PX` 180 | 180 implied by lane centres | ✅ |
| Lane centres | x 90, 270, 450 (§7.1) | Computed inline as `LANE_WIDTH_PX * lane + LANE_WIDTH_PX / 2` in `src/view/scenes/Game.ts` (`renderSnapshot`) and `src/view/ui/GameHud.ts` (`update`); no named constant | `lane_x` 90, 270, 450 | ✅ |
| Pixels per metre | 40 (§7.1) | `tuning.ts` → `PIXELS_PER_METER` 40 | `metre` 40 px | ✅ |
| Runner y | 640 (§7.1) | `tuning.ts` → `RUNNER_SCREEN_Y` 640 | `thief_y` 640 | ✅ |
| Visible ahead / behind | 16 m / 8 m (§7.1) | `tuning.ts` → `VISIBLE_AHEAD_M` 16, `VISIBLE_BEHIND_M` 8 | Not stated; follows from y 640 at 40 px/m (16 m / 8 m) | ✅ |
| Drop point / drop zone | **Fixed 13 m ahead, screen y 120**, plus a horizontal marker (§7.5, DECISIONS 2026-12-16) | `tuning.ts` → `OBSTACLE_DEPLOY_DISTANCE_M` 13; `Game.ts` → `deploymentPointY` = 640 − 13 × 40 = 120, drawn as a teal 524 × 8 bar at 28% alpha | `drop_zone_y` **120 to 480 ("13 m to 4 m ahead")**, a full-width yellow 540 × 360 band at 16% alpha (`fx_drop_zone`, *HUD h*) | ❗ The design follows the older variable-distance rule. Under the current rule, a band from 4 m to 13 m tells the player taps lower down mean something when they don't. |
| Chaser visible gap | ≤ 8 m (§7.1) | `tuning.ts` → `CHASER_VISIBLE_GAP_M` 8 | `chaser_visible_gap` 8 m or less | ✅ |
| Danger vignette | gap ≥ 20 m (§7.1) | `tuning.ts` → `DANGER_VIGNETTE_GAP_M` 20 | `danger_gap` 20 m or more | ✅ |
| Escape gap | 30 m (§7.2) | `tuning.ts` → `ESCAPE_GAP_M` 30 | `escape_gap` 30 m | ✅ |
| Drop animation | 0.30 s (§7.5) | `tuning.ts` → `DROP_ANIMATION_S` 0.3; obstacle box scales 0.15 → 1 | `t_drop` 300 ms, quad in; `obs_shadow` scales 0.5 → 1 | ⚠️ Same timing; the design animates a shadow instead of the obstacle. Cosmetic only. |
| Biome lengths | 1,000 m each: Downtown 0, Harbor 1,000, Highway 2,000, repeat at 3,000 (§13) | `tuning.ts` → `BIOME_LENGTH_M` 1000 (not rendered yet) | "Suggested": Harbor 500 m, Highway 1,200 m, Downtown 2,000 m | ❗ The designer labels these a suggestion. Adopting them changes the GDD. |
| Background tile height | Not specified | `docs/ASSETS.md` → `bg_*_road` 540 × 480; code draws one flat road rectangle plus two solid lane lines in `Game.ts` (no tiling) | `env_*` 540 × 960, anchor (0, 0), repeats every 960 px; transition tiles 540 × 960, played once | ⚠️ The manifest size changes from 480 to 960. |
| Lane markings | — | Two solid 4 px lines at x 180 and 360 (`Game.ts`) | Per-biome dashes: Downtown 48 on / 48 off, 8 wide; Harbor 24 / 56, 12 wide; Highway 80 / 80, 8 wide (baked into the tiles) | ⚠️ Fine once the tiles are in. |

## 2. HUD positions and sizes (top-left x, y on the 540 × 960 canvas unless noted)

The design moves several HUD exclusion zones. `src/view/placement.ts` uses those zones to ignore taps on the HUD, so any HUD move must update `placement.ts` in the same change.

| Element | GDD §10.2 | As-built code | Design (board 23) | |
|---|---|---|---|---|
| Pause | Top left | `GameHud.ts` constructor: `createTextButton` centred (56, 40), 88 × 44, label "II" | `btn_pause` (8, 8), 80 × 80 hit area, 64 × 64 visible tile | ⚠️ Taller hit area; still inside the code's top tap-block (y ≤ 110). |
| Score + multiplier | Top centre, y 40 | `scoreText` centred (270, 40), a single string `"score  xM"` | `txt_score` + `chip_multiplier` box (110, 10), 320 × 60, centred (270, 40); separate multiplier chip | ⚠️ |
| Coins | Top right | `coinsText` right-aligned at (520, 40) | `chip_coins` (432, 18), 100 × 44, grows left | ⚠️ |
| Heat meter | Top centre, y 90 | `heatText` "HEAT n" centred (270, 86) | `heat_meter` (180, 72), 180 × 40, centre y 92, 5 flame pips | ⚠️ The design shows 5 pips, but heat goes past 12 (§7.4). How pips show heat above 5 is undefined. |
| Gap meter | Left edge, y 140–560 (14 px/m) | `GameHud.ts` → `GAP_BAR_X` 24 (bar 16 wide, x 16–32), `GAP_BAR_TOP_Y` 140, `GAP_BAR_BOTTOM_Y` 560; `placement.ts` → `GAP_METER_RIGHT_X` 52, `GAP_METER_TOP_Y` 140, `GAP_METER_BOTTOM_Y` 560 | `gap_meter` (17, 143), 30 × 414; 0 m at y 536, 30 m at y 164 (**12.4 px/m**); asset `ui_gap_meter` 40 × 424 | ⚠️ Different scale and ends, inside the GDD band. Same zone order (red at top). |
| Safety Net badge | — (§7.12, Phase 5) | Not built | `badge_safety_net` (66, 116), 52 × 52 | — Phase 5. It sits partly over lane 0 (x 66–118); `placement.ts` would need a new exclusion zone. |
| Hold slot | Right edge, y 700, 88 px circle | Not drawn; tap zone only: `placement.ts` → `HOLD_SLOT_LEFT_X` 452, `HOLD_SLOT_TOP_Y` 656, `HOLD_SLOT_BOTTOM_Y` 744 | `power_slot` (434, 650), 100 × 100; 88 px circle centred (484, 700) | ⚠️ Tap zone must widen to x ≥ 434, y 650–750. |
| Obstacle tray | Bottom, y 800–870, up to 6 buttons, min 80 px | One button: `barrierBtnRect` centred (90, 825), 96 × 76 (below the 80 px minimum); tray backdrop centred (270, 868), 540 × 184 (y 776–960); `placement.ts` → `HUD_BOTTOM_TOP_Y` 776 | `tray_slot` 1–6 at (10 + 88·i, 790), 80 × 80, i.e. y 790–870; selected slot rises 10 px (to y 780) | ❗ The design moves the tray top from 800 to 790: 80 px slots don't fit in the GDD's 70 px band (800–870). The GDD band itself is inconsistent with its 80 px minimum. The code's 76 px button is also below the minimum. |
| Chaos meter | Bottom, y 880 | `GameHud.ts` → `CHAOS_BAR_WIDTH` 480; bar centred (270, 895), 480 × 24 (y 883–907); teal fill | `chaos_bar` (10, 878), 520 × 30 (y 878–908); purple fill `#9B6BDF` | ⚠️ Size and colour (the colour depends on the palette decision in §5). |
| Chaser arrow | "Arrow at the bottom edge" (§7.1) | `chaserArrow` triangle at (laneX, 760), 32 × 24; `placement.ts` → `CHASER_ARROW_TOP_Y` 744, `CHASER_ARROW_BOTTOM_Y` 776, half-width 20 | `chaser_arrow` (laneX − 22, 914), 44 × 44, i.e. y 914–958, below the chaos bar | ⚠️ The design follows the GDD's "bottom edge" more closely. The arrow moves into the already-blocked tray area, so the separate arrow tap zone can be removed. |
| Countdown / bust text | — | `countdownText` (270, 320), 56 px | `fx_bust_banner` 490 × 260 with baked lettering | ⚠️ Cosmetic. |
| Tutorial prompt | ≤ 6 words; first line "Tap the road to drop a barrier." (§10.4) | `Game.ts` → `getTutorialPrompt` returns the GDD line verbatim (7 words); text at (270, 130) | "Tap the road to drop." (5 words) | ❗ The GDD contradicts itself (its first line has 7 words, its limit is 6). The designer shortened it. |
| Danger vignette | Red pulse (§10.3) | Full-screen rectangle with an 18 px red stroke, alpha pulse; depth `FX` | `fx_vignette` 540 × 960, three stepped bands, 0.9 s pulse | ⚠️ Cosmetic. |

## 3. Sprites: frame size and anchor

The design's anchors are all (0.5, 0.5) and its hitboxes are in pixels. In the code, hit-testing is done in `core` in metres and lanes (for example `tuning.ts` → `BARRIER_HITBOX_HALF_M` 0.5, used in `src/core/obstacles/barrier.ts`). **The design's pixel hitboxes are visual guidance only and will not be wired into gameplay.** Sizes are logical px.

| Asset | GDD | Manifest (`docs/ASSETS.md`) | As-built code | Design handoff | |
|---|---|---|---|---|---|
| Thief run | 4–6 frame loop, 0.45–0.65 s (§13.0.1) | `thief_run_01` 64 × 64, anchor (0.5, 0.7) | `Game.ts` → `runnerBox` 48 × 48 rectangle at (laneX, 640), origin 0.5 | `thief_run_01..04` 128 × 144, anchor (0.5, 0.5), 4 frames at 12 fps (0.33 s/cycle) | ❗ 4 frames at 12 fps is a 0.33 s cycle, faster than the GDD's 0.45–0.65 s. 8–9 fps would match. Size doubles, and the anchor change moves the feet line. |
| Thief lane switch | Match 0.25 s | `thief_switch` 64 × 64 | — | `thief_lane_lean` 128 × 144, flip X | ⚠️ Key name differs. |
| Thief jump | Match 0.6 s airtime | `thief_jump` 64 × 72 | — | 128 × 144, hold pose | ⚠️ |
| Thief stumble | Match stun | `thief_stumble` 68 × 68 | Box tinted red plus "STUMBLE!" text | 128 × 144, hold pose | ⚠️ |
| Thief slip | Feet slide, torso tilts back, arms spread (§13.0.1) | `thief_slip` 68 × 68 | — | 160 × 160, **rotate 720°** | ❗ A double spin contradicts the GDD's slip description. |
| Thief spooked / busted | §13.0.1 | 68 × 68 / 72 × 72 | — | 128 × 144 / 220 × 220 | ⚠️ |
| Thief variants | 3 cosmetic variants (hat, scarf colour) (§7.9) | `thief_variant_hat` 64 × 64 | — | `thief_skin_cone/owl/crown` 128 × 160, plus `thief_head_back` "for smarter thieves" | ❗ `thief_head_back` hints that behaviour shows on the thief. The GDD says behaviour depends only on heat and variants are cosmetic. |
| Chaser run | 4–6 frames, 0.5–0.7 s | `chaser_run_01` 76 × 76, (0.5, 0.7) | Not drawn | `chaser_run_01..04` 112 × 160, (0.5, 0.5), 10 fps (0.4 s/cycle) | ⚠️ Cycle slightly fast (0.4 s against 0.5–0.7 s). |
| Chaser grab / satisfied | 0.8 s total | 84 × 76 / 76 × 76 | — | 112 × 160 each | ⚠️ |
| Dog run / bark | Spook within **2 m** (§7.8) | `dog_run_01` 56 × 56, `dog_bark` 60 × 60, (0.5, 0.6) | — | 80 × 112 (2 frames, 8 fps) / 96 × 112, bark "on thief within **3 m**" | ❗ The trigger distance differs. Keeping 2 m in core and playing the bark as a cosmetic tell at 3 m is possible, but that is a design call. |
| Barrier | 1 lane, low | `obs_barrier` 120 × 44, (0.5, 0.5) | `Game.ts` → barrier pool rectangle 120 × 44 | 168 × 64 (hitbox 150 × 28) | ⚠️ 168 of the lane's 180 px. |
| Oil | 1 lane, low | 110 × 64 | — | 156 × 116 | ⚠️ |
| Van | 2 lanes, tall | 290 × 120 | — | 344 × 232 (hitbox 320 × 110), side face visible | ⚠️ |
| Scooter | Crosses all 3 lanes | 88 × 52 | — | 92 × 144, side face visible | ⚠️ Portrait frame for a sideways-crossing vehicle; check orientation at integration. |
| Barrel | 1 lane | 72 × 72 | — | 84 × 84 | ⚠️ |
| Break / dry effects | Barrier breaks, oil dries (§7.6) | `obs_barrier_break`, `obs_oil_dry` | — | `_broken` for **all five** obstacles, fade 0.6 s | ⚠️ Extra art for van, scooter and barrel. The GDD only describes break and dry for barrier and oil. |
| Tray icon / slot | ≥ 80 px touch | `ui_tray_*` 76 × 76 | 96 × 76 rectangle | `ui_tray_slot` 80 × 80 + `icon_tray_*` 64 × 64 | ⚠️ |
| Hold slot | 88 px circle | Icons `ui_pw_*` 72 × 72 | — | `ui_power_slot` 100 × 100 + `icon_power_*` 64 × 64; arc timer via Phaser Graphics | ⚠️ |

**Key names:** the design uses its own naming (`env_downtown`, `thief_lane_lean`, `icon_tray_barrier`, `icon_power_*`, `obs_*_broken`, `ui_btn_primary`), while the manifest uses `bg_downtown_road`, `thief_switch`, `ui_tray_barrier`, `ui_pw_*`, `obs_barrier_break`, `ui_btn_play`. One set has to win. `view/keys.ts` and `ASSETS.md` must agree with it.

## 4. Fonts and text sizes

| Use | GDD | As-built code | Design | |
|---|---|---|---|---|
| Typeface | Not specified. AGENTS.md §2.6 and §14: **no external fonts** | `system-ui, -apple-system, sans-serif` everywhere | **Titan One** (display) and **Figtree** 600/700 (body), from Google Fonts | ❗ Loading from Google Fonts is forbidden. Bundling the files locally would work. Both are SIL OFL 1.1, but they need your approval (new assets, `LICENSES.md` entries, about 100–200 KB). |
| HUD score | Large | 30 px bold (`scoreText`) | `type_score` 50 px, 10 px outline | ⚠️ |
| Screen titles | — | 40 px bold ("THIEF ESCAPED!" in `GameOver.ts`) | `type_title` 38 px, 8 px outline | ⚠️ |
| Big buttons | — | 22 px bold (`src/view/ui/button.ts`) | `type_button_lg` 34–46 px; `type_button` 28 px | ⚠️ |
| Game Over score | — | 22 px (stats block in `GameOver.ts`) | `type_hero` 72 px | ⚠️ |
| Coins / heat / chips | — | 24 px / 18 px | `type_label` 20 px | ⚠️ |
| Tray cost | — | 15 px (barrier label) | `type_cost` 16 px | ⚠️ |
| Chaos label | — | 14 px ("CHAOS n/100") | `type_small` 16 px is the design's minimum | ⚠️ 14 px is below the design's minimum. |
| Countdown | — | 56 px, 6 px stroke | `type_banner` 88 px (bust banner) | ⚠️ |
| Tutorial | — | 22 px | `type_body` 18 px | ⚠️ |

## 5. Other conflicts the design introduces

| Topic | GDD / code | Design | |
|---|---|---|---|
| Palette | GDD §13: eight colours. `keys.ts` → `PALETTE` has those eight plus `UI_CARD` `#262844` (already outside the GDD) | Adds **`#6CC551`** (go/safe green) and **`#9B6BDF`** (chaos purple) | ❗ A palette change is a GDD change and needs a DECISIONS entry. `UI_CARD` should be resolved at the same time. |
| Chaos costs | GDD §7.8: barrier 20, oil 15, van 50, dog 35, scooter 40, barrel 30. `tuning.ts` → `OBSTACLES.*.chaosCost` matches | Mockups show 10, 15, 40, 20, 30, 25. The designer calls them placeholders | ✅ No action: keep the GDD values. Mockup numbers are display-only and will come from `tuning.ts`. |
| Depth order | `keys.ts` → `DEPTHS`: BACKGROUND, ROAD, DROP_ZONE, LOOT, OBSTACLES, CHARACTERS, FX, HUD, OVERLAY | road, marker, **oil**, obstacle, **thief, chaser**, effects, **vignette**, HUD, overlay; no loot layer | ⚠️ Needs sub-depths for oil below obstacles and the chaser above the thief, and a vignette slot between FX and HUD. Loot keeps its own layer. |
| Reject shake | §7.5: "tray button shakes" | `GameHud.ts` → `shakeReject`: x ± 8 px, 45 ms × 3 yoyo (~270 ms) | `t_shake` 250 ms, 3 cycles, 7° rotation | ⚠️ Cosmetic. |
| Bruno under the tray | Chaser visible at gap ≤ 8 m | Chaser not drawn yet | Drawn under the HUD; at 4–8 m the tray hides most of her, so the gap meter carries the warning | ⚠️ This already follows from the GDD geometry: the chaser sits at y = 640 + gap × 40, so she enters at the bottom edge at 8 m and is hidden under the tray (y ≥ 790) until the gap drops below about 3.75 m. Worth checking for readability in playtest. |
| Extra items not in the GDD | — | `prop_golden_donut`, `icon_score_booster`, `icon_settings`, `logo_catch_me`, a Settings screen, *Load failed* screen | ⚠️ Score booster, Settings and the load screen fit GDD §9.4/§10.1/§9.1. The golden donut has no GDD use. |
| Visual workarounds | §13: no gradients or soft shadows | Stepped vignette bands, solid 40% van shadow, oil "shine" as flat shapes, arc timer and text outlines done in code | ✅ Consistent with the style rules. |

## 6. Decisions needed before integration

1. **Drop zone (❗):** keep the fixed 13 m marker at y 120 and drop the design's 4–13 m band (recommended: it matches the current rule), or reopen the placement rule.
2. **Tray band (❗):** accept the design's y 790–870 for 80 px slots (recommended; the GDD band can't fit the 80 px minimum), and update GDD §10.2.
3. **Tutorial line (❗):** "Tap the road to drop." or another line of ≤ 6 words, and fix GDD §10.4.
4. **Palette (❗):** approve or reject `#6CC551` and `#9B6BDF`, and decide on the code's `UI_CARD` `#262844`.
5. **Fonts (❗):** bundle Titan One and Figtree locally (OFL, logged in `LICENSES.md`), or stay on system fonts.
6. **Biome distances (❗):** keep 1,000 m each, or adopt the design's 500 / 1,200 / 2,000 m.
7. **Animation timings (❗):** thief run 12 fps (0.33 s cycle) against the GDD's 0.45–0.65 s; slip as a 720° spin against the GDD's balance pose.
8. **Dog bark distance (❗):** 3 m in the design against the 2 m spook in GDD §7.8 (bark as a cosmetic tell at 3 m, or match at 2 m).
9. **`thief_head_back` "for smarter thieves" (❗):** drop it, or keep it purely cosmetic and unrelated to AI tier.
10. **Naming and sizes:** adopt the design's asset keys and frame sizes in `docs/ASSETS.md` and `view/keys.ts`, or map them onto the manifest's names.
11. **Phase scope:** the design covers batches A–H at once. AGENTS.md §10.1 #8 says one batch at a time, and Phase 4 starts with batch A (Pip run, switch, jump and stumble; barrier; Downtown road). Confirm that integration should start with the batch A subset only.
