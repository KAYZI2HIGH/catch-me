# Asset Batch C — Gameplay-critical art

**Status:** announced and integrated 2026-12-19 (Phase 5). **Nothing for you to produce.** Owner decision 2026-12-19: batches C–F come from your Claude Design canvas (`a2f093bf-53b1-4d51-9378-7f4d1121e775`, version `1797667563-06e7`), like batch A.

## What was made

`scripts/extract-design.py` cuts each drawing out of the canvas boards (3 Pip, 5 Chef Bruno, 6 Stray dog, 7 Obstacles) at its handoff frame (board 21) into `assets/svg/`:

| Group | Files |
|---|---|
| Pip, new states | `thief_slip`, `thief_spooked`, `thief_busted` |
| Thief skins (GDD §7.9) | `thief_<cone|owl|crown>_<pose>` for all 10 poses: the skin's scarf and hat on Pip's own pose, so every pose keeps its face |
| Chef Bruno | `chaser_run_01`–`04` (10 fps), `chaser_grab`, `chaser_satisfied` |
| Stray dog | `dog_run_01`–`02` (8 fps), `dog_bark` |
| Obstacles | `obs_oil`, `obs_van`, `obs_scooter`, `obs_barrel`; broken states `obs_barrier_break`, `obs_oil_dry`; scooter telegraph `obs_scooter_warn` (arrow) and `obs_scooter_horn` |

Frames differ from the handoff where the art would clip: Bruno 120 × 172 (handoff 112 × 160), skins 160 × 204 (handoff 128 × 160). Anchors stay at the centre, so nothing shifts. `bg_downtown_props` needs no file: the design bakes the props into the approved Downtown tile.

## In the game

Bruno runs behind the thief when the gap is 8 m or less and reaches out within 1.5 m; the bust shows Pip held by Bruno. Each new thief wears the next skin (classic, cone, owl, crown). Obstacles use the art; the dog runs and barks from 3 m; the scooter's arrow and horn blink at its entry edge; a barrier hit leaves the broken barrier and an oil slip leaves dried oil, fading over 0.6 s.

## Done when

- [x] Files cut, optimised, logged in `LICENSES.md`, manifest updated (status `received`).
- [x] Integrated in the game scene.
- [x] Owner approves the contact sheet and the in-game captures (2026-12-19). Batch C closed.
