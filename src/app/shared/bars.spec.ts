import { sinceFirstValue } from './bars';

const values = (numbers: number[]) =>
  sinceFirstValue(numbers.map((value) => ({ label: '', value }))).map(({ value }) => value);

describe('sinceFirstValue', () => {
  it('starts at the first value', () => {
    expect(values([0, 0, -3, 0, 0, 0, 0, 5])).toEqual([-3, 0, 0, 0, 0, 5]);
    expect(values([0, 1, 0, 0, 0, 0, 0, 0])).toEqual([1, 0, 0, 0, 0, 0, 0]);
  });

  it('keeps at least six bars, or all when there are fewer', () => {
    expect(values([0, 0, 0, 0, 0, 0, 0, 5])).toEqual([0, 0, 0, 0, 0, 5]);
    expect(values([0, 0, 5])).toEqual([0, 0, 5]);
  });
});
