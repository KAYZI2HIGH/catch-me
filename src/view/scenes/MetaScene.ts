import Phaser from 'phaser';
import { SCENE_KEYS } from '../keys';
import type { MusicTrack } from '../music';
import type { AppServices, ScenePayload } from '../services';

/** Base for the menu-side scenes: takes the payload, or returns to Boot without services. */
export abstract class MetaScene extends Phaser.Scene {
  protected payload: Partial<ScenePayload> = {};
  /** Music for this screen: a track, null for silence, or undefined to leave it as it is. */
  protected readonly music: MusicTrack | null | undefined = 'menu';

  init(data?: ScenePayload): void {
    this.payload = data ?? {};
  }

  create(): void {
    const { services } = this.payload;
    if (!services) {
      this.scene.start(SCENE_KEYS.BOOT);
      return;
    }
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.payload = {};
    });
    if (this.music !== undefined) services.getMusic().play(this.music);
    this.build(services);
  }

  protected abstract build(services: AppServices): void;
}
