# Asset Batch A — Style Test

**Status:** approved by the owner in game on 2026-12-18; manifest status `final`. `docs/STYLE.md` approval and the commercial-use confirmation are still open.

Batch A (GDD §13.3) is Pip's run, lane-switch, jump and stumble animations; the barrier; and the Downtown road strip. It locks the look and produces `docs/STYLE.md`.

## Source

You supplied the art through your Claude Design canvas (`a2f093bf-53b1-4d51-9378-7f4d1121e775`), so no AI prompts are needed for this batch. The agent extracted the batch A subset, reframed each sprite to the handoff frame and optimised it with svgo. Files are in `assets/svg/`; design names map to manifest keys in `assets/design-handoff-map.json`.

## Measured content (trimmed, logical px)

| Key | Frame | Visible content | Fits frame | Fits lane (180 px) |
|---|---|---|---|---|
| `thief_run_01` | 128 × 144 | 100.8 × 124.8 | Yes | Yes |
| `thief_run_02` | 128 × 144 | 103.0 × 118.3 | Yes | Yes |
| `thief_run_03` | 128 × 144 | 96.8 × 124.8 | Yes | Yes |
| `thief_run_04` | 128 × 144 | 103.0 × 118.3 | Yes | Yes |
| `thief_switch` | 128 × 144 | 104.3 × 113.8 | Yes | Yes |
| `thief_jump` | 128 × 144 | 96.3 × 117.3 (110.7 × 134.9 at the 1.15 peak) | Yes | Yes |
| `thief_stumble` | 128 × 144 | 98.0 × 126.0 | Yes | Yes |
| `obs_barrier` | 168 × 64 | 160.0 × 56.5 | Yes | Yes |
| `bg_downtown_road` | 540 × 960 | full tile | Yes | dashes on x 180 and 360 |

## What you need to do

1. Look at `docs/reports/batch-A/contact-sheet.png` (game scale) and `docs/reports/batch-A/in-game-poses.png` / `in-game-full.png`, and play a run (`npm run dev`).
2. Confirm the commercial-use terms of Claude Design for these files and keep a copy or screenshot of them; the `LICENSES.md` entries say "pending owner confirmation" until you do.
3. Approve or reject the look and the animation readability, and approve `docs/STYLE.md`.

## Done when

- [x] Owner approves the batch A art in game (2026-12-18).
- [ ] Owner approves `docs/STYLE.md`.
- [ ] Commercial-use terms confirmed and recorded in `LICENSES.md`.
- [x] Manifest status moved from `received` to `final`.
