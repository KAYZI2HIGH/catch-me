import type Phaser from 'phaser';
import { TUNING } from '../core/tuning';
import { MUSIC_KEYS, type MusicKey } from './keys';

export type MusicTrack = 'menu' | 'run';

export interface MusicControl {
  /** Fades to a track; null fades to silence. Asking for the current track changes nothing. */
  play(track: MusicTrack | null): void;
  setHeat(heat: number): void;
  setDucked(ducked: boolean): void;
  /** Pauses the music where it is, during ads and platform pauses (GDD §14). */
  setHeld(held: boolean): void;
}

export const SILENT_MUSIC: MusicControl = {
  play: () => undefined,
  setHeat: () => undefined,
  setDucked: () => undefined,
  setHeld: () => undefined,
};

/** Music sits under the effects. */
const MUSIC_VOLUME = 0.4;
/** GDD §14: -6 dB during stumbles. */
const DUCK_GAIN = 0.5;
/** Time for a fade from silence to full. */
const FADE_MS = 300;
/** Overlap that hides the join of a loop. */
const SEAM_S = 0.04;

/** Bars are exact: the menu is 85 BPM, the run 125 BPM. */
const MENU_BAR_S = (4 * 60) / 85;
const RUN_BAR_S = (4 * 60) / 125;
/** Where every loop begins in its file; measured by `npm run sfx`. */
const LOOP_START_S = 0.162;
const LOOPS: Record<MusicKey, { startS: number; lengthS: number }> = {
  [MUSIC_KEYS.MENU]: { startS: LOOP_START_S, lengthS: 12 * MENU_BAR_S },
  [MUSIC_KEYS.RUN_BASE]: { startS: LOOP_START_S, lengthS: 20 * RUN_BAR_S },
  [MUSIC_KEYS.RUN_HEAT6]: { startS: LOOP_START_S, lengthS: 2 * RUN_BAR_S },
  [MUSIC_KEYS.RUN_HEAT12]: { startS: LOOP_START_S, lengthS: 2 * RUN_BAR_S },
};

const TRACKS: Record<MusicTrack, readonly MusicKey[]> = {
  menu: [MUSIC_KEYS.MENU],
  run: [MUSIC_KEYS.RUN_BASE, MUSIC_KEYS.RUN_HEAT6, MUSIC_KEYS.RUN_HEAT12],
};

/** How loud part `index` of a track plays: 0 is the base, then one layer per heat threshold. */
export function partGain(index: number, heat: number, ducked: boolean): number {
  const fromHeat = index === 0 ? 0 : (TUNING.MUSIC_LAYER_HEATS[index - 1] ?? Infinity);
  if (heat < fromHeat) return 0;
  return ducked ? DUCK_GAIN : 1;
}

/** Cuts one loop out of `input`; its last moments blend into what came just before the start. */
export function cutLoop(input: Float32Array, output: Float32Array, start: number, seam: number) {
  output.set(input.subarray(start, start + output.length));
  const blend = Math.min(seam, start);
  for (let i = 0; i < blend; i++) {
    const mix = (i + 1) / blend;
    const at = output.length - blend + i;
    output[at] = (output[at] ?? 0) * (1 - mix) + (input[start - blend + i] ?? 0) * mix;
  }
}

interface Part {
  readonly track: MusicTrack;
  readonly index: number;
  readonly sound: Phaser.Sound.WebAudioSound;
  gain: number;
}

/**
 * Background music for the whole game, across scenes. The layers of the run track start together
 * with the base and play silently until their heat, so they are always in time.
 */
export class MusicPlayer implements MusicControl {
  private readonly parts: Part[] = [];
  private track: MusicTrack | null = null;
  private heat = 0;
  private ducked = false;
  private held = false;
  /** Audio may only start after the first tap (GDD §14), even where the browser allows more. */
  private tapped = false;

  private readonly game: Phaser.Game;

  constructor(game: Phaser.Game) {
    this.game = game;
    for (const key of Object.values(MUSIC_KEYS)) this.adopt(key);
    game.canvas.addEventListener('pointerdown', () => (this.tapped = true), { once: true });
    game.events.on('step', (_time: number, deltaMs: number) => this.tick(deltaMs));
  }

  /**
   * Takes a music file into the mix once it is decoded. Music loads after the menu is up, so the
   * player may already be asking for a track: it then fades in from here.
   */
  adopt(key: MusicKey): void {
    const { sound } = this.game;
    // Without Web Audio there are no gapless loops, so the game plays without music.
    if (!('context' in sound)) return;
    if (this.parts.some((part) => part.sound.key === key)) return;
    for (const track of ['menu', 'run'] as const) {
      const index = TRACKS[track].indexOf(key);
      if (index < 0 || !this.prepare(this.game, sound.context, key)) continue;
      this.parts.push({ track, index, sound: sound.add(key, { loop: true, volume: 0 }), gain: 0 });
    }
    // tick() needs each track's base before its layers.
    this.parts.sort((a, b) => a.track.localeCompare(b.track) || a.index - b.index);
    if (this.held) for (const part of this.parts) part.sound.pause();
  }

  play(track: MusicTrack | null): void {
    this.track = track;
    this.ducked = false;
    this.heat = 0;
  }

  setHeat(heat: number): void {
    this.heat = heat;
  }

  setDucked(ducked: boolean): void {
    this.ducked = ducked;
  }

  setHeld(held: boolean): void {
    if (held === this.held) return;
    this.held = held;
    for (const { sound } of this.parts) {
      if (held) sound.pause();
      else sound.resume();
    }
  }

  private tick(deltaMs: number): void {
    if (this.held || !this.tapped) return;
    const maxChange = deltaMs / FADE_MS;
    let baseGain = 0;
    for (const part of this.parts) {
      const current = part.track === this.track;
      const target = current ? partGain(part.index, this.heat, this.ducked) : 0;
      if (current && !part.sound.isPlaying) part.sound.play();
      if (part.gain !== target) {
        const change = target - part.gain;
        part.gain += Math.max(-maxChange, Math.min(maxChange, change));
        part.sound.setVolume(part.gain * MUSIC_VOLUME);
      }
      // Each track's base comes first in the list. Layers stop with it, so they stay in time
      // even if the track is asked for again during the fade.
      if (part.index === 0) baseGain = part.gain;
      if (!current && baseGain === 0 && part.sound.isPlaying) part.sound.stop();
    }
  }

  /** Replaces the loaded file with its exact loop. */
  private prepare(game: Phaser.Game, context: AudioContext, key: MusicKey): boolean {
    const source: unknown = game.cache.audio.get(key);
    if (!(source instanceof AudioBuffer)) return false;
    const { sampleRate, numberOfChannels } = source;
    const { startS, lengthS } = LOOPS[key];
    const loop = context.createBuffer(
      numberOfChannels,
      Math.round(lengthS * sampleRate),
      sampleRate,
    );
    for (let c = 0; c < numberOfChannels; c++) {
      cutLoop(
        source.getChannelData(c),
        loop.getChannelData(c),
        Math.round(startS * sampleRate),
        Math.round(SEAM_S * sampleRate),
      );
    }
    game.cache.audio.add(key, loop);
    return true;
  }
}
