import type { MineHelper } from '../../shared/mine.service';
import { bestBuy, shareOfMilestone, visibleHelpers } from './mine-look';

it('measures the way from one milestone to the next', () => {
  expect(shareOfMilestone(4, 10)).toBe(0.4);
  expect(shareOfMilestone(10, 25)).toBe(0);
  expect(shareOfMilestone(75, 100)).toBe(0.5);
});

it('recommends what brings the most for its gold', () => {
  const helpers = [
    { helper: 'mole', gain: 1, price: 100 },
    { helper: 'robot', gain: 50, price: 1_000 },
    { helper: 'bat', gain: 60, price: 9_000 },
  ] as MineHelper[];
  expect(bestBuy(helpers)).toBe('robot');
});

describe('visibleHelpers', () => {
  const numberShown = (...counts: number[]) =>
    visibleHelpers(counts.map((count) => ({ count }) as MineHelper)).length;

  it('shows the hired ones and the next one', () => {
    expect(numberShown(0, 0, 0)).toBe(1);
    expect(numberShown(3, 0, 0)).toBe(2);
    expect(numberShown(3, 1, 1)).toBe(3);
  });

  it('shows everything up to the last one that came along to a new mine', () => {
    expect(numberShown(2, 0, 0, 1, 0, 0)).toBe(5);
  });
});
