import Phaser from 'phaser';
import { toggleSound } from '../flow';
import { MenuFocus } from '../input/MenuFocus';
import { DEPTHS, PALETTE, SCENE_KEYS } from '../keys';
import type { MusicTrack } from '../music';
import { StreetView } from '../objects/StreetView';
import type { AppServices, ScenePayload } from '../services';
import { frameScene, onReframe } from '../stage';
import { forgetButtons } from '../ui/kit';
import { enterCascade, prefersReducedMotion } from '../ui/motion';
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
  /** Where the screen rises from as it opens: below by default, above for a dropped-in panel. */
  protected readonly entryRise: number = 18;
  /** Fades the camera in from ink on arrival; overlays keep the run visible instead. */
  protected readonly fadesIn: boolean = true;
  /** The street drifts behind the screen at this pace (m/s); 0 keeps it still. */
  protected readonly streetDrift: number = 0;
  private street: StreetView | null = null;
  private streetM = 0;
  private focus: MenuFocus | null = null;
  /** First object drawn by the screen itself, after the street and its cover. */
  private contentFrom = 0;
  private entered = false;
  private held = false;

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
    this.entered = false;
    this.held = false;
    this.streetM = 0;
    if (this.fadesIn) this.cameras.main.fadeIn(150, 0x1b, 0x1b, 0x2f);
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

  /** True while the screen draws for the first time this visit, so openers run only once. */
  protected get opening(): boolean {
    return !this.entered;
  }

  update(_time: number, delta: number): void {
    // Menu motion freezes under an ad or a platform pause, as the run does (AGENTS §9.1).
    const held = this.payload.services?.isHeld() ?? false;
    if (held !== this.held) {
      this.held = held;
      if (held) this.tweens.pauseAll();
      else this.tweens.resumeAll();
    }
    if (held || this.streetDrift <= 0 || !this.street || prefersReducedMotion()) return;
    this.streetM += (this.streetDrift * delta) / 1000;
    this.street.update(this.streetM);
  }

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
    // New tweens start running; the next update pauses them again if still held.
    this.held = false;
    this.children.removeAll(true);
    forgetButtons(this);
    this.contentFrom = 0;
    const frame = frameScene(this);
    this.draw(services, frame);
    if (!this.entered) {
      this.entered = true;
      const content = this.children.list.slice(this.contentFrom);
      enterCascade(this, content, frame.top, frame.bottom, this.entryRise);
    }
    this.focus?.refresh();
  }

  /** The street and its neighbourhood behind the screen, dimmed by an ink cover. */
  protected backdrop(frame: ViewFrame, cover: number): void {
    this.street = new StreetView(this, frame, DEPTHS.BACKDROP);
    // A redraw keeps the drift where it was.
    if (this.streetM > 0) this.street.update(this.streetM);
    if (cover > 0) this.cover(frame, cover);
    this.contentFrom = this.children.length;
  }

  protected cover(frame: ViewFrame, alpha: number): Phaser.GameObjects.Rectangle {
    return this.add
      .rectangle(270, (frame.top + frame.bottom) / 2, frame.width + 2, frame.height + 2)
      .setFillStyle(PALETTE.UI_PANEL, alpha);
  }
}
