import type { BlackjackPlayer, BlackjackTable } from '../../shared/casino.service';
import { endOf, framesTo, seatsFor, totalOf, type View, viewOf } from './blackjack';

const player = (user_id: string, cards: string[], more: Partial<BlackjackPlayer> = {}) => ({
  user_id,
  username: user_id,
  flair: null,
  name_color: null,
  bet: 5,
  cards,
  total: totalOf(cards),
  done: false,
  result: null,
  won: 0,
  ...more,
});
const table = (more: Partial<BlackjackTable>): BlackjackTable => ({
  version: 1,
  starts_in_ms: null,
  ends_in_ms: null,
  dealer: [],
  dealer_total: 0,
  players: [],
  last_round: null,
  ...more,
});
const EMPTY: View = { dealer: [], players: [], isOver: false };
const cardsOf = ({ dealer, players }: View) =>
  [dealer, ...players.map(({ cards }) => cards)].map((cards) =>
    cards.map((card) => card ?? '?').join(' '),
  );

describe('blackjack', () => {
  it('counts an ace as 11 if that is not too much', () => {
    expect(totalOf(['AS', 'KH'])).toBe(21);
    expect(totalOf(['AS', 'AH', '9C'])).toBe(21);
    expect(totalOf(['AS', '10H', '5C'])).toBe(16);
    expect(totalOf(['QS', null])).toBe(10);
  });

  it('deals one card after the other, the hidden one last', () => {
    const dealt = viewOf(
      table({ dealer: ['9C'], players: [player('a', ['2H', '3H']), player('b', ['4H', '5H'])] }),
      true,
    );
    expect(framesTo(EMPTY, dealt).map(cardsOf)).toEqual([
      ['', '2H', ''],
      ['', '2H', '4H'],
      ['9C', '2H', '4H'],
      ['9C', '2H 3H', '4H'],
      ['9C', '2H 3H', '4H 5H'],
      ['9C ?', '2H 3H', '4H 5H'],
    ]);
    // Only what is new, and nothing if there is nothing.
    const hit = {
      ...dealt,
      players: [player('a', ['2H', '3H', '6H']), dealt.players[1]],
    };
    expect(framesTo(dealt, hit)).toEqual([hit]);
    expect(framesTo(dealt, dealt)).toEqual([dealt]);
  });

  it('turns the hidden card, draws, and only then tells the results', () => {
    const before = viewOf(table({ dealer: ['9C'], players: [player('a', ['KH', '9H'])] }), true);
    const last = {
      id: '1',
      dealer: ['9C', '2D', '8S'],
      dealer_total: 19,
      players: [player('a', ['KH', '9H'], { result: 'draw', won: 5 })],
    };
    const ended = table({ players: [player('b', [])], last_round: last });
    const frames = framesTo(before, endOf(last, ended));
    expect(frames.map(cardsOf)).toEqual([
      ['9C 2D', 'KH 9H', ''],
      ['9C 2D 8S', 'KH 9H', ''],
      ['9C 2D 8S', 'KH 9H', ''],
    ]);
    expect(frames.map(({ players }) => players[0].result)).toEqual([null, null, 'draw']);
  });

  it('clears the table before another round, even if one was missed', () => {
    const next = viewOf(table({ dealer: ['9C'], players: [player('a', ['2H', '3H'])] }), true);
    const other: View = { dealer: ['8C', null], players: [player('a', ['KH'])], isOver: false };
    for (const before of [other, { ...next, isOver: true }]) {
      expect(cardsOf(framesTo(before, next)[0])).toEqual(['', '']);
      expect(framesTo(before, next).length).toBe(5);
    }
  });

  it('keeps the last round on the table for those who have seen it', () => {
    const last = {
      id: '1',
      dealer: ['9C', 'KD'],
      dealer_total: 19,
      players: [player('a', ['2H'], { result: 'lost' }), player('b', ['3H'], { result: 'lost' })],
    };
    const ended = table({ players: [player('a', [])], last_round: last });
    expect(cardsOf(viewOf(ended, true))).toEqual(['9C KD', '', '3H']);
    expect(cardsOf(viewOf(ended, false))).toEqual(['', '']);
  });

  it('keeps the places of those who stay', () => {
    const seats = seatsFor([null, null, null], ['a', 'b']);
    expect(seats).toEqual(['a', 'b', null]);
    expect(seatsFor(seats, ['b', 'c'])).toEqual(['c', 'b', null]);
    expect(seatsFor(seats, ['a', 'b', 'c', 'd'])).toEqual(['a', 'b', 'c']);
  });
});
