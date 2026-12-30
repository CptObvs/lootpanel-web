import type { Duel } from '../../shared/instances.service';

export const HUNT_SIZE = 7;
export const HUNT_GOAL = 6;

/** A chest is found by the user or the opponent, or it is what nobody has found. */
export type HuntCell = { index: number; isLast: boolean } & (
  { kind: 'closed' | 'mine' | 'theirs' | 'left' } | { kind: 'clue'; clue: number }
);

/** The whole field, row by row. */
export function huntCells({ open, hidden, last_cell }: NonNullable<Duel['hunt']>): HuntCell[] {
  const known = new Map(open.map((entry) => [entry.cell, entry]));
  return Array.from({ length: HUNT_SIZE * HUNT_SIZE }, (_, index): HuntCell => {
    const cell = { index, isLast: index === last_cell };
    const content = known.get(index);
    if (!content) return { ...cell, kind: hidden.includes(index) ? 'left' : 'closed' };
    if (content.mine === null) return { ...cell, kind: 'clue', clue: content.clue ?? 0 };
    return { ...cell, kind: content.mine ? 'mine' : 'theirs' };
  });
}

/** Where an arrow key leads from a cell. Stays inside the field. */
export function neighbour(index: number, key: string): number {
  const column = index % HUNT_SIZE;
  if (key === 'ArrowLeft') return column > 0 ? index - 1 : index;
  if (key === 'ArrowRight') return column < HUNT_SIZE - 1 ? index + 1 : index;
  if (key === 'ArrowUp') return index >= HUNT_SIZE ? index - HUNT_SIZE : index;
  if (key === 'ArrowDown') return index < HUNT_SIZE * (HUNT_SIZE - 1) ? index + HUNT_SIZE : index;
  return index;
}
