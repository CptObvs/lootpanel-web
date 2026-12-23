import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Sprite } from '../../shared/components/sprite';
import { t } from '../../shared/i18n/i18n';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, Sprite],
  host: { class: 'flex flex-col items-center gap-4 py-12 text-center' },
  template: `
    <app-sprite name="ghost" class="size-32 animate-bob" />
    <div>
      <h1 class="font-pixel text-3xl font-semibold">{{ t().notFound.title }}</h1>
      <p class="text-muted">{{ t().notFound.text }}</p>
    </div>
    <a routerLink="/" class="button button-primary">{{ t().notFound.back }}</a>
  `,
})
export class NotFoundComponent {
  protected readonly t = t;
}
