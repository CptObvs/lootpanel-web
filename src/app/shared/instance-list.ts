import { computed, inject, Service, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { t } from './i18n/i18n';
import { catchError, EMPTY, from, Subject, switchMap } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { AdminService } from './admin.service';
import {
  type InstanceAction,
  InstancesService,
  type ServerUpdate,
  type SteamAction,
} from './instances.service';
import { trackLoading } from './loading';
import type { GameStore, Instance, InstanceCreate, InstanceUpdate } from './miner-types';
import { ToastService } from './toast.service';

type EntryList = 'streamers' | 'games';

/**
 * All instances the user can see and their actions, kept up to date by the server's events.
 * The layout provides it for the pages and the components for one instance.
 */
@Service({ autoProvided: false })
export class InstanceList {
  private readonly instancesService = inject(InstancesService);
  private readonly adminService = inject(AdminService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);
  private readonly knowsUsers = computed(() => this.auth.can('manage_users'));

  private readonly all = signal<Instance[]>([]);
  readonly instances = this.all.asReadonly();
  /** The user's own. Admins find those of others in the admin area. */
  readonly own = computed(() => this.all().filter((instance) => this.isOwn(instance)));
  readonly loading = signal(true);
  readonly error = signal('');
  readonly creating = signal(false);
  readonly createError = signal('');
  /** Why the user cannot create another bot, otherwise empty. */
  readonly limitReached = computed(() => {
    const limit = this.auth.currentUser()?.max_bots;
    return typeof limit === 'number' && this.own().length >= limit
      ? t().bot.limitReached(limit)
      : '';
  });

  private readonly reloads = new Subject<void>();
  /** Bots that have changed since the list was requested: the answer may be older. */
  private readonly changedIds = new Set<string>();
  private readonly failedChanges = signal(0);
  /** Changes when something was not saved, so that forms show the saved values again. */
  readonly failures = this.failedChanges.asReadonly();
  private readonly busyIds = signal<ReadonlySet<string>>(new Set());
  private readonly userNames = signal<ReadonlyMap<string, string>>(new Map());

  constructor() {
    this.reloads
      .pipe(
        switchMap(() => {
          this.changedIds.clear();
          return from(this.instancesService.list()).pipe(
            catchError((error: Error) => {
              this.error.set(error.message);
              this.loading.set(false);
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((instances) => {
        this.all.update((current) => this.withoutOutdated(instances, current));
        this.error.set('');
        this.loading.set(false);
      });
    this.instancesService.events$
      .pipe(takeUntilDestroyed())
      .subscribe((event) => this.apply(event));

    this.reloads.next();
  }

  isBusy(id: string): boolean {
    return this.busyIds().has(id);
  }

  isOwn(instance: Instance): boolean {
    return instance.user_id === this.auth.currentUser()?.id;
  }

  /** The owner's name for admins, who see everyone's instances. */
  ownerName(instance: Instance): string | null {
    // One's own can change in the settings.
    if (this.isOwn(instance)) return this.auth.currentUser()?.username ?? null;
    return this.userNames().get(instance.user_id) ?? null;
  }

  reload(): void {
    this.loading.set(true);
    this.reloads.next();
  }

  create(body: InstanceCreate, onSuccess: () => void = () => {}): void {
    if (this.creating()) return;
    this.createError.set('');
    trackLoading(this.creating, this.instancesService.create(body)).then(
      (instance) => {
        this.addOrReplace(instance);
        onSuccess();
      },
      (error: Error) => this.createError.set(error.message),
    );
  }

  control(id: string, action: InstanceAction | 'extend'): void {
    this.run(id, () => this.instancesService.control(id, action), this.replaceUnlessChanged(id));
  }

  /** The server releases the one that was pinned before. */
  pin(id: string, pinned: boolean): void {
    this.run(id, () => this.instancesService.pin(id, pinned), this.replaceUnlessChanged(id));
  }

  /** Open the bot's own web interface in a new tab. */
  openWebUi(id: string): void {
    // Pop-up blockers only allow tabs that open directly on a click, i.e. before the request.
    const tab = window.open('', '_blank');
    if (!tab) {
      this.toast.show(t().bot.popupBlocked, 'error');
      return;
    }
    tab.opener = null;
    this.instancesService.webUiUrl(id).then(
      (url) => (tab.location.href = url),
      (error: Error) => {
        tab.close();
        this.toast.showError(error);
      },
    );
  }

  openLogin(id: string, store: GameStore): void {
    this.run(id, () => this.instancesService.openLogin(id, store), this.replaceUnlessChanged(id));
  }

  startKickLogin(id: string): void {
    this.run(id, () => this.instancesService.startKickLogin(id), this.replaceUnlessChanged(id));
  }

  controlSteam(id: string, action: SteamAction): void {
    this.run(
      id,
      () => this.instancesService.controlSteam(id, action),
      this.replaceUnlessChanged(id),
    );
  }

  setKickToken(id: string, token: string): void {
    this.run(
      id,
      () => this.instancesService.setKickToken(id, token),
      this.replaceUnlessChanged(id),
    );
  }

  /** Go on with the next store after a login, and without one with the bot itself. */
  confirmLogin(id: string, next: GameStore | undefined): void {
    this.run(
      id,
      async () => {
        await this.instancesService.confirmLogin(id);
        return next
          ? this.instancesService.openLogin(id, next)
          : this.instancesService.control(id, 'restart');
      },
      this.replaceUnlessChanged(id),
    );
  }

  update(
    id: string,
    changes: InstanceUpdate,
    onSuccess: () => void = () => this.toast.show(t().bot.saved, 'success'),
  ): void {
    const replace = this.replaceUnlessChanged(id);
    this.run(
      id,
      () => this.instancesService.update(id, changes),
      (instance) => {
        replace(instance);
        this.toast.dismissUndo();
        onSuccess();
      },
    );
  }

  /** Take an entry off a list of the bot. The user can undo it. */
  removeEntry({ id, skip_games, ...lists }: Instance, field: EntryList, entry: string): void {
    const rest = lists[field].filter((other) => other !== entry);
    // Without games the choice is hidden, so the next one must not be left out by surprise.
    const resets = field === 'games' && rest.length === 0 && skip_games;
    const place = lists[field].indexOf(entry);
    const undo = () => {
      const now = this.all().find((bot) => bot.id === id)?.[field];
      if (!now || now.includes(entry)) return this.toast.dismissUndo();
      const entries = [...now.slice(0, place), entry, ...now.slice(place)];
      this.update(id, { [field]: entries, ...(resets && { skip_games }) });
    };
    this.update(id, { [field]: rest, ...(resets && { skip_games: false }) }, () =>
      this.toast.show(t().bot.removedEntry(entry), 'success', undo),
    );
  }

  delete(id: string): void {
    this.run(
      id,
      () => this.instancesService.delete(id),
      () => {
        this.remove(id);
        this.toast.dismissUndo();
        this.toast.show(t().bot.deleted, 'success');
      },
    );
  }

  private loadUsers(): void {
    this.adminService
      .listUsers()
      .then(
        (users) => this.userNames.set(new Map(users.map((user) => [user.id, user.username]))),
        this.toast.showError,
      );
  }

  private apply(event: ServerUpdate): void {
    switch (event.type) {
      case 'connected':
        if (this.knowsUsers()) this.loadUsers();
        return this.reloads.next();
      case 'changed':
        // Somebody registered after the names were loaded.
        if (this.knowsUsers() && !this.userNames().has(event.instance.user_id)) this.loadUsers();
        return this.addOrReplace(event.instance);
      case 'deleted':
        return this.remove(event.id);
    }
  }

  /** The bots of the server's answer, but as events have changed or deleted them meanwhile. */
  private withoutOutdated(answer: Instance[], current: Instance[]): Instance[] {
    const newer = new Map(
      current
        .filter(({ id }) => this.changedIds.has(id))
        .map((instance) => [instance.id, instance]),
    );
    const known = new Set(answer.map(({ id }) => id));
    return [
      ...answer.flatMap((instance) =>
        this.changedIds.has(instance.id) ? (newer.get(instance.id) ?? []) : instance,
      ),
      ...[...newer.values()].filter(({ id }) => !known.has(id)),
    ];
  }

  private addOrReplace(instance: Instance): void {
    this.changedIds.add(instance.id);
    this.all.update((list) =>
      list.some(({ id }) => id === instance.id)
        ? list.map((item) => (item.id === instance.id ? instance : item))
        : [...list, instance],
    );
  }

  /** The event with the outcome of an action can overtake its response and must not be undone. */
  private replaceUnlessChanged(id: string): (instance: Instance) => void {
    const before = this.all().find((item) => item.id === id);
    return (instance) =>
      this.all.update((list) => list.map((item) => (item === before ? instance : item)));
  }

  private remove(id: string): void {
    this.changedIds.add(id);
    this.all.update((list) => list.filter((item) => item.id !== id));
  }

  /** Run an action that blocks the instance's buttons until it is done. */
  private async run<T>(
    id: string,
    action: () => Promise<T>,
    onSuccess: (result: T) => void,
  ): Promise<void> {
    if (this.isBusy(id)) return;
    this.busyIds.update((ids) => new Set([...ids, id]));
    try {
      onSuccess(await action());
    } catch (error) {
      this.toast.showError(error as Error);
      this.failedChanges.update((count) => count + 1);
      this.reloads.next();
    } finally {
      this.busyIds.update((ids) => new Set([...ids].filter((busy) => busy !== id)));
    }
  }
}
