import { huntCells, neighbour } from './hunt-cells';

describe('huntCells', () => {
  it('shows what is open and, at the end, what is left', () => {
    const cells = huntCells({
      open: [
        { cell: 0, mine: true, clue: null },
        { cell: 1, mine: false, clue: null },
        { cell: 2, mine: null, clue: 0 },
      ],
      my_chests: 1,
      their_chests: 1,
      last_cell: 2,
      hidden: [4],
    });
    expect(cells).toHaveLength(49);
    expect(cells.slice(0, 5)).toEqual([
      { index: 0, isLast: false, kind: 'mine' },
      { index: 1, isLast: false, kind: 'theirs' },
      { index: 2, isLast: true, kind: 'clue', clue: 0 },
      { index: 3, isLast: false, kind: 'closed' },
      { index: 4, isLast: false, kind: 'left' },
    ]);
  });
});

describe('neighbour', () => {
  it('stays inside the field', () => {
    const from = (index: number) =>
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].map((key) => neighbour(index, key));
    expect(from(0)).toEqual([0, 1, 0, 7]);
    expect(from(48)).toEqual([47, 48, 41, 48]);
  });
});
