// Draws the icons of the installed app from the pixel art: node scripts/icons.mjs
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { PALETTE, SPRITES } from '../src/app/shared/sprites.ts';

/** The chest with fewer and larger pixels than in the app, because a home screen shows it at 48 pixels. */
const CHEST = `
............
..kkkkkkkk..
.kggbbbbggk.
kggwbbbbbggk
kggbbbbbbggk
kkkkkwgkkkkk
kggbkgGkbggk
kggbbkkbbggk
kggbbbbbbggk
kGGBBBBBBGGk
.kkkkkkkkkk.
............`;

const GROUND = PALETTE.v;

/** "scale": how many pixels of the file are one pixel of the art, always a whole number. */
const ICONS = {
  'icon-192': { size: 192, scale: 13, ground: 'rounded' },
  'icon-512': { size: 512, scale: 34, ground: 'rounded' },
  // Android cuts out any shape, only a circle of 80 % is safe.
  'icon-maskable-192': { size: 192, scale: 10, ground: 'full' },
  'icon-maskable-512': { size: 512, scale: 27, ground: 'full' },
  'icon-monochrome': { size: 512, scale: 27, isMask: true },
  // Android shows its shape in the status bar.
  'icon-badge': { size: 96, scale: 8, isMask: true },
  // An iPhone rounds the corners itself.
  'apple-touch-icon': { size: 180, scale: 11, ground: 'full' },
  'shortcut-bots': { size: 96, scale: 6, art: SPRITES.robot },
  'shortcut-mine': { size: 96, scale: 6, art: SPRITES.pickaxe },
  'shortcut-casino': { size: 96, scale: 6, art: SPRITES.dice },
};

const CLEAR = [0, 0, 0, 0];
const rgba = (hex) => [...Buffer.from(hex.slice(1), 'hex'), 255];

function draw({ size, scale, art = CHEST, ground, isMask = false }) {
  const rows = art.trim().split('\n');
  const margin = (size - rows.length * scale) / 2;
  /** How many pixels of the art it is to the nearest edge. */
  const fromEdge = (at) => Math.floor(Math.min(at, size - 1 - at) / scale);
  return (x, y) => {
    const pixel = rows[Math.floor((y - margin) / scale)]?.[Math.floor((x - margin) / scale)] ?? '.';
    // The dark lines are the gaps of the shape.
    if (isMask) return '.k'.includes(pixel) ? CLEAR : rgba(PALETTE.w);
    if (pixel !== '.') return rgba(PALETTE[pixel]);
    const isCorner = ground === 'rounded' && fromEdge(x) + fromEdge(y) < 2;
    return ground && !isCorner ? rgba(GROUND) : CLEAR;
  };
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const frame = Buffer.alloc(body.length + 8);
  frame.writeUInt32BE(data.length);
  body.copy(frame, 4);
  frame.writeUInt32BE(crc32(body), body.length + 4);
  return frame;
}

function png(size, colorAt) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  // 8 bits for each of red, green, blue and alpha
  header.set([8, 6], 8);
  const rows = Array.from({ length: size }, (_, y) => [
    0,
    ...Array.from({ length: size }, (_, x) => colorAt(x, y)).flat(),
  ]);
  return Buffer.concat([
    Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.from(rows.flat()), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const [name, icon] of Object.entries(ICONS)) {
  writeFileSync(new URL(`../public/${name}.png`, import.meta.url), png(icon.size, draw(icon)));
}
