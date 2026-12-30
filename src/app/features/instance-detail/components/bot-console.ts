import {
  afterRenderEffect,
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { isBroken } from '../../../shared/attention';
import { ClipboardService } from '../../../shared/clipboard.service';
import { Button } from '../../../shared/components/button';
import { Icon } from '../../../shared/components/icon';
import { InstanceUsage } from '../../../shared/components/instance-usage';
import { Console } from '../../../shared/console/console';
import { formatDateTime } from '../../../shared/dates';
import { t } from '../../../shared/i18n/i18n';
import { botTypeInfo, type Instance } from '../../../shared/miner-types';

const CONSOLE_TAIL = 2_000;

/** What a bot writes and facts about it, folded. A link with #console opens it. */
@Component({
  selector: 'app-bot-console',
  imports: [Button, Console, Icon, InstanceUsage],
  host: { class: 'mt-5 block' },
  template: `
    <details
      #consoleBox
      class="group panel px-4 py-2 sm:px-5"
      [open]="showsConsole()"
      (toggle)="showsConsole.set(consoleBox.open)"
    >
      <summary
        class="flex min-h-9 w-fit list-none items-center gap-2 hover:text-brand pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden"
      >
        <app-icon name="chevron-right" class="text-muted group-open:rotate-90" />
        <h2 class="panel-title">{{ t().console.title }}</h2>
      </summary>
      <!-- Its output is only loaded while it is open. -->
      @if (showsConsole()) {
        <div class="my-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs tabular-nums">
          <dl class="flex flex-wrap items-center gap-x-6 gap-y-2">
            @for (fact of facts(); track fact.label) {
              <div class="flex gap-1.5">
                <dt class="text-muted">{{ fact.label }}</dt>
                <dd>{{ fact.value }}</dd>
              </div>
            }
            @if (seesAllBots()) {
              <!-- Name of the bot's folder and container on the server -->
              <div class="flex items-center gap-1.5">
                <dt class="text-muted">ID</dt>
                <dd class="-my-2.5 flex items-center gap-1">
                  <span class="font-mono" [title]="instance().id">{{
                    instance().id.slice(0, 8)
                  }}</span>
                  <app-button
                    variant="ghost"
                    [label]="
                      clipboard.copied() === instance().id ? t().common.copied : t().common.copy
                    "
                    (click)="clipboard.copy(instance().id)"
                    ><app-icon [name]="clipboard.copied() === instance().id ? 'check' : 'copy'"
                  /></app-button>
                </dd>
              </div>
            }
          </dl>
          @if (isRunning()) {
            <app-instance-usage class="sm:ml-auto" [instanceId]="instance().id" />
          }
          @if (info().homepage; as homepage) {
            <a
              [href]="homepage"
              target="_blank"
              rel="noopener"
              class="inline-flex min-w-0 items-center gap-1 text-xs text-muted underline-offset-2 hover:text-ink hover:underline pointer-coarse:min-h-9"
              [title]="t().bot.project"
            >
              <span class="truncate">{{ projectName(homepage) }}</span>
              <app-icon name="external" class="size-3 shrink-0" />
            </a>
          }
        </div>
        <app-console
          class="mb-2"
          [class]="instance().last_started_at ? 'h-[min(24rem,45dvh)]' : 'h-48'"
          [instanceId]="instance().id"
          [status]="instance().status"
          [tail]="consoleTail"
        />
      }
    </details>
  `,
})
export class BotConsole {
  protected readonly t = t;
  protected readonly consoleTail = CONSOLE_TAIL;
  protected readonly clipboard = inject(ClipboardService);
  private readonly auth = inject(AuthService);
  readonly instance = input.required<Instance>();

  protected readonly seesAllBots = computed(() => this.auth.can('access_all_bots'));
  protected readonly info = computed(() => botTypeInfo(this.instance().miner_type));
  protected readonly isRunning = computed(() => this.instance().status === 'running');
  /** For example "JustArchiNET/ArchiSteamFarm". */
  protected readonly projectName = (homepage: string) => new URL(homepage).pathname.slice(1);
  protected readonly facts = computed(() => {
    const { created_at, last_started_at, last_stopped_at } = this.instance();
    return [
      { label: t().bot.created, time: created_at },
      { label: t().bot.lastStarted, time: last_started_at },
      { label: t().bot.lastStopped, time: last_stopped_at },
    ].flatMap(({ label, time }) => (time ? { label, value: formatDateTime(time) } : []));
  });

  private readonly route = inject(ActivatedRoute);
  private readonly fragment = toSignal(this.route.fragment);
  /** A games claimer mostly finds nothing new, so only its output shows that it works. */
  private readonly opensConsole = computed(
    () => isBroken(this.instance()) || (!!this.info().hasStoreLogins && this.isRunning()),
  );
  /** Opens when there is a reason, but only the user closes it. */
  protected readonly showsConsole = linkedSignal<boolean, boolean>({
    source: this.opensConsole,
    computation: (opens, previous) => opens || (previous?.value ?? false),
  });
  private readonly consoleBox = viewChild<ElementRef<HTMLElement>>('consoleBox');

  constructor() {
    const router = inject(Router);
    // Also when the user has closed it before.
    effect(() => {
      if (this.fragment() === 'console') this.showsConsole.set(true);
    });
    afterRenderEffect(() => {
      const box = this.consoleBox()?.nativeElement;
      if (this.fragment() !== 'console' || !box) return;
      box.scrollIntoView();
      // So that the same link works again.
      router.navigate([], { relativeTo: this.route, replaceUrl: true });
    });
  }
}
