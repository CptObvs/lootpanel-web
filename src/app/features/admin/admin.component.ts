import { Component, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Button } from '../../shared/components/button';
import { ConfirmDialog } from '../../shared/components/confirm-dialog';
import { ErrorView } from '../../shared/components/error-view';
import { PageHeader } from '../../shared/components/page-header';
import { formatDateTime } from '../../shared/dates';
import { t } from '../../shared/i18n/i18n';
import { UpdatesService } from '../../shared/updates.service';
import { Confirmation } from './confirmation';
import { BotsSection } from './sections/bots';
import { Overview } from './sections/overview';
import { RulesSection } from './sections/rules';
import { ServerSection } from './sections/server';
import { UpdatesSection } from './sections/updates';
import { UsersSection } from './sections/users';
import { ServerChecks } from './server-checks';

@Component({
  selector: 'app-admin',
  imports: [
    BotsSection,
    Button,
    ConfirmDialog,
    ErrorView,
    Overview,
    PageHeader,
    RouterLink,
    RouterLinkActive,
    RulesSection,
    ServerSection,
    UpdatesSection,
    UsersSection,
  ],
  providers: [Confirmation, ServerChecks],
  templateUrl: './admin.component.html',
})
export class AdminComponent {
  protected readonly t = t;
  protected readonly formatDateTime = formatDateTime;
  protected readonly checks = inject(ServerChecks);
  protected readonly availableUpdates = inject(UpdatesService).available;
  protected readonly question = inject(Confirmation).question;
  /** Part of the URL */
  readonly tab = input.required<string>();
  protected readonly tabs = ['overview', 'bots', 'users', 'updates', 'server', 'rules'] as const;
}
