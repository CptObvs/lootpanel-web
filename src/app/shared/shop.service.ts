import { Service } from '@angular/core';
import { api } from '../api/client';
import { request } from '../api/request';
import type { components } from '../api/schema';

type Schemas = components['schemas'];
export type Shop = Schemas['ShopResponse'];
export type StoreGame = Schemas['StoreGame'];
export type Reward = Schemas['RewardResponse'];
export type Flair = Schemas['Flair'];
export type NameColor = Schemas['NameColor'];
export type UserBadge = Schemas['UserBadge'];
export type ShopExtra = Schemas['ShopExtra'];
export type SharedCode = Schemas['ShareCodeRequest'];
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

  /** Games at the stores whose title contains the text. */
  searchGames(text: string) {
    return request(api.GET('/games/search', { params: { query: { text } } }));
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

  buyNameColor(color: NameColor) {
    return request(api.POST('/shop/name-colors', { body: { color } }));
  }

  chooseNameColor(color: NameColor | null) {
    return request(api.PUT('/shop/name-color', { body: { color: color ?? undefined } }));
  }

  /** The megaphone needs a message, and the badge which one. */
  buyExtra(extra: ShopExtra, details: { message?: string; badge?: UserBadge } = {}) {
    return request(api.POST('/shop/extras', { body: { extra, ...details } }));
  }

  /** Offers a code that a bot of the user has found. */
  shareCode(body: SharedCode) {
    return request(api.POST('/shop/codes', { body }));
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
