import Phaser from 'phaser';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, PALETTE } from './view/keys';
import { Boot } from './view/scenes/Boot';
import { Celebrate } from './view/scenes/Celebrate';
import { Game } from './view/scenes/Game';
import { GameOver } from './view/scenes/GameOver';
import { Menu } from './view/scenes/Menu';
import { Missions } from './view/scenes/Missions';
import { Pause } from './view/scenes/Pause';
import { PreRun } from './view/scenes/PreRun';
import { Results } from './view/scenes/Results';
import { Settings } from './view/scenes/Settings';
import { Shop } from './view/scenes/Shop';

export function startGame(parent: string): Phaser.Game {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    backgroundColor: PALETTE.UI_PANEL_HEX,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: LOGICAL_WIDTH,
      height: LOGICAL_HEIGHT,
    },
    scene: [
      Boot,
      Menu,
      Missions,
      Shop,
      Settings,
      Celebrate,
      PreRun,
      Game,
      GameOver,
      Results,
      Pause,
    ],
  };

  const game = new Phaser.Game(config);

  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      game.destroy(true);
    });
  }

  return game;
}

document.addEventListener('DOMContentLoaded', () => {
  startGame('game-container');
});
