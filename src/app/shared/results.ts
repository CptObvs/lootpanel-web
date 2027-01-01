import { computed, inject, type Signal } from '@angular/core';
import { InstancesService } from './instances.service';
import { lastingResource } from './lasting-resource';
import type { Bar } from './components/bar-chart';
import type { FoundGame, FreeGames } from './miner-types';
import { formatDay } from './periods';
import { pollWhileVisible } from './polling';

type Points = Awaited<ReturnType<InstancesService['points']>>;

const REFRESH_MS = 60_000;

/** The header and the results of a page ask for the same at the same time. Not for games: they are
 * loaded again after a change, which must not get an answer from before it. */
const pending = new Map<string, Promise<unknown>>();

function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  const running = pending.get(key) as Promise<T> | undefined;
  if (running) return running;
  const answer = load().finally(() => pending.delete(key));
  pending.set(key, answer);
  return answer;
}

/** What a bot has achieved, always up to date. Only call it where Angular can inject. */
function injectResults<T>(
  id: Signal<string>,
  load: (service: InstancesService, id: string) => Promise<T>,
) {
  const service = inject(InstancesService);
  const resource = lastingResource({
    params: id,
    loader: ({ params }) => load(service, params),
  });
  pollWhileVisible(resource, REFRESH_MS);
  return resource;
}

export const injectPoints = (id: Signal<string>) =>
  injectResults(id, (service, bot) => once(`points ${bot}`, () => service.points(bot)));

export const pointsByDay = (points: Points | undefined): Bar[] =>
  (points?.days ?? []).map(({ day, change }) => ({ label: formatDay(day), value: change }));

export const injectDrops = (id: Signal<string>) =>
  injectResults(id, (service, bot) => once(`drops ${bot}`, () => service.drops(bot)));

/** What a Twitch bot watches right now. */
export const injectTwitchNow = (id: Signal<string>) =>
  injectResults(id, (service, bot) => service.twitchNow(bot));

/** Games that have drops on Kick now. */
export const injectKickGames = (id: Signal<string>) =>
  injectResults(id, (service, bot) => service.kickGames(bot));

/** Games with trading cards that a Steam bot has found. */
export const injectSteamGames = (id: Signal<string>) =>
  injectResults(id, (service, bot) => once(`steam ${bot}`, () => service.steamGames(bot)));

/** The games and store accounts of some bots. */
export function injectFreeGames(instanceIds: Signal<string[]>) {
  // As text, because a new array with the same ids is no reason to load again.
  const ids = computed(() => instanceIds().join());
  type BotResults = { accounts: FreeGames['accounts']; games: FoundGame[] };
  /** Shown while a bot's results cannot be loaded, which must not hide those of the others. */
  const known = new Map<string, BotResults>();
  const resource = injectResults(ids, async (service, joined) => {
    const bots = joined ? joined.split(',') : [];
    let failure = '';
    await Promise.all(
      bots.map(async (bot) => {
        try {
          const { accounts, games } = await service.freeGames(bot);
          known.set(bot, { accounts, games: games.map((game) => ({ ...game, instance_id: bot })) });
        } catch (error) {
          failure = (error as Error).message;
        }
      }),
    );
    const results = bots.flatMap((bot) => known.get(bot) ?? []);
    return {
      failure,
      accounts: results.flatMap(({ accounts }) => accounts),
      games: results.flatMap(({ games }) => games),
    };
  });
  return {
    loaded: computed(() => resource.value() !== undefined),
    games: computed(() => resource.value()?.games ?? []),
    accounts: computed(() => resource.value()?.accounts ?? []),
    error: computed(() => resource.error() || (resource.value()?.failure ?? '')),
    reload: resource.reload,
  };
}
