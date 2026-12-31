import { Component, computed, inject, signal } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { ErrorView } from '../../../shared/components/error-view';
import { Icon } from '../../../shared/components/icon';
import { LoadingView } from '../../../shared/components/loading-view';
import { formatDateTime } from '../../../shared/dates';
import { t } from '../../../shared/i18n/i18n';
import { lastingResource } from '../../../shared/lasting-resource';
import { formatNumber } from '../../../shared/numbers';
import { type AdminPurchase, type Reward, ShopService } from '../../../shared/shop.service';
import { storeName } from '../../../shared/stores';
import { RewardDialog } from '../components/reward-dialog';
import { Confirmation } from '../confirmation';

/** What users can buy with their coins, and what they have bought. */
@Component({
  selector: 'app-shop-section',
  imports: [Button, ErrorView, Icon, LoadingView, RewardDialog],
  host: { class: 'block space-y-5' },
  templateUrl: './shop.html',
})
export class ShopSection {
  protected readonly t = t;
  protected readonly storeName = storeName;
  protected readonly formatNumber = formatNumber;
  private readonly api = inject(ShopService);
  private readonly confirmation = inject(Confirmation);
  protected readonly shop = lastingResource({ loader: () => this.api.overview() });
  /** Null for a new reward, undefined while no dialog is open. */
  protected readonly editing = signal<Reward | null | undefined>(undefined);
  /** Offers that wait for an admin first. */
  protected readonly rewards = computed(() =>
    [...(this.shop.value()?.rewards ?? [])].sort((a, b) => +a.approved - +b.approved),
  );

  protected summary({ username, bought_at, price }: AdminPurchase): string {
    return [username, formatDateTime(bought_at), t().shop.coins(formatNumber(price))].join(', ');
  }

  protected approve({ id }: Reward): void {
    this.report(this.api.approve(id), t().shop.approved);
  }

  protected askToDelete({ id, title }: Reward): void {
    this.confirmation.ask({
      title: t().shop.deleteTitle(title),
      message: t().shop.deleteText,
      action: t().common.delete,
      onConfirm: () => this.report(this.api.delete(id), t().shop.deleted),
    });
  }

  protected askToRefund({ id, title, username, price }: AdminPurchase): void {
    this.confirmation.ask({
      title: t().shop.refundTitle(title),
      message: t().shop.refundText(username, formatNumber(price)),
      action: t().shop.refund,
      variant: 'primary',
      onConfirm: () => this.report(this.api.refund(id), t().shop.refunded),
    });
  }

  private report(action: Promise<unknown>, success: string): void {
    this.confirmation.report(action, success, this.shop.reload);
  }
}
