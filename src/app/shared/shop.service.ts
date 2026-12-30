import { Service } from '@angular/core';
import { api } from '../api/client';
import { request } from '../api/request';
import type { components } from '../api/schema';

type Schemas = components['schemas'];
export type Shop = Schemas['ShopResponse'];
export type Reward = Schemas['RewardResponse'];
export type Flair = Schemas['Flair'];
export type AdminPurchase = Schemas['AdminPurchaseResponse'];
export type NewOffer = Schemas['OfferRequest'];
export type NewReward = Schemas['RewardRequest'];

const path = (id: string) => ({ params: { path: { id } } });

/** Where coins turn into keys and other rewards. */
@Service()
export class ShopService {
  shop() {
    return request(api.GET('/shop'));
  }

  buy({ id, price }: Reward) {
    return request(api.POST('/shop/rewards/{id}/buy', { ...path(id), body: { price } }));
  }

  offer(body: NewOffer) {
    return request(api.POST('/shop/offers', { body }));
  }

  withdraw(id: string) {
    return request(api.DELETE('/shop/offers/{id}', path(id)));
  }

  buyFlair(flair: Flair) {
    return request(api.POST('/shop/flairs', { body: { flair } }));
  }

  wear(flair: Flair | null) {
    return request(api.PUT('/shop/flair', { body: { flair: flair ?? undefined } }));
  }

  /** For admins: all rewards and who has bought something. */
  overview() {
    return request(api.GET('/admin/shop'));
  }

  add(body: NewReward) {
    return request(api.POST('/admin/shop/rewards', { body }));
  }

  restock(id: string, items: string[]) {
    return request(api.POST('/admin/shop/rewards/{id}/items', { ...path(id), body: { items } }));
  }

  approve(id: string) {
    return request(api.POST('/admin/shop/rewards/{id}/approve', path(id)));
  }

  delete(id: string) {
    return request(api.DELETE('/admin/shop/rewards/{id}', path(id)));
  }

  refund(purchaseId: string) {
    return request(api.POST('/admin/shop/purchases/{id}/refund', path(purchaseId)));
  }
}
