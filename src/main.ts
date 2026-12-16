import Phaser from 'phaser';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, PALETTE } from './view/keys';
import { Boot } from './view/scenes/Boot';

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
    scene: [Boot],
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
