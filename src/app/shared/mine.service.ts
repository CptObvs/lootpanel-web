import { Service } from '@angular/core';
import { api } from '../api/client';
import { request } from '../api/request';
import type { components } from '../api/schema';

export type Mine = components['schemas']['MineResponse'];
export type MineHelper = Mine['helpers'][number];
export type MineHelperName = MineHelper['helper'];
export type MineTool = Mine['tool'];
export type MinePerk = Mine['perks'][number];
export type MineReward = Mine['rewards'][number];
export type MineRelic = Mine['relics'][number];
export type MineGoal = Mine['goals'][number];

/** The mine. Every answer already contains what the helpers have done meanwhile. */
@Service()
export class MineService {
  /** Reports hits, 0 to only look. */
  dig(hits: number): Promise<Mine> {
    return request(api.POST('/mine/dig', { body: { hits } }));
  }

  hire(helper: MineHelperName, count: number): Promise<Mine> {
    return request(api.POST('/mine/helpers', { body: { helper, count } }));
  }

  buyTool(): Promise<Mine> {
    return request(api.POST('/mine/tool'));
  }

  /** Teaches a kind of helper something that stays, and raises its rank later. */
  buyTalent(helper: MineHelperName): Promise<Mine> {
    return request(api.POST('/mine/talents', { body: { helper } }));
  }

  buyPerk(perk: MinePerk['perk']): Promise<Mine> {
    return request(api.POST('/mine/perks', { body: { perk } }));
  }

  /** Each boss leaves a chest with a relic. */
  openChests(all: boolean): Promise<Mine> {
    return request(api.POST('/mine/chests', { body: { all } }));
  }

  /** Takes the reward for the next step. */
  claimGoal(goal: MineGoal['goal']): Promise<Mine> {
    return request(api.POST('/mine/goals', { body: { goal } }));
  }

  catchDrop(): Promise<Mine> {
    return request(api.POST('/mine/drop'));
  }

  /** All helpers join in for the next hits. */
  startSteam(): Promise<Mine> {
    return request(api.POST('/mine/steam'));
  }

  /** Pays coins to dig in the shaft of all users. */
  digShared(coins: number): Promise<Mine> {
    return request(api.POST('/mine/shared', { body: { coins } }));
  }

  moveOn(): Promise<Mine> {
    return request(api.POST('/mine/move-on'));
  }
}
