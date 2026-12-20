// Batch G: cuts the part of each owner track that loops, without re-encoding (whole MP3 frames).
// Loop points come from a tempo analysis: menu 100 BPM x 16 bars, run 130 BPM x 20 bars.
// Usage: node scripts/cut-music.mjs   (reads assets/incoming/G/, writes assets/audio/)
import { readFileSync, writeFileSync } from 'node:fs';

const FRAME_S = 1152 / 48000;
const FRAME_BYTES = 576; // 192 kbps at 48 kHz, constant bit rate
/** Kept before and after the loop: decoder warm-up and the blend at the join. */
const MARGIN_S = 0.15;

const TRACKS = {
  bgm_menu: { startS: 15.8225, lengthS: 38.4 },
  bgm_run_base: { startS: 1.8466, lengthS: (20 * 4 * 60) / 130 },
};

for (const [key, { startS, lengthS }] of Object.entries(TRACKS)) {
  const file = readFileSync(`assets/incoming/G/${key}.mp3`);
  const id3 = file.toString('latin1', 0, 3) === 'ID3';
  const audio = id3 ? 10 + ((file[6] << 21) | (file[7] << 14) | (file[8] << 7) | file[9]) : 0;
  const first = Math.floor((startS - MARGIN_S) / FRAME_S);
  const last = Math.ceil((startS + lengthS + MARGIN_S) / FRAME_S);
  const at = audio + first * FRAME_BYTES;
  if (file[at] !== 0xff || (file[at + 1] & 0xe0) !== 0xe0) throw new Error(`${key}: not on a frame`);
  const cut = file.subarray(at, audio + last * FRAME_BYTES);
  if (cut.length > 1024 * 1024) throw new Error(`${key}: over 1 MB`);
  writeFileSync(`assets/audio/${key}.mp3`, cut);
  console.log(`${key}.mp3 ${(cut.length / 1024).toFixed(0)} KB, from ${(first * FRAME_S).toFixed(3)} s`);
}
