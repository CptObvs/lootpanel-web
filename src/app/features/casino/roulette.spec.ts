import {
  amountOn,
  angleOf,
  colorOf,
  LANDS_AT,
  MAX_BET,
  MAX_FIELDS,
  place,
  spinAt,
  WHEEL,
  wins,
} from './roulette';

describe('roulette', () => {
  it('has every number once and 18 of each colour', () => {
    expect([...WHEEL].sort((a, b) => a - b)).toEqual(Array.from({ length: 37 }, (_, n) => n));
    const reds = WHEEL.filter((number) => colorOf(number) === 'red').sort((a, b) => a - b);
    // The same as in the backend.
    expect(reds).toEqual([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  });

  it('adds up chips on a field, but not without end', () => {
    let bets = place([], 'number', 7, 25);
    bets = place(bets, 'red', null, 100);
    bets = place(bets, 'number', 7, 5);
    expect(amountOn(bets, 'number', 7)).toBe(30);
    expect(amountOn(bets, 'number', 8)).toBe(0);
    for (let i = 0; i < 10; i++) bets = place(bets, 'red', null, 100);
    expect(amountOn(bets, 'red', null)).toBe(MAX_BET);
    for (let number = 0; number <= 36; number++) bets = place(bets, 'number', number, 1);
    expect(bets.length).toBe(MAX_FIELDS);
  });

  it('knows the winning fields', () => {
    const winners = (number: number) => [
      ...(['red', 'black', 'even', 'odd', 'low', 'high'] as const).filter((field) =>
        wins(field, null, number),
      ),
      ...[1, 2, 3].filter((dozen) => wins('dozen', dozen, number)),
    ];
    expect(winners(0)).toEqual([]);
    expect(winners(12)).toEqual(['red', 'even', 'low', 1]);
    expect(winners(35)).toEqual(['black', 'odd', 'high', 3]);
    expect(wins('number', 0, 0)).toBe(true);
    expect(wins('number', 1, 0)).toBe(false);
  });

  it('turns the wheel from one number to the next, with the ball in its pocket at the end', () => {
    const turned = (degrees: number) => Math.abs(Math.sin((degrees * Math.PI) / 360));
    for (const [from, to] of [
      [0, 26],
      [26, 0],
      [7, 7],
    ]) {
      const [start, landed, end] = [0, LANDS_AT, 1].map((time) => spinAt(time, from, to));
      expect(turned(start.wheel - angleOf(from))).toBeCloseTo(0);
      expect(turned(start.ball)).toBeCloseTo(0);
      expect(end.wheel).toBeCloseTo(angleOf(to));
      expect(end.ball).toBeCloseTo(0);
      // From then on, it moves with the wheel.
      expect(landed.ball).toBeCloseTo(landed.wheel - angleOf(to));
    }
  });
});
