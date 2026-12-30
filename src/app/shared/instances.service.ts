import { Service } from '@angular/core';
import { concatMap, Observable, share } from 'rxjs';
import { api } from '../api/client';
import { eventStream$, retryWithBackoff, type ServerEvent } from '../api/event-stream';
import { request } from '../api/request';
import type { components } from '../api/schema';
import type { FreeGames, GameStore, Instance, InstanceCreate, InstanceUpdate } from './miner-types';

type SteamGame = components['schemas']['SteamGame'];
type Points = components['schemas']['PointsResponse'];
type ClaimedDrop = components['schemas']['ClaimedDrop'];
type EpicGames = components['schemas']['EpicGames'];
export type Giveaway = components['schemas']['Giveaway'];
export type LeaderboardEntry = components['schemas']['LeaderboardEntry'];
export type ChatMessage = components['schemas']['ChatMessage'];
export type Chest = components['schemas']['ChestResponse'];
export type Duel = components['schemas']['DuelResponse'];
export type Player = components['schemas']['Player'];
type Lock = components['schemas']['LockResponse'];
export type InstanceStats = components['schemas']['InstanceStats'];

export type SteamAction = 'login' | 'pause' | 'resume';
export type InstanceAction = 'start' | 'stop' | 'restart';

export type ServerUpdate =
  /** Also after a lost connection, so changes may have been missed. */
  | { type: 'connected' }
  | { type: 'changed'; instance: Instance }
  | { type: 'deleted'; id: string }
  | { type: 'chat'; message: ChatMessage }
  | { type: 'chat_deleted'; id: string }
  /** Somebody has played, or challenged the user. */
  | { type: 'duel' };

const path = (id: string) => ({ params: { path: { id } } });

function toUpdates({ name, data }: ServerEvent): ServerUpdate[] {
  switch (name) {
    case 'instance':
      return [{ type: 'changed', instance: JSON.parse(data) as Instance }];
    case 'instance_deleted':
      return [{ type: 'deleted', id: (JSON.parse(data) as Pick<Instance, 'id'>).id }];
    case 'chat_message':
      return [{ type: 'chat', message: JSON.parse(data) as ChatMessage }];
    case 'chat_message_deleted':
      return [{ type: 'chat_deleted', id: (JSON.parse(data) as Pick<ChatMessage, 'id'>).id }];
    case 'duel':
      return [{ type: 'duel' }];
    default:
      return [];
  }
}

@Service()
export class InstancesService {
  /** Changes of all visible instances and the chat. Reconnects by itself and never ends. */
  readonly events$: Observable<ServerUpdate> = eventStream$((signal) =>
    api.GET('/events', { parseAs: 'stream', signal }),
  ).pipe(
    concatMap((events): ServerUpdate[] =>
      events.length > 0 ? events.flatMap(toUpdates) : [{ type: 'connected' }],
    ),
    retryWithBackoff(),
    share(),
  );

  list(): Promise<Instance[]> {
    return request(api.GET('/instances'));
  }

  create(body: InstanceCreate): Promise<Instance> {
    return request(api.POST('/instances', { body }));
  }

  update(id: string, changes: InstanceUpdate): Promise<Instance> {
    return request(api.PATCH('/instances/{id}', { ...path(id), body: changes }));
  }

  delete(id: string): Promise<unknown> {
    return request(api.DELETE('/instances/{id}', path(id)));
  }

  /** Returns at once. The outcome, e.g. running, arrives as an event. */
  control(id: string, action: InstanceAction | 'extend'): Promise<Instance> {
    return request(api.POST(`/instances/{id}/${action}`, path(id)));
  }

  /** Open the login page of a store in the bot's browser, instead of the bot. */
  openLogin(id: string, store: GameStore): Promise<Instance> {
    return request(api.POST('/instances/{id}/login', { ...path(id), body: { store } }));
  }

  /** The user has logged in to the store that is open. */
  confirmLogin(id: string): Promise<Instance> {
    return request(api.POST('/instances/{id}/login/confirm', path(id)));
  }

  /** Where to open the instance's web UI. The address only works for a minute, as it logs the browser in. */
  async webUiUrl(id: string): Promise<string> {
    return (await request(api.POST('/instances/{id}/ui-session', path(id)))).url;
  }

  stats(id: string): Promise<InstanceStats> {
    return request(api.GET('/instances/{id}/stats', path(id)));
  }

  points(id: string): Promise<Points> {
    return request(api.GET('/instances/{id}/points', path(id)));
  }

  drops(id: string): Promise<ClaimedDrop[]> {
    return request(api.GET('/instances/{id}/drops', path(id)));
  }

  /** Get a link and a code that log the bot in to Kick. */
  startKickLogin(id: string): Promise<Instance> {
    return request(api.POST('/instances/{id}/kick/login', path(id)));
  }

  setKickToken(id: string, token: string): Promise<Instance> {
    return request(api.PUT('/instances/{id}/kick/token', { ...path(id), body: { token } }));
  }

  kickGames(id: string): Promise<string[]> {
    return request(api.GET('/instances/{id}/kick/games', path(id)));
  }

  /** Log the bot in with the Steam app, or let the owner play in peace. */
  controlSteam(id: string, action: SteamAction): Promise<Instance> {
    return request(api.POST(`/instances/{id}/steam/${action}`, path(id)));
  }

  steamGames(id: string): Promise<SteamGame[]> {
    return request(api.GET('/instances/{id}/steam/games', path(id)));
  }

  /** What the bots of all users have collected. */
  leaderboard(): Promise<LeaderboardEntry[]> {
    return request(api.GET('/leaderboard'));
  }

  /** Whether today's chest is open. */
  chest(): Promise<Chest> {
    return request(api.GET('/leaderboard/chest'));
  }

  openChest(): Promise<Chest> {
    return request(api.POST('/leaderboard/chest'));
  }

  /** Whether the others see the user there. */
  setVisibility(visible: boolean): Promise<unknown> {
    return request(api.PUT('/leaderboard/visibility', { body: { visible } }));
  }

  /** One's own duels and everyone to play against. */
  games(): Promise<components['schemas']['GamesResponse']> {
    return request(api.GET('/games'));
  }

  challenge(game: Duel['game'], opponentId: string): Promise<Duel> {
    return request(api.POST('/games/duels', { body: { game, opponent_id: opponentId } }));
  }

  dig(id: string, cell: number): Promise<Duel> {
    return request(api.POST('/games/duels/{id}/dig', { ...path(id), body: { cell } }));
  }

  sendBots(id: string, bots: number[]): Promise<Duel> {
    return request(api.POST('/games/duels/{id}/bots', { ...path(id), body: { bots } }));
  }

  giveUp(id: string): Promise<Duel> {
    return request(api.POST('/games/duels/{id}/give-up', path(id)));
  }

  /** The lock of the day. */
  lock(): Promise<Lock> {
    return request(api.GET('/games/lock'));
  }

  guessLock(day: string, guess: string): Promise<Lock> {
    return request(api.POST('/games/lock', { body: { day, guess } }));
  }

  chatMessages(): Promise<ChatMessage[]> {
    return request(api.GET('/chat'));
  }

  sendChatMessage(message: string): Promise<ChatMessage> {
    return request(api.POST('/chat', { body: { message } }));
  }

  deleteChatMessage(id: string): Promise<unknown> {
    return request(api.DELETE('/chat/{id}', path(id)));
  }

  /** What Epic gives away now. */
  epicGames(): Promise<EpicGames> {
    return request(api.GET('/epic/free-games'));
  }

  /** What all stores give away now. */
  giveaways(): Promise<Giveaway[]> {
    return request(api.GET('/giveaways'));
  }

  freeGames(id: string): Promise<FreeGames> {
    return request(api.GET('/instances/{id}/games', path(id)));
  }

  markCode(id: string, code: string, redeemed: boolean): Promise<unknown> {
    return request(
      api.PUT('/instances/{id}/redeemed-codes', { ...path(id), body: { code, redeemed } }),
    );
  }

  downloadLog(id: string): Promise<Blob> {
    return request(api.GET('/instances/{id}/logs/download', { ...path(id), parseAs: 'blob' }));
  }
}
