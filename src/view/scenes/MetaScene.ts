import Phaser from 'phaser';
import { toggleSound } from '../flow';
import { MenuFocus } from '../input/MenuFocus';
import { DEPTHS, PALETTE, SCENE_KEYS } from '../keys';
import type { MusicTrack } from '../music';
import { StreetView } from '../objects/StreetView';
import type { AppServices, ScenePayload } from '../services';
import { frameScene, onReframe } from '../stage';
import { forgetButtons } from '../ui/kit';
import type { ViewFrame } from '../viewport';

/** How dark the street is behind list screens, and behind Loading and Ready. */
export const LIST_COVER = 0.72;
export const LIGHT_COVER = 0.4;

/**
 * Base for the menu-side scenes: takes the payload, or returns to Boot without services, and draws
 * the screen again whenever the window changes shape.
 */
export abstract class MetaScene extends Phaser.Scene {
  protected payload: Partial<ScenePayload> = {};
  /** Music for this screen: a track, null for silence, or undefined to leave it as it is. */
  protected readonly music: MusicTrack | null | undefined = 'menu';
  private street: StreetView | null = null;
  private focus: MenuFocus | null = null;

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
      this.street?.destroy();
      this.street = null;
      this.focus = null;
      this.payload = {};
    });
    if (this.music !== undefined) services.getMusic().play(this.music);
    if (this.enter(services) === false) return;
    if (services.adapter.deviceType === 'desktop') {
      this.focus = new MenuFocus(this, {
        back: () => this.goBack(services),
        resume: () => this.resumeRun(),
        mute: () => {
          toggleSound(services);
          this.redraw();
        },
      });
    }
    this.redraw();
    onReframe(this, () => this.redraw());
  }

  /** Once per visit, before the first drawing. Return false if the scene is already leaving. */
  protected enter(_services: AppServices): boolean | void {
    // Most screens only draw.
  }

  /** Draws the whole screen for this window shape. Runs again when the shape or content changes. */
  protected abstract draw(services: AppServices, frame: ViewFrame): void;

  /** `Backspace` on a computer. Screens without a way back ignore it. */
  protected goBack(_services: AppServices): void {
    // Nothing by default.
  }

  /** `P` on a computer; only Pause has a run to return to. */
  protected resumeRun(): void {
    // Nothing by default.
  }

  protected redraw(): void {
    const { services } = this.payload;
    if (!services) return;
    this.street?.destroy();
    this.street = null;
    this.tweens.killAll();
    this.children.removeAll(true);
    forgetButtons(this);
    this.draw(services, frameScene(this));
    this.focus?.refresh();
  }

  /** The street and its neighbourhood behind the screen, dimmed by an ink cover. */
  protected backdrop(frame: ViewFrame, cover: number): void {
    this.street = new StreetView(this, frame, DEPTHS.BACKDROP);
    if (cover > 0) this.cover(frame, cover);
  }

  protected cover(frame: ViewFrame, alpha: number): Phaser.GameObjects.Rectangle {
    return this.add
      .rectangle(270, (frame.top + frame.bottom) / 2, frame.width + 2, frame.height + 2)
      .setFillStyle(PALETTE.UI_PANEL, alpha);
  }
}
