import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../shared/admin.service';
import { formatBytes } from '../../../shared/bytes';
import { Button } from '../../../shared/components/button';
import { ErrorView } from '../../../shared/components/error-view';
import { Icon, type IconName } from '../../../shared/components/icon';
import { LoadingView } from '../../../shared/components/loading-view';
import { Sprite } from '../../../shared/components/sprite';
import { formatDateTime } from '../../../shared/dates';
import { t } from '../../../shared/i18n/i18n';
import { lastingResource } from '../../../shared/lasting-resource';
import { pollWhileVisible } from '../../../shared/polling';
import type { Check } from '../../../shared/server.service';
import { CHECK_LINKS, checkText } from '../check-text';
import { ServerChecks } from '../server-checks';

const REFRESH_MS = 30_000;

interface Fact {
  label: string;
  value: string;
  link: string;
  /** Share in use, from 0 to 1. */
  used?: number;
}

const LEVEL_STYLE: Record<Check['level'], { icon: IconName; color: string }> = {
  error: { icon: 'alert', color: 'text-bad' },
  warning: { icon: 'alert', color: 'text-warn' },
  unknown: { icon: 'alert', color: 'text-muted' },
  ok: { icon: 'check', color: 'text-good' },
};

const FAILED_LEVELS: Check['level'][] = ['error', 'warning', 'unknown'];

/** What the admin has to take care of, then key figures of the server. */
@Component({
  selector: 'app-overview',
  imports: [Button, ErrorView, Icon, LoadingView, RouterLink, Sprite],
  host: { class: 'block space-y-5' },
  templateUrl: './overview.html',
})
export class Overview {
  protected readonly t = t;
  private readonly adminService = inject(AdminService);
  protected readonly checks = inject(ServerChecks);
  protected readonly formatDateTime = formatDateTime;
  protected readonly checkText = checkText;
  protected readonly links = CHECK_LINKS;
  protected readonly styles = LEVEL_STYLE;

  private readonly results = computed(() => this.checks.results.value()?.checks ?? []);
  protected readonly passed = computed(() => this.results().filter(({ level }) => level === 'ok'));
  /** The worst first. */
  protected readonly failed = computed(() =>
    FAILED_LEVELS.flatMap((level) => this.results().filter((check) => check.level === level)),
  );
  /** Only the first problem that can be solved in the panel stands out. */
  protected readonly nextId = computed(() => this.failed().find(({ id }) => CHECK_LINKS[id])?.id);

  protected readonly system = lastingResource({ loader: () => this.adminService.system() });
  protected readonly facts = computed((): Fact[] => {
    const system = this.system.value();
    if (!system) return [];
    const { memory_available_bytes: memoryFree, memory_total_bytes: memoryTotal } = system;
    const texts = t().admin;
    const space = (label: string, free: number, total: number) => ({
      label,
      value: t().checks.free(formatBytes(free)),
      used: 1 - free / total,
      link: '/admin/server',
    });
    return [
      {
        label: texts.bots,
        value: t().bot.summary(system.bots_running, system.bots_total),
        link: '/admin/bots',
      },
      space(texts.disk, system.disk_free_bytes, system.disk_total_bytes),
      ...(memoryFree !== null && memoryTotal !== null
        ? [{ ...space(texts.memory, memoryFree, memoryTotal), link: '/admin/bots' }]
        : []),
      {
        label: texts.lastBackup,
        value: system.last_backup_at ? formatDateTime(system.last_backup_at) : texts.noBackup,
        link: '/admin/server',
      },
    ];
  });

  constructor() {
    pollWhileVisible(this.system, REFRESH_MS);
  }
}
