import { startPlatform } from './platform';

/**
 * The platform starts before anything of the game is loaded or drawn (publishers require this order),
 * so the engine and scenes come in with a dynamic import.
 */
async function main(): Promise<void> {
  const adapter = await startPlatform();
  const { startGame } = await import('./game');
  startGame('game-container', adapter);
}

void main();
