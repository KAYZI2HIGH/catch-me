export const LOGICAL_WIDTH = 540;
export const LOGICAL_HEIGHT = 960;

export const SCENE_KEYS = {
  BOOT: 'Boot',
  MENU: 'Menu',
  MISSIONS: 'Missions',
  SHOP: 'Shop',
  GAME: 'Game',
  GAME_OVER: 'GameOver',
  RESULTS: 'Results',
  PAUSE: 'Pause',
} as const;

/** Manifest keys (docs/ASSETS.md). Design handoff names map onto these in assets/design-handoff-map.json. */
export const ASSET_KEYS = {
  THIEF_RUN_01: 'thief_run_01',
  THIEF_RUN_02: 'thief_run_02',
  THIEF_RUN_03: 'thief_run_03',
  THIEF_RUN_04: 'thief_run_04',
  THIEF_JUMP: 'thief_jump',
  THIEF_SWITCH: 'thief_switch',
  THIEF_STUMBLE: 'thief_stumble',
  CHASER_RUN_01: 'chaser_run_01',
  DOG_RUN_01: 'dog_run_01',
  OBS_BARRIER: 'obs_barrier',
  OBS_OIL: 'obs_oil',
  OBS_VAN: 'obs_van',
  OBS_DOG: 'obs_dog',
  OBS_SCOOTER: 'obs_scooter',
  OBS_BARREL: 'obs_barrel',
  BG_DOWNTOWN: 'bg_downtown_road',
  BG_HARBOR: 'bg_harbor_road',
  BG_HIGHWAY: 'bg_highway_road',
  UI_BTN_PLAY: 'ui_btn_play',
} as const;

/** GDD §14 sound effects (batch B, `npm run sfx`). Files are assets/audio/<key>.wav. */
export const SFX_KEYS = {
  UI_TAP: 'ui_tap',
  UI_BACK: 'ui_back',
  UI_BUZZ: 'ui_buzz',
  DROP_BARRIER: 'drop_barrier',
  DROP_OIL: 'drop_oil',
  DROP_VAN: 'drop_van',
  DROP_DOG: 'drop_dog',
  DROP_SCOOTER: 'drop_scooter',
  DROP_BARREL: 'drop_barrel',
  DOG_BARK: 'dog_bark',
  SCOOTER_HORN: 'scooter_horn',
  VAN_HORN: 'van_horn',
  STUMBLE: 'stumble',
  SLIP: 'slip',
  BUST_JINGLE: 'bust_jingle',
  ESCAPE_STING: 'escape_sting',
  COIN: 'coin',
  CRATE: 'crate',
  POWER_UP: 'power_up',
  STAR: 'star',
  UPGRADE_BUY: 'upgrade_buy',
  COUNTDOWN_GO: 'countdown_go',
  HEARTBEAT: 'heartbeat',
} as const;

export type SfxKey = (typeof SFX_KEYS)[keyof typeof SFX_KEYS];

export const ANIM_KEYS = {
  THIEF_RUN: 'thief_run',
} as const;

/** Draw order from the design tokens: road, marker, oil, obstacle, thief, chaser, effects, vignette, HUD, overlay. Loot keeps its own layer above the marker. */
export const DEPTHS = {
  BACKGROUND: 0,
  ROAD: 10,
  DROP_ZONE: 20,
  LOOT: 30,
  OIL: 35,
  OBSTACLES: 40,
  THIEF: 50,
  CHASER: 55,
  FX: 60,
  VIGNETTE: 80,
  HUD: 100,
  OVERLAY: 200,
} as const;

export const LAYERS = {
  WORLD: 'world',
  ENTITIES: 'entities',
  HUD: 'hud',
  OVERLAY: 'overlay',
} as const;

export const PALETTE = {
  ROAD: 0x3a3f5c,
  ROAD_HEX: '#3A3F5C',
  LANE_MARK: 0xf4d35e,
  LANE_MARK_HEX: '#F4D35E',
  VAN_YELLOW: 0xffc93c,
  CHASER_RED: 0xe4572e,
  RUNNER_TEAL: 0x2ec4b6,
  UI_PANEL: 0x1b1b2f,
  UI_PANEL_HEX: '#1B1B2F',
  UI_TEXT: 0xfff8e7,
  UI_TEXT_HEX: '#FFF8E7',
  WARNING: 0xff3b3b,
  WARNING_HEX: '#FF3B3B',
  GO: 0x6cc551,
  GO_HEX: '#6CC551',
  CHAOS: 0x9b6bdf,
  CHAOS_HEX: '#9B6BDF',
} as const;

export const VIEW_EVENTS = {
  SIM_STEP: 'sim_step',
  AUDIO_TOGGLE: 'audio_toggle',
} as const;
