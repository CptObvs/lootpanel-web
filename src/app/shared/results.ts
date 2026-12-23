import { computed, inject, type Signal } from '@angular/core';
import { InstancesService } from './instances.service';
import { lastingResource } from './lasting-resource';
import type { FoundGame } from './miner-types';
import { pollWhileVisible } from './polling';

const REFRESH_MS = 60_000;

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
  injectResults(id, (service, bot) => service.points(bot));

export const injectDrops = (id: Signal<string>) =>
  injectResults(id, (service, bot) => service.drops(bot));

/** The games and store accounts of some bots. */
export function injectFreeGames(instanceIds: Signal<string[]>) {
  // As text, because a new array with the same ids is no reason to load again.
  const ids = computed(() => instanceIds().join());
  const resource = injectResults(ids, async (service, joined) => {
    const bots = joined ? joined.split(',') : [];
    const results = await Promise.all(
      bots.map(async (bot) => {
        const { accounts, games } = await service.freeGames(bot);
        return { accounts, games: games.map((game): FoundGame => ({ ...game, instance_id: bot })) };
      }),
    );
    return {
      accounts: results.flatMap(({ accounts }) => accounts),
      games: results.flatMap(({ games }) => games),
    };
  });
  return {
    games: computed(() => resource.value()?.games ?? []),
    accounts: computed(() => resource.value()?.accounts ?? []),
    error: resource.error,
    reload: resource.reload,
  };
}
