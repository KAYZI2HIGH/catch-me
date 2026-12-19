# Asset Batch D — UI and icons

**Status:** announced and integrated 2026-12-19 (Phase 5). **Nothing for you to produce.** Source: your Claude Design canvas, board 15 "Icon set" (version `1797667563-06e7`), per the owner decision of 2026-12-19.

## What was made

`python scripts/extract-design.py <boards> D` cuts the 32 icons (64 × 64) into `assets/svg/`:

| Group | Files |
|---|---|
| Tray | `ui_tray_barrier`, `_oil`, `_van`, `_dog`, `_scooter`, `_barrel` |
| Power-ups | `ui_pw_double`, `ui_pw_chaos`, `ui_pw_sprint`, `ui_pw_radar` |
| HUD and meta | `ui_btn_pause`, `ui_btn_sound_on`, `ui_btn_sound_off`, `ui_icon_coin`, `ui_icon_key`, `ui_icon_heat`, `ui_icon_lock`, `ui_icon_safetynet`, `ui_mission_icons` |
| Extra icons on the board (manifest rows added) | play, score booster, multiplier, back, close, arrow, ad, check, chaos regen, chaos cap, Chef Bruno head, Pip head, settings |

The agent drew `ui_icon_crate` (44 × 44), which the canvas lacks. Buttons, panels, bars, tray slots and the gap meter are built in code from the design tokens, as handoff board 22 says, so `ui_btn_play`, `ui_gap_bar` and `ui_chaos_bar` have no files.

## In the game now

Tray icons and the padlock; power-up icons in the hold slot; pause tile; coin icon in the HUD and on the road; crate on the road; heat flames (dim when off, on a gold disc above heat 5); Bruno's and Pip's heads on the gap meter; the Radar arrow. The Menu, Missions, Shop and Results screens use the remaining icons when they are built next.

## Done when

- [x] Files cut, optimised, logged in `LICENSES.md`, manifest updated (status `received`).
- [x] Integrated in the game scene.
- [x] Owner approves the contact sheet and the in-game captures (2026-12-19). Batch D closed.
