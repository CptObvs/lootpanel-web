import {
  afterRenderEffect,
  Component,
  type ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AccountRequestsService } from '../../shared/account-requests.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog';
import { ErrorView } from '../../shared/components/error-view';
import { PageHeader } from '../../shared/components/page-header';
import { t } from '../../shared/i18n/i18n';
import { UpdatesService } from '../../shared/updates.service';
import { Confirmation } from './confirmation';
import { BotsSection } from './sections/bots';
import { Overview } from './sections/overview';
import { RulesSection } from './sections/rules';
import { ServerSection } from './sections/server';
import { ShopSection } from './sections/shop';
import { UpdatesSection } from './sections/updates';
import { UsersSection } from './sections/users';
import { ServerChecks } from './server-checks';

@Component({
  selector: 'app-admin',
  imports: [
    BotsSection,
    ConfirmDialog,
    ErrorView,
    Overview,
    PageHeader,
    RouterLink,
    RouterLinkActive,
    RulesSection,
    ServerSection,
    ShopSection,
    UpdatesSection,
    UsersSection,
  ],
  providers: [Confirmation, ServerChecks],
  templateUrl: './admin.component.html',
})
export class AdminComponent {
  protected readonly t = t;
  protected readonly availableUpdates = inject(UpdatesService).available;
  protected readonly openRequests = inject(AccountRequestsService).count;
  protected readonly question = inject(Confirmation).question;
  /** Part of the URL */
  readonly tab = input.required<string>();
  protected readonly tabs = [
    'overview',
    'bots',
    'users',
    'shop',
    'updates',
    'server',
    'rules',
  ] as const;
  private readonly bar = viewChild.required<ElementRef<HTMLElement>>('bar');

  constructor() {
    // On a phone the last ones are out of view, more so once the counts are there.
    afterRenderEffect(() => {
      this.availableUpdates();
      this.openRequests();
      const bar = this.bar().nativeElement;
      const link = bar.children[this.tabs.findIndex((id) => id === this.tab())];
      // scrollIntoView would move the page, too.
      if (link instanceof HTMLElement) {
        bar.scrollLeft =
          link.offsetLeft - bar.offsetLeft - (bar.clientWidth - link.offsetWidth) / 2;
      }
    });
  }
}
