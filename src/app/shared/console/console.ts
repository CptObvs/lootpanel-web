import {
  afterRenderEffect,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { bufferTime, defer, filter, type Observable, repeat, tap } from 'rxjs';
import { retryWithBackoff } from '../../api/event-stream';
import { Button } from '../components/button';
import { Icon } from '../components/icon';
import { t } from '../i18n/i18n';
import { STATUS_STYLE, type InstanceStatus } from '../instance-status';
import { InstancesService } from '../instances.service';
import { saveFile } from '../save-file';
import { ToastService } from '../toast.service';
import { parseAnsi, type Segment } from './ansi';
import { type ConsoleFilter, CONSOLE_FILTERS, lineClass, matchesFilter } from './console-filter';
import { consoleStream$ } from './console-stream';

const MAX_LINES = 2_000;
const DEFAULT_TAIL = 500;
const RESTART_DELAY_MS = 3_000;
/** Collect output for one rendering */
const RENDER_INTERVAL_MS = 50;
/** Distance to the end in pixels at which the console still follows new output */
const FOLLOW_THRESHOLD = 32;

interface Line {
  id: number;
  text: string;
  segments: Segment[];
  cssClass: string;
}

/** Live console of an instance. Shows the last output of stopped instances, too. */
@Component({
  selector: 'app-console',
  imports: [Button, FormField, Icon],
  templateUrl: './console.html',
  host: { class: 'block' },
})
export class Console {
  private readonly instancesService = inject(InstancesService);
  private readonly toast = inject(ToastService);
  protected readonly t = t;

  readonly instanceId = input.required<string>();
  readonly status = input.required<InstanceStatus>();
  readonly tail = input(DEFAULT_TAIL);

  protected readonly filterOptions = CONSOLE_FILTERS;
  protected readonly lines = signal<Line[]>([]);
  protected readonly running = computed(() => this.status() === 'running');
  protected readonly connected = signal(false);
  protected readonly retrying = signal(false);
  protected readonly filter = form(
    signal<{ kind: ConsoleFilter; search: string }>({ kind: 'all', search: '' }),
  );
  protected readonly wrap = signal(true);
  protected readonly following = signal(true);

  protected readonly state = computed(() => {
    if (this.retrying()) return { label: t().console.reconnecting, dot: 'bg-warn animate-pulse' };
    if (!this.running()) {
      return { label: t().status[this.status()], dot: STATUS_STYLE[this.status()].dot };
    }
    if (this.connected()) return { label: t().console.live, dot: 'bg-good' };
    return { label: t().console.connecting, dot: 'bg-muted animate-pulse' };
  });

  protected readonly visibleLines = computed(() => {
    const { kind, search } = this.filter().value();
    const query = search.toLowerCase();
    if (kind === 'all' && !query) return this.lines();
    return this.lines().filter(
      ({ text }) => matchesFilter(text, kind) && text.toLowerCase().includes(query),
    );
  });

  private readonly frame = viewChild.required<ElementRef<HTMLElement>>('frame');
  private readonly output = viewChild.required<ElementRef<HTMLElement>>('output');
  private nextLineId = 0;

  constructor() {
    // A start or stop replaces or ends the container, so the console is loaded again.
    effect((onCleanup) => {
      const running = this.running();
      const subscription = this.stream$(this.instanceId(), this.tail(), running).subscribe();
      onCleanup(() => subscription.unsubscribe());
    });

    afterRenderEffect(() => {
      this.visibleLines();
      this.wrap();
      if (this.following()) this.scrollToEnd();
    });
  }

  protected onScroll(): void {
    const element = this.output().nativeElement;
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight;
    this.following.set(distance < FOLLOW_THRESHOLD);
  }

  protected follow(): void {
    this.following.set(true);
    this.scrollToEnd();
  }

  protected clear(): void {
    this.lines.set([]);
    this.following.set(true);
  }

  protected toggleFullscreen(): void {
    if (document.fullscreenElement) document.exitFullscreen();
    else this.frame().nativeElement.requestFullscreen();
  }

  protected download(): void {
    this.instancesService.downloadLog(this.instanceId()).then((blob) => {
      saveFile(blob, `${this.instanceId()}.log`);
    }, this.toast.showError);
  }

  private stream$(instanceId: string, tail: number, running: boolean): Observable<unknown> {
    const connection$ = defer(() => {
      let connected = false;
      return consoleStream$(instanceId, tail).pipe(
        tap({
          next: () => {
            if (connected) return;
            // Every connection starts with the recent lines, so it replaces the old content.
            connected = true;
            this.lines.set([]);
            this.connected.set(true);
            this.retrying.set(false);
          },
          complete: () => this.connected.set(false),
          error: () => {
            this.connected.set(false);
            this.retrying.set(true);
          },
          unsubscribe: () => {
            this.connected.set(false);
            this.retrying.set(false);
          },
        }),
      );
    }).pipe(retryWithBackoff());

    // While the instance runs, also reconnect after a regular end: Docker may restart the
    // miner after a crash, and right after a start this can still be the previous container.
    return (running ? connection$.pipe(repeat({ delay: RESTART_DELAY_MS })) : connection$).pipe(
      bufferTime(RENDER_INTERVAL_MS),
      filter((batches) => batches.some((lines) => lines.length > 0)),
      tap((batches) => this.append(batches.flat())),
    );
  }

  private append(texts: string[]): void {
    const added = texts.slice(-MAX_LINES).map((raw): Line => {
      const segments = parseAnsi(raw);
      const text = segments.map((segment) => segment.text).join('');
      return { id: this.nextLineId++, text, segments, cssClass: lineClass(text) };
    });
    this.lines.update((lines) => [...lines, ...added].slice(-MAX_LINES));
  }

  private scrollToEnd(): void {
    const element = this.output().nativeElement;
    element.scrollTop = element.scrollHeight;
  }
}
