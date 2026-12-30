import { Service } from '@angular/core';
import { api } from '../api/client';
import { request } from '../api/request';
import type { components } from '../api/schema';

export type Casino = components['schemas']['CasinoResponse'];
export type BlackjackRound = components['schemas']['BlackjackResponse'];
export type AcidMine = components['schemas']['AcidMineResponse'];
export type RouletteBet = components['schemas']['RouletteBet'];
export type RouletteField = components['schemas']['RouletteField'];
export type RouletteTable = components['schemas']['RouletteTable'];

/** Games against the house, for coins that nobody can buy. */
@Service()
export class CasinoService {
  overview() {
    return request(api.GET('/casino'));
  }

  table() {
    return request(api.GET('/casino/roulette'));
  }

  /** Replaces all bets of the user in this round. None means to step back. */
  bet(bets: RouletteBet[], ready: boolean) {
    return request(api.PUT('/casino/roulette/bets', { body: { bets, ready } }));
  }

  deal(bet: number) {
    return request(api.POST('/casino/blackjack', { body: { bet } }));
  }

  move(move: 'hit' | 'stand' | 'double') {
    return request(api.POST(`/casino/blackjack/${move}`));
  }

  acidMine() {
    return request(api.GET('/casino/acid-mine'));
  }

  enterAcidMine() {
    return request(api.POST('/casino/acid-mine'));
  }

  turnStone(stone: number) {
    return request(api.POST('/casino/acid-mine/turn', { body: { stone } }));
  }

  leaveAcidMine() {
    return request(api.POST('/casino/acid-mine/leave'));
  }
}
