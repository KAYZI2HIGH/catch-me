import { createNoviceBot, createNullBot, createRandomBot } from './simpleBots';
import { createTrapperBot } from './trapperBot';
import type { Bot, BotName } from './types';

export const BOT_NAMES: readonly BotName[] = ['NullBot', 'RandomBot', 'NoviceBot', 'TrapperBot'];

export function createBot(name: BotName, seed: number): Bot {
  switch (name) {
    case 'NullBot':
      return createNullBot();
    case 'RandomBot':
      return createRandomBot(seed);
    case 'NoviceBot':
      return createNoviceBot();
    case 'TrapperBot':
      return createTrapperBot(seed);
  }
}

export function isBotName(value: string): value is BotName {
  return (BOT_NAMES as readonly string[]).includes(value);
}
