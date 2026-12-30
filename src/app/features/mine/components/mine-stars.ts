import { Component, inject, input, signal } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { ConfirmDialog } from '../../../shared/components/confirm-dialog';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';
import type { Mine, MinePerk } from '../../../shared/mine.service';
import { ToastService } from '../../../shared/toast.service';
import { MineGame } from '../mine-game';
import { PERK_SPRITES } from '../mine-look';

const LEVELS = [1, 2, 3, 4, 5];

/** Moving on to a new mine brings stars, which buy what stays. */
@Component({
  selector: 'app-mine-stars',
  imports: [Button, ConfirmDialog, Sprite],
  host: { class: 'panel block' },
  template: `
    <div class="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
      <app-sprite class="size-10 shrink-0" name="star" />
      <div class="min-w-48 flex-1">
        <h2 class="panel-title">{{ t().mine.newMine }}</h2>
        @if (mine().stars_now > 0) {
          <p class="text-xs text-muted">{{ t().mine.moveOnHint(mine().stars_now) }}</p>
        } @else {
          <p class="text-xs text-muted">{{ t().mine.tooEarly(mine().exit_depth) }}</p>
          <div class="progress mt-2" aria-hidden="true">
            <div [style.width.%]="(mine().depth / mine().exit_depth) * 100"></div>
          </div>
        }
      </div>
      @if (mine().stars_now > 0) {
        <app-button variant="secondary" [disabled]="game.isBusy()" (click)="isAsking.set(true)">{{
          t().mine.moveOn
        }}</app-button>
      }
    </div>
    @if (mine().stars_earned > 0) {
      <div class="border-t border-line p-4">
        <p class="text-sm font-semibold" role="status">{{ t().mine.stars(mine().stars) }}</p>
        <p class="text-xs text-muted">{{ t().mine.starBonus(mine().stars_earned) }}</p>
        <ul class="mt-3 grid gap-3 sm:grid-cols-2">
          @for (item of mine().perks; track item.perk) {
            <li class="flex items-center gap-3">
              <app-sprite class="size-8 shrink-0" [name]="sprites[item.perk]" />
              <div class="min-w-0 flex-1">
                <p class="text-sm font-medium">{{ t().mine.perks[item.perk].name }}</p>
                <p class="text-xs text-muted">{{ t().mine.perks[item.perk].text }}</p>
                <span class="mt-1 flex gap-1">
                  @for (level of levels; track level) {
                    <i class="h-1.5 w-5" [class]="level <= item.level ? 'bg-brand' : 'bg-line'"></i>
                  }
                  <span class="sr-only">{{ t().mine.level(item.level, levels.length) }}</span>
                </span>
              </div>
              @if (item.price !== null) {
                <app-button
                  variant="secondary"
                  [disabled]="item.price > mine().stars || game.isBusy()"
                  (click)="buy(item)"
                >
                  <span class="sr-only">{{ t().mine.buy(t().mine.perks[item.perk].name) }}</span>
                  <app-sprite class="size-4" name="star" />{{ item.price }}
                </app-button>
              }
            </li>
          }
        </ul>
      </div>
    }
    @if (isAsking()) {
      <app-confirm-dialog
        [title]="t().mine.moveOnTitle"
        [message]="t().mine.moveOnText(mine().stars_now)"
        [action]="t().mine.moveOn"
        variant="primary"
        (confirmed)="moveOn()"
        (close)="isAsking.set(false)"
      />
    }
  `,
})
export class MineStars {
  protected readonly t = t;
  protected readonly levels = LEVELS;
  protected readonly sprites = PERK_SPRITES;
  protected readonly game = inject(MineGame);
  private readonly toast = inject(ToastService);
  readonly mine = input.required<Mine>();
  protected readonly isAsking = signal(false);

  protected buy({ perk }: MinePerk): void {
    this.game.act((api) => api.buyPerk(perk)).catch(this.toast.showError);
  }

  protected moveOn(): void {
    this.game.act((api) => api.moveOn()).catch(this.toast.showError);
  }
}
