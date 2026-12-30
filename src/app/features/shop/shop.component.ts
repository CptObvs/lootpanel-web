import { Component, inject, signal } from '@angular/core';
import { Button } from '../../shared/components/button';
import { CommunityTabs } from '../../shared/components/community-tabs';
import { ConfirmDialog } from '../../shared/components/confirm-dialog';
import { CopyableCode } from '../../shared/components/copyable-code';
import { ErrorView } from '../../shared/components/error-view';
import { Icon } from '../../shared/components/icon';
import { LoadingView } from '../../shared/components/loading-view';
import { PageHeader } from '../../shared/components/page-header';
import { Sprite } from '../../shared/components/sprite';
import { formatDateTime } from '../../shared/dates';
import { t } from '../../shared/i18n/i18n';
import { lastingResource } from '../../shared/lasting-resource';
import { trackLoading } from '../../shared/loading';
import { formatNumber } from '../../shared/numbers';
import { type Flair, type Reward, type Shop, ShopService } from '../../shared/shop.service';
import { ToastService } from '../../shared/toast.service';
import { OfferDialog } from './components/offer-dialog';

/** Keys and other rewards for coins. */
@Component({
  selector: 'app-shop',
  imports: [
    Button,
    CommunityTabs,
    ConfirmDialog,
    CopyableCode,
    ErrorView,
    Icon,
    LoadingView,
    OfferDialog,
    PageHeader,
    Sprite,
  ],
  templateUrl: './shop.component.html',
})
export class ShopComponent {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  protected readonly formatDateTime = formatDateTime;
  private readonly api = inject(ShopService);
  private readonly toast = inject(ToastService);
  protected readonly shop = lastingResource({ loader: () => this.api.shop() });
  protected readonly busy = signal(false);
  protected readonly offering = signal(false);
  protected readonly buying = signal<Reward | null>(null);
  protected readonly buyingFlair = signal<Pick<Shop['flairs'][number], 'flair' | 'price'> | null>(
    null,
  );

  protected buy(reward: Reward): void {
    this.run(this.api.buy(reward), t().shop.bought(reward.title));
  }

  protected buyFlair(flair: Flair): void {
    this.run(this.api.buyFlair(flair), t().shop.bought(t().shop.flairNames[flair]));
  }

  protected withdraw(reward: Reward): void {
    this.run(this.api.withdraw(reward.id), t().shop.withdrawn);
  }

  /** Offers it if the user does not have it, and takes it off if they wear it. */
  protected useFlair(
    { flair, owned, price }: Shop['flairs'][number],
    wearing: Shop['wearing'],
  ): void {
    if (!owned) this.buyingFlair.set({ flair, price });
    else this.run(this.api.wear(wearing === flair ? null : flair));
  }

  protected showOffer(): void {
    this.toast.show(t().shop.offered, 'success');
    this.shop.reload();
  }

  protected summary({ note, seller, mine, stock }: Reward): string {
    const parts = [note, seller && !mine ? t().shop.from(seller) : ''];
    if (stock > 1) parts.push(t().shop.left(stock));
    return parts.filter(Boolean).join(', ');
  }

  protected flairState({ flair, owned, price }: Shop['flairs'][number], shop: Shop): string {
    if (!owned) return formatNumber(price);
    return shop.wearing === flair ? t().shop.wearing : t().shop.wear;
  }

  private run(action: Promise<unknown>, success = ''): void {
    trackLoading(this.busy, action)
      .then(() => {
        if (success) this.toast.show(success, 'success');
      }, this.toast.showError)
      .finally(() => this.shop.reload());
  }
}
