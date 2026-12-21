import type Phaser from 'phaser';
import type { SimState } from '../../core/state';
import { TUNING } from '../../core/tuning';
import { passageTexture } from '../biomes';
import { DEPTHS } from '../keys';
import type { ViewFrame } from '../viewport';
import { worldY } from '../worldLayout';

const POOL = 4;
const OPEN_MS = 150;
const HALF_H = 66;

interface Passage {
  id: number;
  distanceM: number;
  openedAtMs: number;
  left: Phaser.GameObjects.Image;
  right: Phaser.GameObjects.Image;
}

/**
 * Where a scooter comes from when the window shows the sides: an opening on both kerbs, laid over
 * the scenery when its warning starts. Its roof hides the scooter until the kerb, so every player
 * sees it at the same moment, whatever the window's shape.
 */
export class ScooterPassages {
  private readonly passages: Passage[];
  private next = 0;

  constructor(scene: Phaser.Scene) {
    const image = (originX: number, x: number): Phaser.GameObjects.Image =>
      scene.add
        .image(x, 0, '__DEFAULT')
        .setOrigin(originX, 0.5)
        .setFlipX(originX === 1)
        .setDepth(DEPTHS.OBSTACLES + 1)
        .setVisible(false);
    this.passages = Array.from({ length: POOL }, () => ({
      id: -1,
      distanceM: 0,
      openedAtMs: 0,
      left: image(1, 0),
      right: image(0, TUNING.LOGICAL_WIDTH_PX),
    }));
  }

  update(state: SimState, timeMs: number, frame: ViewFrame): void {
    for (const obs of state.obstacles) {
      if (obs.type === 'scooter' && !obs.landed) this.open(obs.id, obs.distanceM, timeMs);
    }
    for (const p of this.passages) {
      const y = worldY(p.distanceM - state.distanceM);
      const shown = p.id >= 0 && frame.side > 0 && y < frame.bottom + HALF_H;
      const alpha = Math.min(1, (timeMs - p.openedAtMs) / OPEN_MS);
      p.left.setVisible(shown).setY(y).setAlpha(alpha);
      p.right.setVisible(shown).setY(y).setAlpha(alpha);
    }
  }

  private open(id: number, distanceM: number, timeMs: number): void {
    if (this.passages.some((p) => p.id === id)) return;
    const passage = this.passages[this.next];
    this.next = (this.next + 1) % POOL;
    if (!passage) return;
    const textures = passage.left.scene.textures;
    const left = passageTexture(distanceM, 'left');
    const right = passageTexture(distanceM, 'right');
    // Without the scenery there is nothing for a passage to lie on.
    if (!textures.exists(left) || !textures.exists(right)) return;
    passage.id = id;
    passage.distanceM = distanceM;
    passage.openedAtMs = timeMs;
    passage.left.setTexture(left);
    passage.right.setTexture(right);
  }
}
