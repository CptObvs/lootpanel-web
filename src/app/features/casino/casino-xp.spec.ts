import { xpFor } from './casino-xp';

it('gives the same for many small bets as for a big one, and never stops', () => {
  expect(xpFor(0, 100)).toBe(20);
  expect(xpFor(0, 50) + xpFor(50, 50)).toBe(20);
  expect(xpFor(0, 10_000)).toBe(200);
  expect(xpFor(10_000, 5_000)).toBe(44);
  expect(xpFor(10_000, 0)).toBe(0);
});
