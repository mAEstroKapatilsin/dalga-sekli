// Generates placeholder PWA icons (yellow semicircular dial with a white needle on navy)
// with no dependencies. Usage: node scripts/make-icons.mjs
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');
const BG = [0x14, 0x1a, 0x4a];
const YELLOW = [0xff, 0xd2, 0x3f];
const WHITE = [0xff, 0xff, 0xff];

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, rgb) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    rgb.copy(raw, y * (size * 3 + 1) + 1, y * size * 3, (y + 1) * size * 3);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Color at unit coordinates (0..1), or null for background. `scale` shrinks the motif. */
function colorAt(x, y, scale) {
  const cx = 0.5;
  const cy = 0.5 + 0.17 * scale;
  const R = 0.4 * scale;
  const dx = x - cx;
  const dy = cy - y; // up is positive
  const r = Math.hypot(dx, dy);

  // White needle from the hub toward ~62% of the dial (angle measured from the left pole).
  const ang = Math.PI * (1 - 0.62);
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);
  const along = dx * ux + dy * uy;
  const across = Math.abs(-dx * uy + dy * ux);
  const len = R * 0.92;
  if (along >= 0 && along <= len && across <= 0.028 * scale * (1 - (along / len) * 0.6)) return WHITE;
  if (r <= 0.075 * scale) return WHITE; // needle pivot

  if (dy < 0) {
    // Base bar under the dial.
    if (dy >= -0.06 * scale && Math.abs(dx) <= R) return YELLOW;
    return null;
  }
  // Solid outer band of the dial.
  if (r <= R && r >= R * 0.72) {
    // Tick gaps: thin notches every 1/10 of the arc.
    const a = Math.atan2(dy, dx) / Math.PI; // 0..1
    const t = (a * 10) % 1;
    if (r >= R * 0.86 && (t < 0.04 || t > 0.96) && a > 0.02 && a < 0.98) return null;
    return YELLOW;
  }
  // Inner face: scoring band wedge near the needle.
  if (r <= R * 0.62 && r >= R * 0.2) {
    const a = Math.atan2(dy, dx) / Math.PI;
    if (Math.abs(a - (1 - 0.62)) <= 0.09) return YELLOW;
  }
  return null;
}

function render(size, scale) {
  const SS = 4;
  const rgb = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const acc = [0, 0, 0];
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const c = colorAt((x + (sx + 0.5) / SS) / size, (y + (sy + 0.5) / SS) / size, scale) ?? BG;
          for (let k = 0; k < 3; k++) acc[k] += c[k];
        }
      }
      const i = (y * size + x) * 3;
      for (let k = 0; k < 3; k++) rgb[i + k] = Math.round(acc[k] / (SS * SS));
    }
  }
  return png(size, rgb);
}

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'icon-192.png'), render(192, 1));
writeFileSync(join(OUT, 'icon-512.png'), render(512, 1));
writeFileSync(join(OUT, 'icon-maskable-512.png'), render(512, 0.72));
writeFileSync(join(OUT, 'apple-touch-icon.png'), render(180, 0.85));
console.log('Icons written to', OUT);
