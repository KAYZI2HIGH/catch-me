import Phaser from 'phaser';
import type { SimState } from '../../core/state';
import { TUNING } from '../../core/tuning';
import { DEPTHS, PALETTE, UI_KEYS } from '../keys';
import type { Parts } from '../stage';
import { laneCenterX, thiefX } from '../thiefPose';
import type { TutorialStep } from '../tutorial';
import type { Box, HudLayout } from './hudLayout';
import { displayStyle } from './theme';

/** Design boards 12a to 12d: ink at 72 % over everything but the lesson. */
const DIM_ALPHA = 0.72;
const HOLE_RADIUS = 16;
const OUTLINE = 6;
const ROAD_HOLE: Box = { x: 4, y: 120, w: 532, h: 360 };
const PIP_HOLE = { w: 200, h: 220, top: 510 } as const;
/** Around the gap meter, its heads and its chip. */
const METER_HOLE = { dx: -13, top: 108, w: 120, h: 500 } as const;
const PROMPT = { w: 460, h: 84 } as const;
/** Prompt and dots sit lower in step 1 and 4, and above Pip's box in steps 2 and 3. */
const LOW = { promptCy: 530, dotsCy: 734 } as const;
const HIGH = { promptCy: 355, dotsCy: 434 } as const;
const DOT = { r: 7, step: 24 } as const;
const HAND_Y = 280;
const TAP_MS = 400;
const MAX_HOLES = 2;
/** Up to 5 bands between hole edges, each split into up to 3 pieces. */
const MAX_DIM_RECTS = 15;

interface Hole {
  on: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  outline: Phaser.GameObjects.Rectangle;
  /** Fills the hole's square corners outside its rounded outline. */
  corners: Phaser.GameObjects.Graphics;
  cornersW: number;
  cornersH: number;
}

/** The first-run lessons: dims the window around what each prompt is about, with step dots. */
export class TutorialCoach {
  private readonly dim: Phaser.GameObjects.Rectangle[] = [];
  private readonly holes: Hole[] = [];
  private readonly edges: number[] = [];
  private readonly dots: Phaser.GameObjects.Arc[] = [];
  private readonly box: Phaser.GameObjects.Rectangle;
  private readonly text: Phaser.GameObjects.Text;
  private readonly hand: Phaser.GameObjects.Image;
  private readonly tap: Phaser.Tweens.Tween;
  private shownStep: TutorialStep = 0;
  private shownText = '';

  constructor(
    scene: Phaser.Scene,
    private readonly layout: HudLayout,
    parts: Parts,
  ) {
    const { add } = scene;
    for (let i = 0; i < MAX_DIM_RECTS; i++) {
      const rect = add.rectangle(0, 0, 1, 1, PALETTE.UI_PANEL, DIM_ALPHA).setOrigin(0, 0);
      this.dim.push(parts.add(rect.setDepth(DEPTHS.HUD + 3).setVisible(false)));
    }
    for (let i = 0; i < MAX_HOLES; i++) {
      const outline = add
        .rectangle(0, 0, 1, 1)
        .setOrigin(0, 0)
        .setRounded(HOLE_RADIUS)
        .setStrokeStyle(OUTLINE, PALETTE.LANE_MARK)
        .setDepth(DEPTHS.HUD + 4)
        .setVisible(false);
      const corners = add
        .graphics()
        .setDepth(DEPTHS.HUD + 3)
        .setVisible(false);
      this.holes.push({
        on: false,
        x: 0,
        y: 0,
        w: 0,
        h: 0,
        outline: parts.add(outline),
        corners: parts.add(corners),
        cornersW: 0,
        cornersH: 0,
      });
    }
    this.box = parts.add(
      add
        .rectangle(0, 0, PROMPT.w - 6, PROMPT.h - 6, PALETTE.UI_TEXT)
        .setRounded(25)
        .setStrokeStyle(6, PALETTE.UI_PANEL)
        .setDepth(DEPTHS.HUD + 5),
    );
    this.text = parts.add(
      add
        .text(0, 0, '', displayStyle(28, PALETTE.UI_PANEL_HEX))
        .setOrigin(0.5)
        .setDepth(DEPTHS.HUD + 6),
    );
    for (let i = 0; i < 4; i++) {
      this.dots.push(parts.add(add.circle(0, 0, DOT.r, PALETTE.UI_TEXT).setDepth(DEPTHS.HUD + 6)));
    }
    // The ring around the fingertip is the image's anchor (handoff: 0.47, 0.3).
    this.hand = parts.add(
      add
        .image(0, HAND_Y, UI_KEYS.TUTORIAL_HAND)
        .setOrigin(0.46, 0.26)
        .setDepth(DEPTHS.HUD + 6),
    );
    // Killed with the hand when the parts go (`Parts.destroy`).
    this.tap = scene.tweens.add({
      targets: this.hand,
      scale: 0.88,
      duration: TAP_MS,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.show(0, '');
  }

  update(state: SimState, step: TutorialStep, prompt: string): void {
    if (step !== this.shownStep || prompt !== this.shownText) this.show(step, prompt);
    if (step === 1) this.hand.setX(laneCenterX(state.runner.lane));
    if (step === 2 || step === 3) {
      // Pip's box follows him across lanes.
      const pip = this.holes[step === 2 ? 0 : 1];
      if (pip) pip.x = Math.round(thiefX(state.runner) - PIP_HOLE.w / 2);
      this.layoutDim();
    }
  }

  private show(step: TutorialStep, prompt: string): void {
    this.shownStep = step;
    this.shownText = prompt;
    const [first, second] = this.holes;
    if (!first || !second) return;
    first.on = step === 1 || step === 2 || step === 3;
    second.on = step === 3;
    if (step === 1) this.setHole(first, ROAD_HOLE.x, ROAD_HOLE.y, ROAD_HOLE.w, ROAD_HOLE.h);
    const pipX = TUNING.LOGICAL_WIDTH_PX / 2 - PIP_HOLE.w / 2;
    if (step === 2) this.setHole(first, pipX, PIP_HOLE.top, PIP_HOLE.w, PIP_HOLE.h);
    if (step === 3) {
      const meter = this.layout.GAP_METER;
      this.setHole(first, meter.x + METER_HOLE.dx, METER_HOLE.top, METER_HOLE.w, METER_HOLE.h);
      this.setHole(second, pipX, PIP_HOLE.top, PIP_HOLE.w, PIP_HOLE.h);
    }
    this.layoutDim();

    const visible = step > 0 && prompt.length > 0;
    const spot = step === 2 || step === 3 ? HIGH : LOW;
    const cx = TUNING.LOGICAL_WIDTH_PX / 2;
    this.box.setPosition(cx, spot.promptCy).setVisible(visible);
    this.text.setPosition(cx, spot.promptCy).setText(prompt).setVisible(visible);
    this.dots.forEach((dot, i) => {
      dot.setPosition(cx + (i - 1.5) * DOT.step, spot.dotsCy).setVisible(step > 0);
      dot.setFillStyle(i + 1 === step ? PALETTE.VAN_YELLOW : PALETTE.UI_TEXT);
    });
    this.hand.setVisible(step === 1);
    if (step === 1) this.tap.resume();
    else this.tap.pause();
  }

  private setHole(hole: Hole, x: number, y: number, w: number, h: number): void {
    hole.x = x;
    hole.y = y;
    hole.w = w;
    hole.h = h;
    if (w !== hole.cornersW || h !== hole.cornersH) drawCorners(hole);
  }

  /** Dim pieces between the holes: bands at every hole edge, split around the holes in each. */
  private layoutDim(): void {
    const { frame } = this.layout;
    const { edges, holes } = this;
    edges.length = 0;
    // No lesson in view (step 4 and after the tutorial): nothing is dimmed.
    for (const hole of holes) {
      if (hole.on) {
        edges.push(frame.top, frame.bottom);
        break;
      }
    }
    for (const hole of holes) if (hole.on) edges.push(hole.y, hole.y + hole.h);
    edges.sort(ascending);
    let used = 0;
    for (let e = 0; e + 1 < edges.length; e++) {
      const top = edges[e] ?? 0;
      const bottom = edges[e + 1] ?? 0;
      if (bottom <= top) continue;
      // Holes never overlap, so left to right is enough: there are at most two.
      const [a, b] = holes;
      if (!a || !b) return;
      const left = b.x < a.x ? b : a;
      const right = left === a ? b : a;
      let x = frame.left;
      for (let i = 0; i < 2; i++) {
        const hole = i === 0 ? left : right;
        if (!hole.on || hole.y > top || hole.y + hole.h < bottom) continue;
        used = this.dimRect(used, x, top, hole.x - x, bottom - top);
        x = hole.x + hole.w;
      }
      used = this.dimRect(used, x, top, frame.right - x, bottom - top);
    }
    for (let i = used; i < this.dim.length; i++) this.dim[i]?.setVisible(false);
    for (const hole of holes) {
      hole.outline.setPosition(hole.x, hole.y).setSize(hole.w, hole.h).setVisible(hole.on);
      hole.corners.setPosition(hole.x, hole.y).setVisible(hole.on);
    }
  }

  private dimRect(used: number, x: number, y: number, w: number, h: number): number {
    const rect = this.dim[used];
    if (!rect || w <= 0) return used;
    rect.setPosition(x, y).setSize(w, h).setVisible(true);
    return used + 1;
  }
}

function ascending(a: number, b: number): number {
  return a - b;
}

function drawCorners(hole: Hole): void {
  const { w, h } = hole;
  const r = HOLE_RADIUS;
  const g = hole.corners;
  hole.cornersW = w;
  hole.cornersH = h;
  g.clear().fillStyle(PALETTE.UI_PANEL, DIM_ALPHA);
  const half = Math.PI / 2;
  // Corner point, then the arc from one edge to the other around the corner's centre.
  const corners: readonly [number, number, number, number, number][] = [
    [0, 0, r, r, -half],
    [w, 0, w - r, r, 0],
    [w, h, w - r, h - r, half],
    [0, h, r, h - r, Math.PI],
  ];
  for (const [px, py, cx, cy, start] of corners) {
    g.beginPath();
    g.moveTo(px, py);
    g.arc(cx, cy, r, start, start - half, true);
    g.closePath();
    g.fillPath();
  }
}
