import { Service } from '@angular/core';
import { api } from '../api/client';
import { request } from '../api/request';
import type { components } from '../api/schema';
import type { GameStore } from './miner-types';

type Schemas = components['schemas'];
export type OwnStore = Schemas['StoreResponse'];
export type StoreAccount = Schemas['StoreAccountResponse'];
export type StoreOptions = Schemas['StoreOptions'];

/** The stores where LootPanel claims games itself, without a bot. */
@Service()
export class StoresService {
  /** What is free there, and the own accounts. */
  all(): Promise<OwnStore[]> {
    return request(api.GET('/stores'));
  }

  startLogin(store: GameStore) {
    return request(api.POST('/stores/{store}/login', { params: { path: { store } } }));
  }

  /** The address is the one of the page after the login. */
  finishLogin(store: GameStore, address: string) {
    return request(
      api.PUT('/stores/{store}/login', { params: { path: { store } }, body: { address } }),
    );
  }

  /** Whether the user has confirmed the login at the store. */
  checkLogin(store: GameStore) {
    return request(api.POST('/stores/{store}/login/check', { params: { path: { store } } }));
  }

  setOptions(store: GameStore, options: StoreOptions) {
    return request(
      api.PUT('/stores/{store}/options', { params: { path: { store } }, body: options }),
    );
  }

  /** Looks for games in the background. */
  check(store: GameStore) {
    return request(api.POST('/stores/{store}/check', { params: { path: { store } } }));
  }

  disconnect(store: GameStore) {
    return request(api.DELETE('/stores/{store}', { params: { path: { store } } }));
  }
}
