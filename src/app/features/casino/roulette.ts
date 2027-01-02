import type { RouletteBet, RouletteField } from '../../shared/casino.service';

/** The numbers in their order on the wheel. */
export const WHEEL = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14,
  31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

/** On the wheel, the colours take turns after the zero. */
export function colorOf(number: number): 'green' | 'red' | 'black' {
  if (number === 0) return 'green';
  return WHEEL.indexOf(number) % 2 === 1 ? 'red' : 'black';
}

/** For one field, or one hand of blackjack. */
export const MAX_BET = 5_000;
export const MAX_FIELDS = 20;

const isSame = (bet: RouletteBet, field: RouletteField, pick: number | null) =>
  bet.field === field && bet.pick === pick;

export const amountOn = (bets: RouletteBet[], field: RouletteField, pick: number | null): number =>
  bets.find((bet) => isSame(bet, field, pick))?.amount ?? 0;

/** Puts more coins on a field, up to what the server allows. */
export function place(
  bets: RouletteBet[],
  field: RouletteField,
  pick: number | null,
  chip: number,
): RouletteBet[] {
  const amount = amountOn(bets, field, pick);
  if (amount === 0)
    return bets.length < MAX_FIELDS ? [...bets, { field, pick, amount: chip }] : bets;
  return bets.map((bet) =>
    isSame(bet, field, pick) ? { ...bet, amount: Math.min(MAX_BET, amount + chip) } : bet,
  );
}

/** Same as in the backend. The zero only wins as a number. */
export function wins(field: RouletteField, pick: number | null, number: number): boolean {
  if (field === 'number') return number === pick;
  if (number === 0) return false;
  switch (field) {
    case 'dozen':
      return Math.ceil(number / 12) === pick;
    case 'even':
      return number % 2 === 0;
    case 'odd':
      return number % 2 === 1;
    case 'low':
      return number <= 18;
    case 'high':
      return number > 18;
    default:
      return colorOf(number) === field;
  }
}

/** Full turns of the wheel that roll by before the result. */
export const TURNS = 1;

/** How many numbers roll by from one result to the next. */
export const distance = (from: number, to: number): number =>
  TURNS * WHEEL.length + ((WHEEL.indexOf(to) - WHEEL.indexOf(from) + WHEEL.length) % WHEEL.length);

/** How much of the way is done at a time, both from 0 to 1. The last numbers creep by. */
export const rolled = (time: number): number => 1 - (1 - time) ** 3;

/** When the edges between two numbers pass the pointer, from 0 to 1. */
export function edgeTimes(way: number): number[] {
  return Array.from(
    { length: Math.floor(way + 0.5) },
    (_, edge) => 1 - (1 - (edge + 0.5) / way) ** (1 / 3),
  );
}
