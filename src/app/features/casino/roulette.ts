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

export const MAX_BET = 500;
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

const TURN = 360;
/** How far to turn the wheel for a number to be at the top. */
export const angleOf = (number: number): number => (-WHEEL.indexOf(number) * TURN) / WHEEL.length;

/** When the ball lies in its pocket, as a part of the time. From then on, it moves with the wheel. */
export const LANDS_AT = 0.82;
const BALL_TURNS = 5;

/** Where the wheel and the ball are, in degrees. Both start and end at the top, in opposite directions. */
export function spinAt(time: number, from: number, to: number): { wheel: number; ball: number } {
  const travel = TURN + ((((angleOf(to) - angleOf(from)) % TURN) + TURN) % TURN);
  const left = travel * (1 - time) ** 2;
  const lead = (BALL_TURNS * TURN + travel) * Math.max(0, 1 - time / LANDS_AT) ** 2;
  return { wheel: angleOf(to) - left, ball: lead - left };
}
