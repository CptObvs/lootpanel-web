import { GLYPHS, PALETTE, SPRITES } from './sprites';

describe('SPRITES', () => {
  it('are 16 × 16 pixels in known colours', () => {
    for (const picture of Object.values(SPRITES)) {
      const rows = picture.trim().split('\n');
      expect(rows.map((row) => row.length)).toEqual(Array(16).fill(16));
      expect([...rows.join('')].every((pixel) => pixel === '.' || pixel in PALETTE)).toBe(true);
    }
  });
});

describe('GLYPHS', () => {
  it('are squares of pixels', () => {
    for (const picture of Object.values(GLYPHS)) {
      const rows = picture.trim().split('\n');
      expect(rows.every((row) => row.length === rows.length && /^[.#]+$/.test(row))).toBe(true);
    }
  });
});
