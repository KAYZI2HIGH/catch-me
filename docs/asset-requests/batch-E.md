# Asset Batch E — Biomes

**Status:** announced and integrated 2026-12-19 (Phase 5). **Nothing for you to produce.** Source: your Claude Design canvas, boards 9 to 13 (version `1797667563-06e7`).

## What was made

`python scripts/extract-design.py <boards> E` cuts five 540 × 960 road tiles: `bg_harbor_road`, `bg_highway_road`, and the gate tiles `bg_downtown_to_harbor`, `bg_harbor_to_highway`, `bg_highway_to_downtown`. The side props are drawn into the tiles, so `bg_harbor_props` and `bg_highway_props` need no files.

## In the game

The road runs Downtown, Harbor, Highway, 1,000 m each, then repeats (GDD §13). A gate tile joins each pair, placed so the thief runs through it within 12 m of the 1,000 m mark. Nothing but the background changes.

## Done when

- [x] Files cut, optimised, logged in `LICENSES.md`, manifest updated (status `received`).
- [x] Integrated in the game scene.
- [x] Owner approves the in-game captures (2026-12-19). Batch E closed.
