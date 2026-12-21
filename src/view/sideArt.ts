import Phaser from 'phaser';
import { svgUrl } from './assets';
import { SIDE_STRIP_KEYS } from './biomes';

/** Side strips are drawn outward from the kerb (kerb at x 0), so the left side shows them mirrored. */
export const SIDE_STRIP_W = 868;
const SIDE_STRIP_H = 960;

const PASSAGE_W: Record<string, number> = {
  side_passage_downtown: 272,
  side_passage_harbor_left: 246,
  side_passage_harbor_right: 242,
  side_passage_highway: 542,
};
const PASSAGE_H = 132;

function missing(scene: Phaser.Scene): string[] {
  return [...SIDE_STRIP_KEYS, ...Object.keys(PASSAGE_W)].filter((k) => !scene.textures.exists(k));
}

/** Adds the scenery to the scene's load queue. Upright phones have no sides and never need it. */
export function queueSideArt(scene: Phaser.Scene): void {
  for (const key of missing(scene)) {
    const width = PASSAGE_W[key];
    scene.load.svg(key, svgUrl(key), {
      width: width ?? SIDE_STRIP_W,
      height: width === undefined ? SIDE_STRIP_H : PASSAGE_H,
    });
  }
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
