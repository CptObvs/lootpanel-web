import { Component, inject, signal } from '@angular/core';
import { PushService } from '../../../core/push.service';
import { Button } from '../../../shared/components/button';
import { t } from '../../../shared/i18n/i18n';
import { trackLoading } from '../../../shared/loading';
import { ToastService } from '../../../shared/toast.service';

/** Turns the notifications of this browser on and off. */
@Component({
  selector: 'app-push-settings',
  imports: [Button],
  template: `
    <div class="flex items-center justify-between gap-3">
      <div>
        <h2 id="push-title" class="panel-title">{{ t().push.title }}</h2>
        <p class="text-sm text-muted">{{ t().push.text }}</p>
      </div>
      @if (push.state() === 'on' || push.state() === 'off') {
        <input
          type="checkbox"
          role="switch"
          class="switch"
          aria-labelledby="push-title"
          [checked]="push.state() === 'on'"
          [disabled]="busy()"
          (click)="$event.preventDefault(); toggle()"
        />
      }
    </div>
    @if (push.state() === 'on') {
      <app-button class="mt-3" variant="secondary" [disabled]="busy()" (click)="sendTest()">{{
        t().settings.test
      }}</app-button>
    } @else if (push.state() === 'blocked') {
      <p class="mt-2 text-sm text-warn">{{ t().push.blocked }}</p>
    } @else if (push.state() === 'unsupported') {
      <p class="mt-2 text-sm">{{ t().push.unsupported }}</p>
    }
  `,
})
export class PushSettings {
  protected readonly t = t;
  protected readonly push = inject(PushService);
  private readonly toast = inject(ToastService);
  protected readonly busy = signal(false);

  constructor() {
    this.push.refresh();
  }

  /** The switch only moves once the browser and the server have agreed. */
  protected toggle(): void {
    this.run(this.push.state() === 'on' ? this.push.turnOff() : this.push.turnOn());
  }

  protected sendTest(): void {
    this.run(this.push.sendTest(), t().settings.testSent);
  }

  private run(action: Promise<unknown>, success?: string): void {
    trackLoading(this.busy, action).then(
      () => success && this.toast.show(success, 'success'),
      this.toast.showError,
    );
  }
}
