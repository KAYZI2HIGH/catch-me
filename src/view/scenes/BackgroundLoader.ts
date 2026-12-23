import Phaser from 'phaser';
import { audioUrl, MUSIC_ASSETS } from '../assets';
import { MUSIC_KEYS, SCENE_KEYS, type MusicKey } from '../keys';
import type { MusicPlayer } from '../music';

interface LoaderData {
  music: MusicPlayer;
}

/** Menu music first, then the run's base and layers together so they start in time. */
const BATCHES: readonly (readonly MusicKey[])[] = [
  [MUSIC_KEYS.MENU],
  MUSIC_ASSETS.filter((key) => key !== MUSIC_KEYS.MENU),
];

/**
 * Loads what the menu does not need while the player is already on it, so the first screen comes
 * up sooner (playtime report 2026-12-22). Draws nothing and stays asleep once done.
 */
export class BackgroundLoader extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.BACKGROUND_LOADER);
  }

  create(data: LoaderData): void {
    this.loadBatch(0, data.music);
  }

  private loadBatch(index: number, music: MusicPlayer): void {
    const batch = BATCHES[index];
    if (!batch) {
      this.scene.sleep();
      return;
    }
    for (const key of batch) {
      if (!this.cache.audio.exists(key)) this.load.audio(key, audioUrl(key));
    }
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      for (const key of batch) music.adopt(key);
      this.loadBatch(index + 1, music);
    });
    this.load.start();
  }
}
