import { describe, expect, it } from 'vitest';
import { MockPlatformAdapter } from '../../src/platform/mock';
import { sfxForEvent } from '../../src/view/audio';
import { SFX_KEYS } from '../../src/view/keys';
import { createAppServices } from '../../src/view/services';

describe('sound effect triggers (GDD §14)', () => {
  it('maps sim events to their effects', () => {
    expect(sfxForEvent({ kind: 'landed', id: 1, type: 'van', lane: 0 })).toBe(SFX_KEYS.DROP_VAN);
    expect(sfxForEvent({ kind: 'telegraph', type: 'scooter', side: 1 })).toBe(
      SFX_KEYS.SCOOTER_HORN,
    );
    expect(sfxForEvent({ kind: 'stumble', type: 'oil', trap: false })).toBe(SFX_KEYS.SLIP);
    expect(sfxForEvent({ kind: 'stumble', type: 'barrel', trap: true })).toBe(SFX_KEYS.STUMBLE);
    expect(sfxForEvent({ kind: 'placeRejected', reason: 'chaos' })).toBe(SFX_KEYS.UI_BUZZ);
    expect(sfxForEvent({ kind: 'busted', heat: 2 })).toBe(SFX_KEYS.BUST_JINGLE);
    expect(sfxForEvent({ kind: 'escaped' })).toBe(SFX_KEYS.ESCAPE_STING);
    expect(sfxForEvent({ kind: 'spooked' })).toBeNull();
  });
});

describe('audio silence rules (AGENTS §9.1)', () => {
  async function setup() {
    const adapter = new MockPlatformAdapter();
    const services = await createAppServices(adapter);
    services.setAudioMuted(false);
    const sound = { mute: true };
    services.attachSound(sound);
    return { adapter, services, sound };
  }

  it('follows the player mute setting', async () => {
    const { services, sound } = await setup();
    expect(sound.mute).toBe(false);
    services.setAudioMuted(true);
    expect(sound.mute).toBe(true);
  });

  it('goes silent on platform pause and the platform audio signal, and comes back', async () => {
    const { adapter, sound } = await setup();
    adapter.emitPause();
    expect(sound.mute).toBe(true);
    adapter.emitResume();
    expect(sound.mute).toBe(false);
    adapter.emitAudioEnabled(false);
    expect(sound.mute).toBe(true);
    adapter.emitAudioEnabled(true);
    expect(sound.mute).toBe(false);
  });

  it('keeps the player mute when the platform turns audio back on', async () => {
    const { adapter, services, sound } = await setup();
    services.setAudioMuted(true);
    adapter.emitAudioEnabled(false);
    adapter.emitAudioEnabled(true);
    expect(sound.mute).toBe(true);
    expect(services.isAudioMuted()).toBe(true);
  });

  it('stays silent while an ad shows, even if unmuted meanwhile', async () => {
    const { services, sound } = await setup();
    services.setAdShowing(true);
    services.setAudioMuted(false);
    expect(sound.mute).toBe(true);
    services.setAdShowing(false);
    expect(sound.mute).toBe(false);
  });

  it('holds every screen still during an ad and a platform pause, not for a mute', async () => {
    const { adapter, services } = await setup();
    expect(services.isHeld()).toBe(false);
    services.setAudioMuted(true);
    expect(services.isHeld()).toBe(false);
    services.setAdShowing(true);
    expect(services.isHeld()).toBe(true);
    services.setAdShowing(false);
    adapter.emitPause();
    expect(services.isHeld()).toBe(true);
    adapter.emitResume();
    expect(services.isHeld()).toBe(false);
  });
});
