import type { ObstacleType, PowerUpType } from '../core/state';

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
  SETTINGS: 'Settings',
  PRE_RUN: 'PreRun',
  CELEBRATE: 'Celebrate',
  BACKGROUND_LOADER: 'BackgroundLoader',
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
  THIEF_SLIP: 'thief_slip',
  THIEF_SPOOKED: 'thief_spooked',
  THIEF_BUSTED: 'thief_busted',
  CHASER_RUN_01: 'chaser_run_01',
  CHASER_RUN_02: 'chaser_run_02',
  CHASER_RUN_03: 'chaser_run_03',
  CHASER_RUN_04: 'chaser_run_04',
  CHASER_GRAB: 'chaser_grab',
  CHASER_SATISFIED: 'chaser_satisfied',
  DOG_RUN_01: 'dog_run_01',
  DOG_RUN_02: 'dog_run_02',
  DOG_BARK: 'dog_bark',
  OBS_BARRIER: 'obs_barrier',
  OBS_BARRIER_BREAK: 'obs_barrier_break',
  OBS_OIL: 'obs_oil',
  OBS_OIL_DRY: 'obs_oil_dry',
  OBS_VAN: 'obs_van',
  OBS_SCOOTER: 'obs_scooter',
  OBS_SCOOTER_WARN: 'obs_scooter_warn',
  OBS_SCOOTER_HORN: 'obs_scooter_horn',
  OBS_BARREL: 'obs_barrel',
  BG_DOWNTOWN: 'bg_downtown_road',
  BG_HARBOR: 'bg_harbor_road',
  BG_HIGHWAY: 'bg_highway_road',
  BG_DOWNTOWN_TO_HARBOR: 'bg_downtown_to_harbor',
  BG_HARBOR_TO_HIGHWAY: 'bg_harbor_to_highway',
  BG_HIGHWAY_TO_DOWNTOWN: 'bg_highway_to_downtown',
  FX_DUST: 'fx_dust_puff',
  FX_HIT_STAR: 'fx_hit_star',
  FX_BUST_BANNER: 'fx_bust_banner',
  FX_SPARKLE: 'fx_sparkle',
  FX_DROP_SHADOW: 'fx_drop_shadow',
  UI_BTN_PLAY: 'ui_btn_play',
} as const;

/** Batch D icons (64 × 64; the crate is 44 × 44). Tray and power-up icons use the helpers below. */
export const UI_KEYS = {
  PAUSE: 'ui_btn_pause',
  SOUND_ON: 'ui_btn_sound_on',
  SOUND_OFF: 'ui_btn_sound_off',
  PLAY: 'ui_icon_play',
  COIN: 'ui_icon_coin',
  KEY: 'ui_icon_key',
  HEAT: 'ui_icon_heat',
  LOCK: 'ui_icon_lock',
  SAFETY_NET: 'ui_icon_safetynet',
  BOOSTER: 'ui_icon_booster',
  MULTIPLIER: 'ui_icon_multiplier',
  MISSION: 'ui_mission_icons',
  BACK: 'ui_icon_back',
  CLOSE: 'ui_icon_close',
  ARROW: 'ui_icon_arrow',
  AD: 'ui_icon_ad',
  CHECK: 'ui_icon_check',
  CHAOS_REGEN: 'ui_icon_chaos_regen',
  CHAOS_CAP: 'ui_icon_chaos_cap',
  CHASER_HEAD: 'ui_icon_chaser_head',
  THIEF_HEAD: 'ui_icon_thief_head',
  SETTINGS: 'ui_icon_settings',
  CRATE: 'ui_icon_crate',
  BOLT: 'ui_icon_bolt',
  CHASER_ARROW: 'ui_icon_chaser_arrow',
  TUTORIAL_HAND: 'ui_tutorial_hand',
} as const;

export function trayIconKey(type: ObstacleType): string {
  return `ui_tray_${type}`;
}

const POWER_UP_ICON: Record<PowerUpType, string> = {
  double_score: 'ui_pw_double',
  chaos_surge: 'ui_pw_chaos',
  sprint: 'ui_pw_sprint',
  radar: 'ui_pw_radar',
};

export function powerUpIconKey(type: PowerUpType): string {
  return POWER_UP_ICON[type];
}

/** Menu-size copies of batch C art, rasterised larger so they stay sharp. */
export const LARGE_KEYS = {
  THIEF: 'thief_run_01_lg',
  CHASER: 'chaser_grab_lg',
} as const;

/** Thief skins (batch C, GDD §7.9 "each new thief has a cosmetic variant"); `classic` is plain Pip. */
export const THIEF_SKINS = ['classic', 'cone', 'owl', 'crown'] as const;
export type ThiefSkin = (typeof THIEF_SKINS)[number];

export const THIEF_POSE_SUFFIXES = [
  'run_01',
  'run_02',
  'run_03',
  'run_04',
  'jump',
  'switch',
  'stumble',
  'slip',
  'spooked',
  'busted',
] as const;
export type ThiefPoseSuffix = (typeof THIEF_POSE_SUFFIXES)[number];

/** Texture key of a thief pose in a skin, e.g. `thief_jump` or `thief_cone_jump`. */
export function thiefTextureKey(skin: ThiefSkin, pose: ThiefPoseSuffix): string {
  return skin === 'classic' ? `thief_${pose}` : `thief_${skin}_${pose}`;
}

/** GDD §14 sound effects (batch B2, `npm run sfx`). Files are assets/audio/<key>.mp3. */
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

export const MUSIC_KEYS = {
  MENU: 'bgm_menu',
  RUN_BASE: 'bgm_run_base',
  RUN_HEAT6: 'bgm_run_heat6',
  RUN_HEAT12: 'bgm_run_heat12',
} as const;

export type MusicKey = (typeof MUSIC_KEYS)[keyof typeof MUSIC_KEYS];

export type SfxKey = (typeof SFX_KEYS)[keyof typeof SFX_KEYS];

export const ANIM_KEYS = {
  /** One run animation per skin: `thief_run_anim_<skin>`. */
  THIEF_RUN_PREFIX: 'thief_run_anim_',
  CHASER_RUN: 'chaser_run',
} as const;

/** Draw order from the design tokens: road, marker, oil, obstacle, thief, chaser, effects, vignette, HUD, overlay. Loot keeps its own layer above the marker. */
export const DEPTHS = {
  BACKDROP: -10,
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
