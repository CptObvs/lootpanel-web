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

/** What to show one after the other, so that each card comes on its own and the results at the end. */
export function framesTo(from: View, to: View): View[] {
  const isShown = from.isOver && to.isOver && from.dealer.join() === to.dealer.join();
  if (to.dealer.length === 0 || isShown) return [to];
  const cardsBefore = ({ user_id }: BlackjackPlayer) =>
    from.players.find((player) => player.user_id === user_id)?.cards ?? [];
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
    })),
    isOver: false,
  };
  const frames: View[] = isSameRound || from.dealer.length === 0 ? [] : [view];
  const show = (next: Partial<View>) => frames.push((view = { ...view, ...next }));

  const most = Math.max(2, ...to.players.map(({ cards }) => cards.length));
  for (let index = 0; index < most; index++) {
    for (const { user_id, cards } of to.players) {
      const shown = view.players.find((player) => player.user_id === user_id)!.cards;
      if (index >= shown.length && index < cards.length) {
        show({
          players: view.players.map((player) =>
            player.user_id === user_id ? { ...player, cards: cards.slice(0, index + 1) } : player,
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
