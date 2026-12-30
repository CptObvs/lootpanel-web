import { amountOn, colorOf, MAX_BET, MAX_FIELDS, place, WHEEL } from './roulette';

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
});
