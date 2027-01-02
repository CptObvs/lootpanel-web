import type { BlackjackPlayer, BlackjackTable } from '../../shared/casino.service';

/** What lies on the table. A card that nobody may see yet is null. */
export interface View {
  dealer: (string | null)[];
  players: BlackjackPlayer[];
  isOver: boolean;
}

type Round = NonNullable<BlackjackTable['last_round']>;

/** Same as in the backend. */
export const SEATS = 6;
const GOAL = 21;

/** Whoever has split has two hands. */
const keyOf = ({ user_id, hand }: BlackjackPlayer): string => `${user_id}/${hand}`;

/** Same as in the backend: two cards that count the same. */
export const canSplit = (cards: string[]): boolean =>
  cards.length === 2 && totalOf([cards[0]]) === totalOf([cards[1]]);

/** An ace counts 11 as long as that is not too much. */
export function totalOf(cards: (string | null)[]): number {
  const ranks = cards.filter((card) => card !== null).map((card) => card.slice(0, -1));
  const low = ranks.reduce((total, rank) => total + (rank === 'A' ? 1 : Number(rank) || 10), 0);
  return ranks.includes('A') && low + 10 <= GOAL ? low + 10 : low;
}

const without = (players: BlackjackPlayer[], others: BlackjackPlayer[]) =>
  players.filter((player) => !others.some(({ user_id }) => user_id === player.user_id));

/** The end of a round, with those who wait for the next one. */
export const endOf = (round: Round, { players }: BlackjackTable): View => ({
  dealer: round.dealer,
  players: [
    ...round.players,
    ...without(players, round.players).map((player) => ({ ...player, cards: [] })),
  ],
  isOver: true,
});

/** The last round stays on the table until the next one, if the user has seen it. */
export function viewOf(table: BlackjackTable, showsLast: boolean): View {
  const { dealer, players, last_round: last } = table;
  if (dealer.length > 0) return { dealer: [...dealer, null], players, isOver: false };
  if (!last || !showsLast) return { dealer: [], players, isOver: false };
  return {
    dealer: last.dealer,
    players: [...players, ...without(last.players, players)],
    isOver: true,
  };
}

/** If somebody has just split, their cards already lie apart. So only the new ones are dealt. */
function splitLike(from: View, to: View): View {
  const isNew = ({ user_id }: BlackjackPlayer) =>
    to.players.some((player) => player.user_id === user_id && player.hand === 1) &&
    !from.players.some((player) => player.user_id === user_id && player.hand === 1);
  return {
    ...from,
    players: from.players.flatMap((player) =>
      isNew(player) && player.cards.length === 2
        ? player.cards.map((card, hand) => ({ ...player, hand, cards: [card] }))
        : [player],
    ),
  };
}

/** What to show one after the other, so that each card comes on its own and the results at the end. */
export function framesTo(before: View, to: View): View[] {
  const from = splitLike(before, to);
  const isShown = from.isOver && to.isOver && from.dealer.join() === to.dealer.join();
  if (to.dealer.length === 0 || isShown) return [to];
  const cardsBefore = (hand: BlackjackPlayer) =>
    from.players.find((player) => keyOf(player) === keyOf(hand))?.cards ?? [];
  const isSameRound =
    !from.isOver &&
    (from.dealer.length === 0 || from.dealer[0] === to.dealer[0]) &&
    to.players.every((player) => cardsBefore(player).every((card, i) => card === player.cards[i]));
  const known = isSameRound ? from : { dealer: [], players: [] };

  let view: View = {
    dealer: known.dealer,
    players: to.players.map((player) => ({
      ...player,
      cards: isSameRound ? cardsBefore(player) : [],
      result: null,
      won: 0,
      pot: 0,
    })),
    isOver: false,
  };
  const frames: View[] = isSameRound || from.dealer.length === 0 ? [] : [view];
  const show = (next: Partial<View>) => frames.push((view = { ...view, ...next }));

  const most = Math.max(2, ...to.players.map(({ cards }) => cards.length));
  for (let index = 0; index < most; index++) {
    for (const hand of to.players) {
      const { cards } = hand;
      const shown = view.players.find((player) => keyOf(player) === keyOf(hand))!.cards;
      if (index >= shown.length && index < cards.length) {
        show({
          players: view.players.map((player) =>
            keyOf(player) === keyOf(hand)
              ? { ...player, cards: cards.slice(0, index + 1) }
              : player,
          ),
        });
      }
    }
    if (index < 2 && index >= view.dealer.length) {
      show({ dealer: [...view.dealer, index === 0 ? to.dealer[0] : null] });
    }
  }
  if (to.isOver) {
    for (let count = 2; count <= to.dealer.length; count++) {
      show({ dealer: to.dealer.slice(0, count) });
    }
  } else frames.pop();
  return [...frames, to];
}

/** Everybody keeps their place as long as they are at the table. */
export function seatsFor(before: (string | null)[], ids: string[]): (string | null)[] {
  const seats = before.map((id) => (id !== null && ids.includes(id) ? id : null));
  for (const id of ids) {
    const free = seats.indexOf(null);
    if (!seats.includes(id) && free >= 0) seats[free] = id;
  }
  return seats;
}
