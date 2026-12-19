// Batch B: procedural sound effects (GDD §14, AGENTS §10 "sfx-procedural").
// Writes 16-bit mono 22.05 kHz WAV files to assets/audio/. Deterministic: same output every run.
// Usage: npm run sfx
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 22050;
const MAX_BYTES = 50 * 1024;
const OUT_DIR = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'assets', 'audio');

// Seeded noise (mulberry32) so regenerating never changes a file.
let noiseState = 0x5eed;
function noise() {
  noiseState = (noiseState + 0x6d2b79f5) >>> 0;
  let t = Math.imul(noiseState ^ (noiseState >>> 15), 1 | noiseState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
}

const WAVES = {
  sine: (p) => Math.sin(2 * Math.PI * p),
  square: (p) => (p % 1 < 0.5 ? 1 : -1),
  saw: (p) => 2 * (p % 1) - 1,
  triangle: (p) => 1 - 4 * Math.abs((p % 1) - 0.5),
};

/**
 * One voice: wave from `from` Hz to `to` Hz (exponential slide) over `dur` s, starting at
 * `at` s, with a quick attack, sustain and a linear release. Optional vibrato and noise mix.
 */
function voice(buf, { at = 0, dur, from, to = from, wave = 'square', vol = 0.5, attack = 0.005, release = 0.6, vibrato = 0, vibratoHz = 30, noiseMix = 0, lowpass = 1 }) {
  const start = Math.floor(at * RATE);
  const n = Math.floor(dur * RATE);
  let phase = 0;
  let lp = 0;
  for (let i = 0; i < n && start + i < buf.length; i++) {
    const t = i / n;
    const f = from * Math.pow(to / from, t) * (1 + vibrato * Math.sin((2 * Math.PI * vibratoHz * i) / RATE));
    phase += f / RATE;
    let s = WAVES[wave](phase) * (1 - noiseMix) + noise() * noiseMix;
    lp += lowpass * (s - lp); // one-pole low-pass: lowers the fizz of noise and square waves
    s = lp;
    const a = Math.min(1, i / (attack * RATE));
    const r = t > 1 - release ? (1 - t) / release : 1;
    buf[start + i] += s * vol * a * r;
  }
}

function render(lengthS, voices) {
  const buf = new Float32Array(Math.ceil(lengthS * RATE));
  for (const v of voices) voice(buf, v);
  // Normalise to a shared peak so every effect sits at a similar loudness.
  let peak = 0;
  for (const s of buf) peak = Math.max(peak, Math.abs(s));
  const gain = peak > 0 ? 0.7 / peak : 0;
  return buf.map((s) => s * gain);
}

function toWav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), i * 2));
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5, EB5 = 622.25, G4 = 392.0, C4 = 261.63;

/** GDD §14 keys. Short, bright, comic; nothing harsh at the top end. */
const SOUNDS = {
  ui_tap: [0.07, [{ dur: 0.06, from: 1200, to: 1500, vol: 0.5, release: 0.7 }]],
  ui_back: [0.09, [{ dur: 0.08, from: 900, to: 600, vol: 0.5, release: 0.7 }]],
  ui_buzz: [0.2, [{ dur: 0.18, from: 140, wave: 'saw', vibrato: 0.08, vibratoHz: 25, lowpass: 0.3 }]],
  drop_barrier: [0.16, [
    { dur: 0.15, from: 180, to: 80, wave: 'sine', vol: 0.8 },
    { dur: 0.06, from: 200, noiseMix: 1, vol: 0.4, lowpass: 0.25 },
  ]],
  drop_oil: [0.22, [
    { dur: 0.2, from: 420, to: 140, wave: 'sine', vol: 0.5 },
    { dur: 0.18, from: 200, noiseMix: 1, vol: 0.35, lowpass: 0.12 },
  ]],
  drop_van: [0.32, [
    { dur: 0.3, from: 95, to: 55, wave: 'saw', vol: 0.7, lowpass: 0.25 },
    { dur: 0.12, from: 200, noiseMix: 1, vol: 0.4, lowpass: 0.15 },
  ]],
  drop_dog: [0.2, [
    { dur: 0.07, from: 700, to: 950, wave: 'sine', vol: 0.5 },
    { at: 0.1, dur: 0.08, from: 750, to: 1000, wave: 'sine', vol: 0.5 },
  ]],
  drop_scooter: [0.22, [{ dur: 0.2, from: 280, to: 520, wave: 'square', vol: 0.4, vibrato: 0.05, lowpass: 0.35 }]],
  drop_barrel: [0.32, [
    { dur: 0.12, from: 160, to: 90, wave: 'sine', vol: 0.8 },
    { at: 0.08, dur: 0.22, from: 130, to: 110, wave: 'triangle', vol: 0.4, vibrato: 0.15, vibratoHz: 14 },
  ]],
  dog_bark: [0.36, [
    { dur: 0.12, from: 380, to: 220, wave: 'square', vol: 0.5, noiseMix: 0.35, lowpass: 0.3 },
    { at: 0.18, dur: 0.14, from: 400, to: 210, wave: 'square', vol: 0.5, noiseMix: 0.35, lowpass: 0.3 },
  ]],
  scooter_horn: [0.36, [
    { dur: 0.13, from: 520, wave: 'square', vol: 0.45, lowpass: 0.4, release: 0.2 },
    { at: 0.18, dur: 0.15, from: 660, wave: 'square', vol: 0.45, lowpass: 0.4, release: 0.2 },
  ]],
  van_horn: [0.46, [
    { dur: 0.44, from: 220, wave: 'saw', vol: 0.4, lowpass: 0.3, release: 0.15 },
    { dur: 0.44, from: 277, wave: 'saw', vol: 0.35, lowpass: 0.3, release: 0.15 },
  ]],
  stumble: [0.32, [
    { dur: 0.3, from: 600, to: 150, wave: 'square', vol: 0.4, lowpass: 0.35 },
    { dur: 0.1, from: 200, noiseMix: 1, vol: 0.35, lowpass: 0.2 },
  ]],
  slip: [0.42, [{ dur: 0.4, from: 900, to: 220, wave: 'sine', vol: 0.6, vibrato: 0.06, vibratoHz: 18 }]],
  bust_jingle: [0.85, [
    { dur: 0.12, from: C5, vol: 0.4, lowpass: 0.4, release: 0.3 },
    { at: 0.12, dur: 0.12, from: E5, vol: 0.4, lowpass: 0.4, release: 0.3 },
    { at: 0.24, dur: 0.12, from: G5, vol: 0.4, lowpass: 0.4, release: 0.3 },
    { at: 0.36, dur: 0.45, from: C6, vol: 0.45, lowpass: 0.4, release: 0.7, vibrato: 0.01, vibratoHz: 6 },
  ]],
  escape_sting: [0.95, [
    { dur: 0.22, from: G4, wave: 'triangle', vol: 0.6, release: 0.3 },
    { at: 0.24, dur: 0.22, from: EB5 / 2, wave: 'triangle', vol: 0.6, release: 0.3 },
    { at: 0.48, dur: 0.45, from: C4, to: C4 * 0.94, wave: 'triangle', vol: 0.65, release: 0.7, vibrato: 0.02, vibratoHz: 5 },
  ]],
  coin: [0.18, [
    { dur: 0.05, from: 988, vol: 0.4, lowpass: 0.5, release: 0.2 },
    { at: 0.05, dur: 0.12, from: 1319, vol: 0.4, lowpass: 0.5, release: 0.7 },
  ]],
  crate: [0.22, [
    { dur: 0.05, from: 300, noiseMix: 1, vol: 0.5, lowpass: 0.3 },
    { at: 0.03, dur: 0.18, from: 600, to: 950, wave: 'triangle', vol: 0.6 },
  ]],
  power_up: [0.46, [{ dur: 0.44, from: 330, to: 1320, wave: 'square', vol: 0.4, lowpass: 0.35, vibrato: 0.04, vibratoHz: 20 }]],
  star: [0.32, [
    { dur: 0.1, from: 1568, wave: 'sine', vol: 0.5, release: 0.3 },
    { at: 0.1, dur: 0.2, from: 2093, wave: 'sine', vol: 0.5, release: 0.8 },
  ]],
  upgrade_buy: [0.3, [
    { dur: 0.1, from: G5, vol: 0.4, lowpass: 0.45, release: 0.3 },
    { at: 0.1, dur: 0.18, from: C6, vol: 0.45, lowpass: 0.45, release: 0.7 },
  ]],
  countdown_go: [0.26, [{ dur: 0.25, from: 880, wave: 'square', vol: 0.45, lowpass: 0.45, release: 0.5 }]],
  heartbeat: [0.6, [
    { dur: 0.12, from: 70, to: 50, wave: 'sine', vol: 0.9, release: 0.6 },
    { at: 0.2, dur: 0.14, from: 65, to: 45, wave: 'sine', vol: 0.75, release: 0.6 },
  ]],
};

mkdirSync(OUT_DIR, { recursive: true });
let failed = false;
for (const [key, [lengthS, voices]] of Object.entries(SOUNDS)) {
  const wav = toWav(render(lengthS, voices));
  writeFileSync(join(OUT_DIR, `${key}.wav`), wav);
  const ok = wav.length < MAX_BYTES;
  if (!ok) failed = true;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${key}.wav ${(wav.length / 1024).toFixed(1)} KB`);
}
console.log(`${Object.keys(SOUNDS).length} sounds written to assets/audio/`);
if (failed) process.exit(1);
