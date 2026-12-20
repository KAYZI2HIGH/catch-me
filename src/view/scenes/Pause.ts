import { toRunSummary } from '../../core/sim';
import { bankRun, startRun, toggleSound } from '../flow';
import { PALETTE, SCENE_KEYS, SFX_KEYS, UI_KEYS } from '../keys';
import type { AppServices } from '../services';
import { button, panel, setScreenName, text, type ButtonOptions } from '../ui/kit';
import { TYPE } from '../ui/theme';
import { MetaScene } from './MetaScene';

/** Canvas board "7. Pause overlay". */
export class Pause extends MetaScene {
  protected override readonly music = undefined;

  constructor() {
    super(SCENE_KEYS.PAUSE);
  }

  protected build(services: AppServices): void {
    const { width, height } = this.scale;
    const { simState } = this.payload;
    setScreenName(this, 'Paused');
    this.add
      .rectangle(width / 2, height / 2, width, height, PALETTE.UI_PANEL, 0.6)
      .setInteractive();
    panel(this, 45, 232, 450, 560, { tape: true, stroke: PALETTE.ROAD, radius: 32 });
    text(this, 270, 308, 'Paused', TYPE.TITLE, undefined, 0.5, { fontSize: '46px' });

    /** A run left early still counts, except the tutorial run, which starts over. */
    const abandon = (then: 'run' | 'results', go: () => void): void => {
      this.scene.stop(SCENE_KEYS.GAME);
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
    };
    const row = (y: number, h: number, options: ButtonOptions, onTap: () => void): void => {
      button(this, 270, y, 388, h, options, onTap);
    };
    row(418, 92, { label: 'Resume', icon: UI_KEYS.PLAY, fontSize: 32 }, () => {
      setScreenName(this, 'Game');
      this.scene.resume(SCENE_KEYS.GAME);
      this.scene.stop();
    });
    row(528, 76, { label: 'Restart', fill: PALETTE.UI_TEXT, fontSize: 26 }, () => {
      abandon('run', () => startRun(this, services));
    });
    const muted = services.isAudioMuted();
    row(
      628,
      76,
      {
        label: muted ? 'Sound off' : 'Sound on',
        icon: muted ? UI_KEYS.SOUND_OFF : UI_KEYS.SOUND_ON,
        fill: PALETTE.UI_TEXT,
        fontSize: 26,
      },
      () => {
        toggleSound(services);
        this.scene.restart(this.payload);
      },
    );
    row(
      728,
      76,
      { label: 'Quit to menu', fill: PALETTE.CHASER_RED, fontSize: 26, sfx: SFX_KEYS.UI_BACK },
      () => {
        abandon('results', () => this.scene.start(SCENE_KEYS.MENU, { services }));
      },
    );
  }
}
