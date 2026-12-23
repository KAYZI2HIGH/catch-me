import { toRunSummary } from '../../core/sim';
import { bankRun, startRun, toggleSound } from '../flow';
import { PALETTE, SCENE_KEYS, SFX_KEYS, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import { drawPauseControls, PAUSE_CONTROLS } from '../ui/ControlsList';
import { button, panel, setScreenName, text, type ButtonOptions } from '../ui/kit';
import { TYPE } from '../ui/theme';
import type { ViewFrame } from '../viewport';
import { MetaScene } from './MetaScene';

const PANEL_W = 466;
const PANEL_H = 566;
const PANEL_GAP = 12;
const BOTH_PANELS_FROM_W = 948;

/** Design boards "Pause / B, D, E", over the dimmed run. */
export class Pause extends MetaScene {
  protected override readonly music = undefined;
  protected override readonly fadesIn = false;
  protected override readonly entryRise = -28;

  constructor() {
    super(SCENE_KEYS.PAUSE);
  }

  protected draw(services: AppServices, frame: ViewFrame): void {
    setScreenName(this, 'Paused');
    this.cover(frame, 0.6).setInteractive();
    // On a computer with room for both, the key list stands beside the panel.
    const keys = services.adapter.deviceType === 'desktop' && frame.width >= BOTH_PANELS_FROM_W;
    const cx = keys ? 270 - (PAUSE_CONTROLS.w + PANEL_GAP) / 2 : 270;
    const x = cx - PANEL_W / 2;
    const y = Math.round((frame.top + frame.bottom - PANEL_H) / 2);
    if (keys) drawPauseControls(this, x + PANEL_W + PANEL_GAP, y);
    panel(this, x, y, PANEL_W, PANEL_H, { tape: true, stroke: PALETTE.ROAD });
    text(this, cx, y + 78, 'Paused', TYPE.TITLE, undefined, 0.5, { fontSize: '46px' });

    const row = (cy: number, h: number, options: ButtonOptions, onTap: () => void): void => {
      button(this, cx, y + cy, 400, h, options, onTap);
    };
    row(
      188,
      104,
      { label: 'Resume', icon: UI_KEYS.PLAY, iconSize: 44, fontSize: 34, focusFirst: true },
      () => this.resumeRun(),
    );
    row(298, 84, { label: 'Restart', fill: PALETTE.UI_TEXT, fontSize: 26 }, () => {
      this.abandon(services, 'run', () => startRun(this, services));
    });
    const muted = services.isAudioMuted();
    row(
      398,
      84,
      {
        label: muted ? 'Sound off' : 'Sound on',
        icon: muted ? UI_KEYS.SOUND_OFF : UI_KEYS.SOUND_ON,
        iconSize: 44,
        fill: PALETTE.UI_TEXT,
        fontSize: 26,
      },
      () => {
        toggleSound(services);
        this.redraw();
      },
    );
    row(
      498,
      84,
      { label: 'Quit to menu', fill: PALETTE.CHASER_RED, fontSize: 26, sfx: SFX_KEYS.UI_BACK },
      () => {
        this.abandon(services, 'results', () => this.scene.start(SCENE_KEYS.MENU, { services }));
      },
    );
  }

  protected override resumeRun(): void {
    setScreenName(this, 'Game');
    this.scene.resume(SCENE_KEYS.GAME);
    this.scene.stop();
  }

  protected override goBack(): void {
    this.resumeRun();
  }

  /** A run left early still counts, except the tutorial run, which starts over. */
  private abandon(services: AppServices, then: 'run' | 'results', go: () => void): void {
    const { simState } = this.payload;
    this.scene.stop(SCENE_KEYS.GAME);
    if (simState) {
      const runNumber = services.getSessionRunCount() + 1;
      services.telemetry.runEnded(toRunSummary(simState), simState, 'quit', runNumber);
    }
    const result =
      simState && !simState.tutorialActive
        ? bankRun(services, toRunSummary(simState), { abandoned: true })
        : null;
    if (result && result.completedMissionSets > 0) {
      const celebrate = { kind: 'set', then } as const;
      this.scene.start(SCENE_KEYS.CELEBRATE, { services, result, celebrate });
    } else {
      go();
    }
  }
}
