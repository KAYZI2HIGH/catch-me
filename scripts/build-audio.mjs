// Batch B2: builds every game sound from public-domain recordings (sources in LICENSES.md).
// Usage: npm run sfx   (reads assets/incoming/B2/, writes assets/audio/*.mp3; Windows only)
// Chromium decodes the sources and Windows encodes the MP3 files, so no extra tools are needed.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { toWav } from './wav.mjs';

const RATE = 44100;
const SOURCES = 'assets/incoming/B2';
const OUT = 'assets/audio';

/**
 * One effect: clips laid over each other. `cut` is seconds in the source, `at` where it starts,
 * `rate` the playback speed (pitch), `hp` a high-pass in Hz. `loud` is the loudest 50 ms, taken
 * from the effects the owner approved on 2026-12-19 so the mix stays the same.
 */
const EFFECTS = {
  ui_tap: { loud: 0.3, clips: [{ src: 'select_007.ogg', cut: [0, 0.05] }] },
  ui_back: { loud: 0.3, clips: [{ src: 'back_004.ogg', cut: [0, 0.07] }] },
  ui_buzz: { loud: 0.32, clips: [{ src: 'error_006.ogg', cut: [0.02, 0.2] }] },
  drop_barrier: { loud: 0.36, clips: [{ src: 'impactPlank_medium_001.ogg', cut: [0, 0.2] }] },
  drop_oil: {
    loud: 0.32,
    clips: [{ src: 'Bathtub_water_splashes.ogg', cut: [3.57, 3.95], rate: 0.75 }],
  },
  drop_van: {
    loud: 0.4,
    clips: [
      { src: 'impactSoft_heavy_003.ogg', cut: [0, 0.35] },
      { src: 'impactMetal_heavy_001.ogg', cut: [0, 0.2], rate: 0.8, gain: 0.5 },
      { src: 'impactPlate_heavy_001.ogg', cut: [0, 0.3], gain: 0.4, at: 0.02 },
    ],
  },
  drop_dog: {
    loud: 0.28,
    clips: [
      { src: 'footstep_grass_001.ogg', cut: [0, 0.14] },
      { src: 'footstep_grass_002.ogg', cut: [0, 0.14], at: 0.09, gain: 0.8 },
    ],
  },
  drop_scooter: {
    loud: 0.32,
    clips: [{ src: 'Moped_driving_by.ogg', cut: [8.75, 9.45], rate: 1.3 }],
  },
  drop_barrel: {
    loud: 0.42,
    clips: [
      { src: 'impactWood_heavy_002.ogg', cut: [0, 0.2] },
      { src: 'impactWood_heavy_002.ogg', cut: [0, 0.2], at: 0.13, gain: 0.5, rate: 1.15 },
    ],
  },
  dog_bark: { loud: 0.42, clips: [{ src: 'dogs_night.m4a', cut: [2.17, 2.47], hp: 250 }] },
  scooter_horn: {
    loud: 0.4,
    clips: [
      { src: 'Car_Horn.wav', cut: [0.53, 0.75], rate: 1.6 },
      { src: 'Car_Horn.wav', cut: [0.53, 0.75], rate: 1.6, at: 0.17 },
    ],
  },
  van_horn: { loud: 0.3, clips: [{ src: 'Car_Horn.wav', cut: [1.94, 2.3], rate: 0.72 }] },
  stumble: {
    loud: 0.42,
    clips: [
      { src: 'impactPunch_medium_001.ogg', cut: [0, 0.25] },
      { src: 'slapstick_rr2.wav', cut: [0.02, 0.2], gain: 0.8 },
    ],
  },
  slip: { loud: 0.4, clips: [{ src: 'Slide_Pulo_Mola.ogg', cut: [0.03, 0.55] }] },
  bust_jingle: {
    loud: 0.45,
    clips: [
      { src: 'jingles_SAX02.ogg', cut: [0.03, 0.87] },
      { src: 'impactPunch_medium_001.ogg', cut: [0, 0.2], gain: 0.2 },
    ],
  },
  escape_sting: { loud: 0.36, clips: [{ src: 'jingles_SAX07.ogg', cut: [0.01, 1.74] }] },
  coin: {
    loud: 0.34,
    clips: [
      { src: 'glock_loud_G5_01.wav', cut: [0, 0.1], gain: 0.8 },
      { src: 'glock_loud_C6_01.wav', cut: [0, 0.3], at: 0.06 },
    ],
  },
  crate: {
    loud: 0.34,
    clips: [
      { src: 'impactWood_light_002.ogg', cut: [0, 0.1] },
      { src: 'glock_loud_C6_01.wav', cut: [0, 0.3], at: 0.07, gain: 0.7 },
    ],
  },
  power_up: { loud: 0.42, clips: [{ src: 'jingles_PIZZI02.ogg', cut: [0.01, 0.95] }] },
  star: {
    loud: 0.36,
    clips: [
      { src: 'glock_loud_C5_01.wav', cut: [0, 0.4] },
      { src: 'glock_loud_G5_01.wav', cut: [0, 0.4], at: 0.09 },
      { src: 'glock_loud_C6_01.wav', cut: [0, 0.5], at: 0.18 },
      { src: 'glock_loud_C7_01.wav', cut: [0, 0.5], at: 0.27 },
    ],
  },
  upgrade_buy: {
    loud: 0.4,
    clips: [
      { src: 'jingles_PIZZI16.ogg', cut: [0.01, 0.44] },
      { src: 'glock_medium_G6_01.wav', cut: [0, 0.4], at: 0.2, gain: 0.5 },
    ],
  },
  countdown_go: { loud: 0.36, clips: [{ src: 'Main_BallWhistle_Short-001.wav', cut: [0, 0.45] }] },
  heartbeat: { loud: 0.42, clips: [{ src: 'Human_heart_rate.flac', cut: [62.19, 62.55] }] },
};

/** Loops are stored with this much extra on both sides: decoder warm-up and the blend at the join. */
const MARGIN_S = 0.15;
/** Silence after each effect: the encoder drops the last moments of a file. */
const TAIL_S = 0.08;

/** Public-domain tracks, cut to whole bars. `rms` matches the level of the first approved music. */
const MUSIC = {
  bgm_menu: { src: 'Patron_Saint_of_Heists.mp3', startS: 127.691, lengthS: (12 * 4 * 60) / 85 },
  bgm_run_base: { src: 'Wakka_Wakka.mp3', startS: 11.163, lengthS: (20 * 4 * 60) / 125 },
};
const MUSIC_RMS = 0.16;

const STEPS = 32;
const STEP_S = 60 / 125 / 4;
const every = (n, from = 0) =>
  Array.from({ length: Math.ceil((STEPS - from) / n) }, (_, i) => from + i * n);

/** The heat layers: [sample, sixteenth steps, gain] over two bars of the run track. */
const LAYERS = {
  bgm_run_heat6: [
    ['Mid_ShakerHighFaster_Down_rr1.wav', every(2), 0.5],
    ['Mid_ShakerHighFaster_Up_rr1.wav', every(2, 1), 0.35],
    ['Tamb1_Hit_v2_rr1_Mid.wav', every(8, 4), 0.6],
    ['Quinto_HitN_v3_rr1_Sum.wav', [3, 6, 11, 14, 19, 22, 27, 30, 31], 0.6],
    ['Tumba_HitN_v3_rr1_Sum.wav', [7, 15, 23], 0.7],
  ],
  bgm_run_heat12: [
    ['Cowbell1_Normal_v3_rr1_Mid.wav', every(4), 0.5],
    ['Cowbell1_Muted_v3_rr1_Mid.wav', every(4, 2), 0.35],
    ['HiHat_HitC_v2_rr1_Mid.wav', every(2), 0.4],
    ['HiHat_HitC_v2_rr2_Mid.wav', every(2, 1), 0.3],
    ['BDrumNew_hit_v5_rr1_Sum.wav', every(8), 0.8],
    ['TomH_HitM_v4_rr1_Mid.wav', [28, 29, 30, 31], 0.7],
  ],
};

const browser = await chromium.launch();
const page = await browser.newPage();
const cache = new Map();

/** Decodes a file to one Float32Array per channel at RATE. */
async function decode(path) {
  if (cache.has(path)) return cache.get(path);
  const channels = await page.evaluate(
    async ({ base64, rate }) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const audio = await new OfflineAudioContext(1, 1, rate).decodeAudioData(bytes.buffer);
      return Array.from({ length: audio.numberOfChannels }, (_, c) => {
        const raw = new Uint8Array(audio.getChannelData(c).slice().buffer);
        let text = '';
        for (let i = 0; i < raw.length; i += 32768)
          text += String.fromCharCode(...raw.subarray(i, i + 32768));
        return btoa(text);
      });
    },
    { base64: readFileSync(path).toString('base64'), rate: RATE },
  );
  const pcm = channels.map(
    (c) => new Float32Array(Uint8Array.from(Buffer.from(c, 'base64')).buffer),
  );
  cache.set(path, pcm);
  return pcm;
}

async function mono(src) {
  const channels = await decode(join(SOURCES, src));
  return channels[0].map((_, i) => channels.reduce((sum, c) => sum + c[i], 0) / channels.length);
}

const peakOf = (pcm) => pcm.reduce((max, s) => Math.max(max, Math.abs(s)), 0);

/** Loudest 50 ms of a sound; a shorter sound counts as if silence followed it. */
function loudness(pcm) {
  const window = Math.round(RATE * 0.05);
  let best = 0;
  for (let from = 0; from === 0 || from + window <= pcm.length; from += window / 5) {
    let sum = 0;
    for (let i = from; i < Math.min(pcm.length, from + window); i++) sum += pcm[i] ** 2;
    best = Math.max(best, Math.sqrt(sum / window));
  }
  return best;
}

/** Raises or lowers to `loud`, rounding off peaks gently. Clicks may stay under the target. */
function level(pcm, loud) {
  const gain = Math.min(loud / loudness(pcm), 2.5 / peakOf(pcm));
  return pcm.map((s) => 0.9 * Math.tanh((s * gain) / 0.9));
}

async function clip({ src, cut: [from, to], rate = 1, hp = 0 }) {
  const input = await mono(src);
  const start = from * RATE;
  const out = new Float32Array(Math.floor(((to - from) * RATE) / rate));
  for (let i = 0; i < out.length; i++) {
    const at = start + i * rate;
    const k = Math.floor(at);
    out[i] = (input[k] ?? 0) + ((input[k + 1] ?? 0) - (input[k] ?? 0)) * (at - k);
  }
  if (hp > 0) {
    const a = 1 / (1 + (2 * Math.PI * hp) / RATE);
    let last = out[0];
    let y = 0;
    for (let i = 0; i < out.length; i++) {
      y = a * (y + out[i] - last);
      last = out[i];
      out[i] = y;
    }
  }
  const fadeIn = RATE * 0.002;
  const fadeOut = Math.min(out.length / 3, RATE * 0.06);
  const peak = peakOf(out);
  return out.map(
    (s, i) => (s / peak) * Math.min(1, i / fadeIn) * Math.min(1, (out.length - i) / fadeOut),
  );
}

async function effect({ loud, clips }) {
  const parts = await Promise.all(clips.map(clip));
  const starts = clips.map(({ at = 0 }) => Math.round(at * RATE));
  const out = new Float32Array(
    Math.max(...parts.map((p, i) => p.length + starts[i])) + Math.round(TAIL_S * RATE),
  );
  parts.forEach((part, i) => {
    const gain = clips[i].gain ?? 1;
    part.forEach((s, k) => (out[starts[i] + k] += s * gain));
  });
  return level(out, loud);
}

async function layer(hits) {
  const length = Math.round(STEPS * STEP_S * RATE);
  const loop = new Float32Array(length);
  for (const [src, steps, gain] of hits) {
    const sample = await mono(src);
    const peak = peakOf(sample);
    // Recordings start with a little silence; the hit itself has to land on the beat.
    const first = sample.findIndex((s) => Math.abs(s) > peak * 0.1);
    const size = Math.min(sample.length - first, Math.round(RATE * 0.5));
    for (const step of steps) {
      const at = Math.round(step * STEP_S * RATE);
      for (let i = 0; i < size; i++)
        loop[(at + i) % length] += (sample[first + i] / peak) * gain * (1 - i / size);
    }
  }
  const peak = peakOf(loop);
  const margin = Math.round(MARGIN_S * RATE);
  return Float32Array.from(
    { length: length + 2 * margin },
    (_, i) => (loop[(i - margin + length) % length] * 0.6) / peak,
  );
}

async function track({ src, startS, lengthS }) {
  const channels = (await decode(join(SOURCES, src))).map((c) =>
    c.slice(
      Math.round((startS - MARGIN_S) * RATE),
      Math.round((startS + lengthS + MARGIN_S) * RATE),
    ),
  );
  const power = channels.reduce((sum, c) => sum + c.reduce((a, s) => a + s * s, 0) / c.length, 0);
  const gain = MUSIC_RMS / Math.sqrt(power / channels.length);
  return channels.map((c) => c.map((s) => 0.95 * Math.tanh((s * gain) / 0.95)));
}

/** Where the loop begins in the encoded file: encoders add a fixed delay, so it is measured. */
async function loopStart(key, original) {
  const encoded = (await decode(join(OUT, `${key}.mp3`)))[0];
  const size = RATE;
  let best = { score: -Infinity, shift: 0 };
  for (let shift = 0; shift < 4000; shift++) {
    let score = 0;
    for (let i = 0; i < size; i += 3)
      score += original[i + 8000] * (encoded[i + 8000 + shift] ?? 0);
    if (score > best.score) best = { score, shift };
  }
  return MARGIN_S + best.shift / RATE;
}

const temp = mkdtempSync(join(tmpdir(), 'catch-me-audio-'));
const encode = (folder, kbps) =>
  execFileSync('powershell', [
    ...['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'scripts/to-mp3.ps1'],
    ...['-In', folder, '-OutDir', resolve(OUT), '-Kbps', String(kbps)],
  ]);
try {
  const only = process.argv.slice(2);
  const wanted = (entries) =>
    Object.entries(entries).filter(([key]) => only.length === 0 || only.includes(key));
  const batches = { effects: 96, loops: 160 };
  const folders = Object.fromEntries(
    Object.keys(batches).map((name) => [name, mkdtempSync(join(temp, `${name}-`))]),
  );
  const loops = new Map();
  for (const [key, recipe] of wanted(EFFECTS))
    writeFileSync(join(folders.effects, `${key}.wav`), toWav([await effect(recipe)], RATE));
  for (const [key, hits] of wanted(LAYERS)) loops.set(key, [await layer(hits)]);
  for (const [key, recipe] of wanted(MUSIC)) loops.set(key, await track(recipe));
  for (const [key, pcm] of loops)
    writeFileSync(join(folders.loops, `${key}.wav`), toWav(pcm, RATE));
  for (const [name, kbps] of Object.entries(batches))
    if (readdirSync(folders[name]).length > 0) process.stdout.write(encode(folders[name], kbps));
  for (const [key, pcm] of loops)
    console.log(`${key}: startS ${(await loopStart(key, pcm[0])).toFixed(4)} (view/music.ts)`);
} finally {
  rmSync(temp, { recursive: true, force: true });
  await browser.close();
}
