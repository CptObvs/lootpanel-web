import { risingLine, sinceFirstValue } from './bars';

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

describe('risingLine', () => {
  it('goes from the lowest to the highest sum', () => {
    expect(risingLine([10, -5, 15])).toBe('0,100 33.3,50 66.7,75 100,0');
    expect(risingLine([0, 0])).toBe('');
    expect(risingLine([])).toBe('');
  });
});
