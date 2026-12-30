import { Service } from '@angular/core';
import { api } from '../api/client';
import { request } from '../api/request';
import type { GameStore } from './miner-types';

/** The accounts of a games bot at the stores where LootPanel claims itself. */
@Service()
export class StoresService {
  startLogin(id: string, store: GameStore) {
    return request(
      api.POST('/instances/{id}/stores/{store}/login', { params: { path: { id, store } } }),
    );
  }

  /** The address is the one of the page after the login. */
  finishLogin(id: string, store: GameStore, address: string) {
    return request(
      api.PUT('/instances/{id}/stores/{store}/login', {
        params: { path: { id, store } },
        body: { address },
      }),
    );
  }

  /** Whether the user has confirmed the login at the store. */
  checkLogin(id: string, store: GameStore) {
    return request(
      api.POST('/instances/{id}/stores/{store}/login/check', { params: { path: { id, store } } }),
    );
  }

  disconnect(id: string, store: GameStore) {
    return request(
      api.DELETE('/instances/{id}/stores/{store}', { params: { path: { id, store } } }),
    );
  }
}
