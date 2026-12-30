import { affordableChip } from './chip-choice';

describe('affordableChip', () => {
  it('never offers more than there is', () => {
    expect(affordableChip(25, 100)).toBe(25);
    expect(affordableChip(100, 30)).toBe(25);
    expect(affordableChip(5, 4)).toBe(1);
    expect(affordableChip(5, 0)).toBe(0);
  });
});
