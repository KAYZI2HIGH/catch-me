import Phaser from 'phaser';
import { SIDE_ASSETS } from './assets';
import { queueImage } from './prebuilt';

export { SIDE_STRIP_W } from './assets';

function missing(scene: Phaser.Scene): string[] {
  return SIDE_ASSETS.map((a) => a.key).filter((key) => !scene.textures.exists(key));
}

/** Adds the scenery to the scene's load queue. Upright phones have no sides and never need it. */
export function queueSideArt(scene: Phaser.Scene): void {
  for (const key of missing(scene)) queueImage(scene, key);
}

/** Calls back when the scenery can be drawn: now, or after loading it (a window made wider). */
export function whenSideArtReady(scene: Phaser.Scene, ready: () => void): void {
  if (missing(scene).length === 0) {
    ready();
    return;
  }
  scene.load.once(Phaser.Loader.Events.COMPLETE, () => {
    if (missing(scene).length === 0) ready();
  });
  queueSideArt(scene);
  scene.load.start();
}
