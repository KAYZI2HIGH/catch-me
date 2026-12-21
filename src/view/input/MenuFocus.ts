import Phaser from 'phaser';
import { DEPTHS, PALETTE } from '../keys';
import { buttonsOf, type UiButton } from '../ui/kit';
import { menuKey, moveFocus, type Point } from './keymap';

/** The ring around the chosen button, from the button outward: [offset, width, colour]. */
const RING: readonly [number, number, number][] = [
  [2, 4, PALETTE.UI_PANEL],
  [7, 6, PALETTE.UI_TEXT],
  [12, 4, PALETTE.UI_PANEL],
];

export interface MenuActions {
  back(): void;
  resume(): void;
  mute(): void;
}

/** Keyboard control of a menu screen, on computers only. The ring shows after the first key. */
export class MenuFocus {
  private index: number | null = null;
  private shown = false;
  private ring: Phaser.GameObjects.Graphics | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly actions: MenuActions,
  ) {
    scene.input.keyboard?.on('keydown', this.onKey);
    scene.input.on(Phaser.Input.Events.POINTER_DOWN, this.hide);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.input.keyboard?.off('keydown', this.onKey);
      scene.input.off(Phaser.Input.Events.POINTER_DOWN, this.hide);
    });
  }

  /** After the screen was drawn again: the same button keeps the focus. */
  refresh(): void {
    this.ring = null;
    this.draw();
  }

  private buttons(): UiButton[] {
    return buttonsOf(this.scene).filter((b) => b.isVisible());
  }

  private current(buttons: readonly UiButton[]): number {
    const start = Math.max(
      0,
      buttons.findIndex((b) => b.focusFirst),
    );
    return Math.min(this.index ?? start, Math.max(0, buttons.length - 1));
  }

  private readonly onKey = (event: KeyboardEvent): void => {
    const key = menuKey(event);
    if (key === null || !this.scene.input.enabled) return;
    event.preventDefault();
    const buttons = this.buttons();
    const at = this.current(buttons);
    if (key === 'enter' || key === 'space') {
      if (event.repeat) return;
      // Space is also the power-up key, so one pressed as a run ends only shows the focus.
      const act = this.shown || key === 'enter';
      this.focus(at);
      if (act) buttons[at]?.press();
    } else if (key === 'back' || key === 'resume' || key === 'mute') {
      if (!event.repeat) this.actions[key]();
    } else {
      const points = buttons.map((b): Point => ({ x: b.root.x, y: b.root.y }));
      this.focus(this.shown ? moveFocus(at, points, key) : at);
    }
  };

  private focus(index: number): void {
    this.index = index;
    this.shown = true;
    this.draw();
  }

  private readonly hide = (): void => {
    this.shown = false;
    this.draw();
  };

  private draw(): void {
    this.ring?.clear();
    const buttons = this.buttons();
    const target = buttons[this.current(buttons)];
    if (!this.shown || !target) return;
    this.ring ??= this.scene.add.graphics().setDepth(DEPTHS.OVERLAY);
    const { w, h, radius, root } = target;
    for (const [out, width, color] of RING) {
      this.ring.lineStyle(width, color, 1);
      this.ring.strokeRoundedRect(
        root.x - w / 2 - out,
        root.y - h / 2 - out,
        w + out * 2,
        h + out * 2,
        radius + out,
      );
    }
  }
}
