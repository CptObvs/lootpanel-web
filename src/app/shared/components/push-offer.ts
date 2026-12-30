import { Component, computed, inject, signal } from '@angular/core';
import { PushService } from '../../core/push.service';
import { t } from '../i18n/i18n';
import { trackLoading } from '../loading';
import { storedChoice } from '../stored-choice';
import { ToastService } from '../toast.service';
import { Button } from './button';
import { Icon } from './icon';

const { value: answer, set: setAnswer } = storedChoice('push-offer', ['open', 'closed'], 'open');

/** Offers notifications until the user turns them on or closes it, once per browser. */
@Component({
  selector: 'app-push-offer',
  imports: [Button, Icon],
  host: { class: 'block empty:hidden' },
  template: `
    @if (isShown()) {
      <div class="panel flex items-center gap-3 py-2 pr-2 pl-4 text-sm">
        <app-icon name="bell" class="size-5 shrink-0 text-brand" />
        <p class="min-w-0 flex-1">{{ t().push.offer }}</p>
        <app-button variant="secondary" [loading]="busy()" (click)="turnOn()">{{
          t().push.turnOn
        }}</app-button>
        <app-button variant="ghost" [label]="t().push.notNow" (click)="setAnswer('closed')"
          ><app-icon name="close"
        /></app-button>
      </div>
    }
  `,
})
export class PushOffer {
  protected readonly t = t;
  protected readonly setAnswer = setAnswer;
  private readonly push = inject(PushService);
  private readonly toast = inject(ToastService);
  protected readonly busy = signal(false);
  protected readonly isShown = computed(() => this.push.state() === 'off' && answer() === 'open');

  protected turnOn(): void {
    trackLoading(this.busy, this.push.turnOn()).then(
      () => this.toast.show(t().push.isOn, 'success'),
      this.toast.showError,
    );
  }
}
