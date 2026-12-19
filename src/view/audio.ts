import type { ObstacleType, SimEvent } from '../core/state';
import { SFX_KEYS, type SfxKey } from './keys';

const DROP_SFX: Record<ObstacleType, SfxKey> = {
  barrier: SFX_KEYS.DROP_BARRIER,
  oil: SFX_KEYS.DROP_OIL,
  van: SFX_KEYS.DROP_VAN,
  dog: SFX_KEYS.DROP_DOG,
  scooter: SFX_KEYS.DROP_SCOOTER,
  barrel: SFX_KEYS.DROP_BARREL,
};

/** While the danger vignette is up (gap ≥ 20 m), a heartbeat repeats this often. */
export const HEARTBEAT_INTERVAL_S = 0.9;

/**
 * GDD §14 triggers for sim events. Coins, the countdown "go", the dog's bark and the
 * heartbeat come from snapshot changes instead (see Game). `star` and `upgrade_buy` belong
 * to the Phase 5 results and shop screens.
 */
export function sfxForEvent(event: SimEvent): SfxKey | null {
  switch (event.kind) {
    case 'landed':
      // A scooter "lands" when its telegraph ends and it starts to cross.
      return DROP_SFX[event.type];
    case 'telegraph':
      return SFX_KEYS.SCOOTER_HORN;
    case 'stumble':
      return event.type === 'oil' ? SFX_KEYS.SLIP : SFX_KEYS.STUMBLE;
    case 'placeRejected':
      return SFX_KEYS.UI_BUZZ;
    case 'crateCollected':
      return SFX_KEYS.CRATE;
    case 'powerUpActivated':
    case 'safetyNetUsed':
      return SFX_KEYS.POWER_UP;
    case 'busted':
      return SFX_KEYS.BUST_JINGLE;
    case 'escaped':
      return SFX_KEYS.ESCAPE_STING;
    default:
      return null;
  }
}
