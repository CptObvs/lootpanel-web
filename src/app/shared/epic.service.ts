import { Service } from '@angular/core';
import { api } from '../api/client';
import { request } from '../api/request';
import type { components } from '../api/schema';

type Schemas = components['schemas'];
export type EpicGames = Schemas['EpicGames'];
export type EpicAccount = Schemas['EpicAccountResponse'];

/** The free games of Epic and the account for which LootPanel claims them. */
@Service()
export class EpicService {
  /** What is free now and what comes next. */
  games(): Promise<EpicGames> {
    return request(api.GET('/epic/free-games'));
  }

  account(): Promise<EpicAccount> {
    return request(api.GET('/epic/account'));
  }

  startLogin() {
    return request(api.POST('/epic/account/login'));
  }

  /** The address is the one of the page that does not load after the login. */
  finishLogin(address: string): Promise<EpicAccount> {
    return request(api.PUT('/epic/account/login', { body: { address } }));
  }

  /** Looks for games in the background. */
  check() {
    return request(api.POST('/epic/account/check'));
  }

  disconnect() {
    return request(api.DELETE('/epic/account'));
  }
}
