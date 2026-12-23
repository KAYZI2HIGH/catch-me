/** From package.json at build time; 'dev' under the unit tests, which run without the define. */
export const GAME_VERSION: string =
  typeof __GAME_VERSION__ !== 'undefined' ? __GAME_VERSION__ : 'dev';
