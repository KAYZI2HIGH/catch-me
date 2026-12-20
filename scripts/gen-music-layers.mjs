// Batch G: the heat 6 and heat 12 percussion layers (GDD §14), synthesised to fit the run music:
// 130 BPM, straight sixteenths, two bars. Deterministic. Usage: npm run sfx
import { writeFileSync } from 'node:fs';
import { toWav } from './wav.mjs';

const RATE = 22050;
const STEP_S = 60 / 130 / 4;
const STEPS = 32;
const LENGTH = Math.round(STEP_S * STEPS * RATE);

let seed = 0xbee5;
function noise() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return (seed / 4294967296) * 2 - 1;
}

/** Adds one hit; its tail wraps round to the start, so the loop has no gap. */
function hit(buf, stepAt, durS, sample) {
  const start = Math.round(stepAt * STEP_S * RATE);
  const n = Math.floor(durS * RATE);
  for (let i = 0; i < n; i++) buf[(start + i) % LENGTH] += sample(i / RATE, i / n);
}

/** High-passed noise: shaker, tambourine, hi-hat. */
function hiss(buf, stepAt, durS, vol, attack = 0.002) {
  let low = 0;
  hit(buf, stepAt, durS, (t, p) => {
    const n = noise();
    low += 0.6 * (n - low);
    return (n - low) * vol * Math.min(1, t / attack) * (1 - p) ** 2;
  });
}

/** A skin drum: a sine that drops in pitch, with a slap of noise. */
function drum(buf, stepAt, hz, durS, vol) {
  let phase = 0;
  hit(buf, stepAt, durS, (t, p) => {
    phase += (hz * (1 + 0.35 * Math.exp(-t * 60))) / RATE;
    const slap = t < 0.006 ? noise() * 0.4 : 0;
    return (Math.sin(2 * Math.PI * phase) + slap) * vol * (1 - p) ** 2;
  });
}

function cowbell(buf, stepAt, vol) {
  hit(buf, stepAt, 0.16, (t, p) => {
    const tone = Math.sin(2 * Math.PI * 587 * t) + 0.8 * Math.sin(2 * Math.PI * 845 * t);
    return Math.tanh(tone * 1.5) * vol * Math.min(1, t / 0.001) * (1 - p) ** 3;
  });
}

const LAYERS = {
  // Heat 6: a shaker on every sixteenth, tambourine on the backbeat, a conga line.
  bgm_run_heat6(buf) {
    for (let s = 0; s < STEPS; s++) hiss(buf, s, 0.06, s % 4 === 0 ? 0.3 : s % 2 === 0 ? 0.22 : 0.13, 0.012);
    for (let s = 4; s < STEPS; s += 8) hiss(buf, s, 0.16, 0.5);
    for (const s of [3, 6, 11, 14, 19, 22, 27, 30, 31]) drum(buf, s, 330, 0.16, 0.45);
    for (const s of [7, 15, 23]) drum(buf, s, 220, 0.22, 0.55);
  },
  // Heat 12: cowbell drive, busy hi-hat, toms that roll into the repeat.
  bgm_run_heat12(buf) {
    for (let s = 0; s < STEPS; s += 2) cowbell(buf, s, s % 4 === 0 ? 0.34 : 0.18);
    for (let s = 0; s < STEPS; s++) hiss(buf, s + (s % 2 ? 0.5 : 0), 0.035, 0.2);
    for (const s of [0, 8, 16, 24]) drum(buf, s, 95, 0.2, 0.6);
    [28, 29, 30, 31].forEach((s, i) => drum(buf, s, 240 - i * 35, 0.18, 0.5));
  },
};

for (const [key, fill] of Object.entries(LAYERS)) {
  const buf = new Float32Array(LENGTH);
  fill(buf);
  const peak = buf.reduce((m, s) => Math.max(m, Math.abs(s)), 0);
  const wav = toWav(buf.map((s) => (s * 0.6) / peak), RATE);
  writeFileSync(`assets/audio/${key}.wav`, wav);
  console.log(`${key}.wav ${(wav.length / 1024).toFixed(0)} KB`);
}
