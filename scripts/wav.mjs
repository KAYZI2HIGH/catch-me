/** 16-bit PCM WAV file from one array of samples (-1..1) per channel. */
export function toWav(channels, rate) {
  const count = channels.length;
  const data = Buffer.alloc(channels[0].length * count * 2);
  channels.forEach((samples, c) =>
    samples.forEach((s, i) =>
      data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), (i * count + c) * 2),
    ),
  );
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(count, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * count * 2, 28);
  header.writeUInt16LE(count * 2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}
