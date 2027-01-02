import { Service } from '@angular/core';
import { concatMap, Observable, share } from 'rxjs';
import { api } from '../api/client';
import { eventStream$, retryWithBackoff, type ServerEvent } from '../api/event-stream';
import { request } from '../api/request';
import type { components } from '../api/schema';
import type {
  BlackjackTable,
  Reaction,
  TableReaction,
  UserReaction,
  RouletteTable,
} from './casino.service';
import type { FreeGames, GameStore, Instance, InstanceCreate, InstanceUpdate } from './miner-types';

type SteamGame = components['schemas']['SteamGame'];
type Points = components['schemas']['PointsResponse'];
type ChannelReward = components['schemas']['ChannelReward'];
type PointsGoalRequest = components['schemas']['PointsGoalRequest'];
type TwitchNow = components['schemas']['TwitchNow'];
type ClaimedDrop = components['schemas']['ClaimedDrop'];
export type Giveaway = components['schemas']['Giveaway'];
export type LeaderboardEntry = components['schemas']['LeaderboardEntry'];
export type ChatMessage = components['schemas']['ChatMessage'];
export type Chest = components['schemas']['ChestResponse'];
export type LatestFind = components['schemas']['LatestFind'];
export type SharedGame = components['schemas']['SharedGame'];
export type InstanceStats = components['schemas']['InstanceStats'];

/** These only come as events, which are not part of the API description. */
export type OnlineUser = Pick<ChatMessage, 'user_id' | 'username' | 'flair' | 'name_color'>;
export interface ShaftDug {
  user_id: string;
  /** Null for users who hide. */
  username: string | null;
  dug: number;
  layer: number;
  metres: number;
  goal: number;
}

export type SteamAction = 'login' | 'pause' | 'resume';
export type InstanceAction = 'start' | 'stop' | 'restart';

export type ServerUpdate =
  /** Also after a lost connection, so changes may have been missed. */
  | { type: 'connected' }
  | { type: 'changed'; instance: Instance }
  | { type: 'deleted'; id: string }
  | { type: 'chat'; message: ChatMessage }
  | { type: 'chat_deleted'; id: string }
  | { type: 'roulette'; table: RouletteTable }
  | { type: 'reaction'; reaction: TableReaction }
  | { type: 'blackjack'; table: BlackjackTable }
  | { type: 'online'; users: OnlineUser[] }
  | { type: 'cheer'; cheer: UserReaction }
  | { type: 'shaft'; shaft: ShaftDug };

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
    case 'roulette':
      return [{ type: 'roulette', table: JSON.parse(data) as RouletteTable }];
    case 'table_reaction':
      return [{ type: 'reaction', reaction: JSON.parse(data) as TableReaction }];
    case 'blackjack':
      return [{ type: 'blackjack', table: JSON.parse(data) as BlackjackTable }];
    case 'online':
      return [{ type: 'online', users: JSON.parse(data) as OnlineUser[] }];
    case 'cheer':
      return [{ type: 'cheer', cheer: JSON.parse(data) as UserReaction }];
    case 'shaft':
      return [{ type: 'shaft', shaft: JSON.parse(data) as ShaftDug }];
    default:
      return [];
  }
}

@Service()
export class InstancesService {
  /** Changes of all visible instances, the chat and the tables of the casino. Reconnects by itself and never ends. */
  readonly events$: Observable<ServerUpdate> = eventStream$((signal) =>
    api.GET('/events', { parseAs: 'stream', signal }),
  ).pipe(
    concatMap((events): ServerUpdate[] =>
      events.length > 0 ? events.flatMap(toUpdates) : [{ type: 'connected' }],
    ),
    retryWithBackoff(),
    share(),
  );

  /** Shows a picture to somebody who is online. */
  cheer(userId: string, reaction: Reaction): Promise<unknown> {
    return request(
      api.POST('/online/{userId}/cheers', { params: { path: { userId } }, body: { reaction } }),
    );
  }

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

  pin(id: string, pinned: boolean): Promise<Instance> {
    return request(api.PUT('/instances/{id}/pin', { ...path(id), body: { pinned } }));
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

  /** What a channel offers for points. Twitch does not list it for every channel. */
  rewards(id: string, streamer: string): Promise<ChannelReward[]> {
    return request(
      api.GET('/instances/{id}/streamers/{streamer}/rewards', {
        params: { path: { id, streamer } },
      }),
    );
  }

  setGoal(id: string, streamer: string, body: PointsGoalRequest): Promise<unknown> {
    return request(
      api.PUT('/instances/{id}/streamers/{streamer}/goal', {
        params: { path: { id, streamer } },
        body,
      }),
    );
  }

  removeGoal(id: string, streamer: string): Promise<unknown> {
    return request(
      api.DELETE('/instances/{id}/streamers/{streamer}/goal', {
        params: { path: { id, streamer } },
      }),
    );
  }

  drops(id: string): Promise<ClaimedDrop[]> {
    return request(api.GET('/instances/{id}/drops', path(id)));
  }

  twitchNow(id: string): Promise<TwitchNow> {
    return request(api.GET('/instances/{id}/now', path(id)));
  }

  /** Without a channel, the bot chooses again. */
  watchChannel(id: string, channel_id?: number): Promise<unknown> {
    return request(api.PUT('/instances/{id}/channel', { ...path(id), body: { channel_id } }));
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

  /** What the bots of all users have claimed in the last days. */
  latestFinds(): Promise<LatestFind[]> {
    return request(api.GET('/leaderboard/finds'));
  }

  /** What several users own and can play together online. */
  sharedGames(): Promise<SharedGame[]> {
    return request(api.GET('/leaderboard/shared-games'));
  }

  /** The page is open. Worth a little experience for a while. */
  visit(): Promise<unknown> {
    return request(api.POST('/leaderboard/visit'));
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

  chatMessages(): Promise<ChatMessage[]> {
    return request(api.GET('/chat'));
  }

  sendChatMessage(message: string): Promise<ChatMessage> {
    return request(api.POST('/chat', { body: { message } }));
  }

  deleteChatMessage(id: string): Promise<unknown> {
    return request(api.DELETE('/chat/{id}', path(id)));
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
