import { Component, input } from '@angular/core';
import { type FieldTree, maxLength, pattern, required, schema } from '@angular/forms/signals';
import { APP_NAME } from '../../shared/app-name';
import { ErrorView } from '../../shared/components/error-view';
import { Preferences } from '../../shared/components/preferences';
import { Sprite } from '../../shared/components/sprite';
import { t } from '../../shared/i18n/i18n';

/** Same as in the backend. */
const MAX_NOTE_LENGTH = 300;

/** What a guest writes to the admins. */
export const noteSchema = schema<string>((path) => {
  required(path);
  pattern(path, /\S/);
  maxLength(path, MAX_NOTE_LENGTH);
});

export const isWrong = (field: FieldTree<string>): boolean =>
  field().touched() && field().invalid();

/** Frame of the pages for guests: the loot rains into the chest next to the form. */
@Component({
  selector: 'app-auth-page',
  imports: [ErrorView, Preferences, Sprite],
  host: {
    class: 'grid min-h-dvh max-md:grid-rows-[13rem_1fr] md:grid-cols-[minmax(20rem,2fr)_3fr]',
  },
  template: `
    <div class="loot-rain" aria-hidden="true">
      @for (item of loot; track item) {
        <app-sprite [class]="'loot loot-' + $index" [name]="item" />
      }
      <app-sprite class="loot-chest" name="chest" />
    </div>
    <main class="flex flex-col justify-between gap-6 bg-surface px-4 py-6 md:px-10">
      <app-preferences class="justify-end" />
      <div class="mx-auto w-full max-w-sm">
        <h1 class="font-pixel text-4xl font-semibold">{{ appName }}</h1>
        <p class="mt-1 mb-8 text-muted">{{ t().tagline }}</p>
        <div class="space-y-4">
          @if (error()) {
            <app-error-view [message]="error()" />
          }
          <ng-content />
        </div>
      </div>
      <p class="text-xs text-muted">by NGC</p>
    </main>
  `,
})
export class AuthPage {
  readonly error = input.required<string>();
  protected readonly t = t;
  protected readonly appName = APP_NAME;
  protected readonly loot = ['points', 'handheld', 'parachute', 'ticket'] as const;
}
