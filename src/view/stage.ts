import Phaser from 'phaser';
import { viewFrame, type ViewFrame } from './viewport';

/** Shifts the scene's camera so the road keeps its own coordinates in a window of any shape. */
export function frameScene(scene: Phaser.Scene): ViewFrame {
  const frame = viewFrame(scene.scale.width, scene.scale.height);
  scene.cameras.main.setScroll(frame.left, frame.top);
  return frame;
}

/** Calls back after the window changed shape, until the scene shuts down. */
export function onReframe(scene: Phaser.Scene, redraw: () => void): void {
  let { width, height } = scene.scale;
  const check = (): void => {
    if (scene.scale.width === width && scene.scale.height === height) return;
    ({ width, height } = scene.scale);
    redraw();
  };
  scene.scale.on(Phaser.Scale.Events.RESIZE, check);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    scene.scale.off(Phaser.Scale.Events.RESIZE, check),
  );
}

/** Game objects that are built and removed together, when the window changes shape. */
export class Parts {
  private readonly items: Phaser.GameObjects.GameObject[] = [];

  add<T extends Phaser.GameObjects.GameObject>(item: T): T {
    this.items.push(item);
    return item;
  }

  destroy(): void {
    for (const item of this.items) {
      item.scene?.tweens.killTweensOf(item);
      item.destroy();
    }
    this.items.length = 0;
  }
}
