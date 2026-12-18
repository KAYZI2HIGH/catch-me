# Catch Me — Style Guide

**Status: draft, awaiting owner approval** (batch A, AGENTS.md §10.1 #7). Until approved, no other art is marked `final` and no later batch starts.

**Source of truth:** the owner's Claude Design canvas `a2f093bf-53b1-4d51-9378-7f4d1121e775` (board *2. Design tokens* and the character, obstacle and environment boards). Values below are copied from it; code constants live in `src/view/keys.ts` (`PALETTE`, `DEPTHS`), `src/view/ui/theme.ts` (`TYPE`) and `src/view/ui/hudLayout.ts`.

## Reference images (proposed for approval)

- `docs/reports/batch-A/contact-sheet.png`: Pip's run frames, lane lean, jump and stumble; the barrier; the Downtown tile, all at game scale.
- `docs/reports/batch-A/in-game-poses.png` and `in-game-full.png`: the same art in a real run.

## Colour

Ten colours only (GDD §13). No gradients, glows or soft shadows.

| Token | Hex | Use |
|---|---|---|
| road | `#3A3F5C` | Street, empty tracks, inner cards |
| lane | `#F4D35E` | Lane dashes, highlights, focus frames |
| van / gold | `#FFC93C` | Primary action, coins, gold heat pips |
| chaser | `#E4572E` | Bruno, destructive buttons, orange heat pips |
| runner | `#2EC4B6` | Pip's scarf, multiplier, rank progress |
| ink | `#1B1B2F` | Every outline, every panel |
| cream | `#FFF8E7` | Text on dark, fur, secondary buttons |
| warning | `#FF3B3B` | Danger vignette, errors, red zone |
| go | `#6CC551` | Safe gap, done, sound on, leaves |
| chaos | `#9B6BDF` | Chaos bar, costs, oil sheen |

## Line and shape

- Outlines in ink: 6 px object contour, 5 px limbs and small props, 4 px inner lines, 3 px fine details.
- Corner radii: 12 pills, 20 tiles, 24 buttons, 28 panels. Spacing steps 4, 8, 12, 16, 20, 28, 40, 64. Touch targets at least 80 px.
- Overlays: 0.16 hints, 0.40 dim, 0.72 cover.

## Type

Bundled, never loaded from the web: **Catch Me Display** (Titan One subset) for numbers, titles and buttons; **Figtree** 600/700 for body text. Sizes: banner 88, hero 72, HUD score 50 (10 px outline), titles 38 (8 px outline), buttons 28–46, labels 20, costs 16, body 18, smallest 16.

## Characters and objects

- Top-down with a slight 3/4 hint; every asset at the same angle. Vehicles show one side face.
- Characters are built from separable parts (tail, legs, arms, torso, head) so poses can be tweened; anchors are the frame centre (0.5, 0.5).
- Pip: cream and slate raccoon, teal scarf, golden donut, about 100 px wide on screen. He looks back over his shoulder at Bruno, which is why his face points down the screen.
- Poses must read by silhouette, not only colour: run, lean, jump (scaled to 1.15 at the top), stumble (tipped 20°, wide eyes).
- Run cycle: 4 frames, 8 fps at base speed rising to 12 fps at max speed. Slip is a 720° spin (GDD §13.0.1).

## Environments

- Tiles are 540 × 960 and repeat vertically; the top edge meets the bottom edge. Lane dashes sit on x 180 and 360.
- Each biome shares the road colour and differs by kerb strip, dash rhythm and road paint: Downtown dashes are 48 on, 48 off, 8 px wide.

## Do and don't

| Do | Don't |
|---|---|
| Flat fills, 2–3 tones per object, ink outline | Gradients, blur, glow, textures, soft shadows |
| Stepped bands where a fade is needed | Smooth fades, even for the vignette |
| Solid dark ellipse at 40% for shadows | Drop shadows or filters |
| Text drawn live in the bundled fonts | Lettering baked into art (except logo and bust banner) |
| Keep gameplay timing in the simulation | Let an animation decide a gameplay outcome |
| Original designs only | Anything resembling another game's characters, art or UI |
