import type { MineGoal, MineHelper } from '../../shared/mine.service';
import { bestBuy, mostFor, nextGoal, shareOfMilestone, visibleHelpers } from './mine-look';

it('measures the way from one milestone to the next', () => {
  expect(shareOfMilestone(4, 10)).toBe(0.4);
  expect(shareOfMilestone(10, 25)).toBe(0);
  expect(shareOfMilestone(75, 100)).toBe(0.5);
  expect(shareOfMilestone(325, 350)).toBe(0.5);
});

it('hires as many helpers as the gold is enough for', () => {
  // 100 + 115 + 132.25
  expect(mostFor(100, 347.25)).toEqual({ count: 3, price: expect.closeTo(347.25) });
  expect(mostFor(100, 347).count).toBe(2);
  // Shows what the first one costs.
  expect(mostFor(100, 5)).toEqual({ count: 1, price: expect.closeTo(100) });
});

it('shows the goal that is closest', () => {
  const goals = [
    { goal: 'hits', reached: 10, needed: 100 },
    { goal: 'depth', reached: 30, needed: 40 },
    { goal: 'mines', reached: 9, needed: null },
  ] as MineGoal[];
  expect(nextGoal(goals)?.goal).toBe('depth');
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
