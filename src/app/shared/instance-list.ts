import { computed, inject, Service, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { t } from './i18n/i18n';
import { catchError, EMPTY, from, Subject, switchMap } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { AdminService } from './admin.service';
import { type InstanceAction, type InstanceEvent, InstancesService } from './instances.service';
import { trackLoading } from './loading';
import type { GameStore, Instance, InstanceCreate, InstanceUpdate } from './miner-types';
import { ToastService } from './toast.service';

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
  private readonly busyIds = signal<ReadonlySet<string>>(new Set());
  private readonly userNames = signal<ReadonlyMap<string, string>>(new Map());

  constructor() {
    this.reloads
      .pipe(
        switchMap(() =>
          from(this.instancesService.list()).pipe(
            catchError((error: Error) => {
              this.error.set(error.message);
              this.loading.set(false);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((instances) => {
        this.all.set(instances);
        this.error.set('');
        this.loading.set(false);
      });
    this.instancesService
      .events$()
      .pipe(takeUntilDestroyed())
      .subscribe((event) => this.apply(event));

    this.reloads.next();
    if (this.knowsUsers()) this.loadUsers();
  }

  isBusy(id: string): boolean {
    return this.busyIds().has(id);
  }

  isOwn(instance: Instance): boolean {
    return instance.user_id === this.auth.currentUser()?.id;
  }

  /** The owner's name for admins, who see everyone's instances. */
  ownerName(instance: Instance): string | null {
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

  control(id: string, action: InstanceAction): void {
    this.run(id, () => this.instancesService.control(id, action), this.replaceUnlessChanged(id));
  }

  openLogin(id: string, store: GameStore): void {
    this.run(id, () => this.instancesService.openLogin(id, store), this.replaceUnlessChanged(id));
  }

  startKickLogin(id: string): void {
    this.run(id, () => this.instancesService.startKickLogin(id), this.replaceUnlessChanged(id));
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

  update(id: string, changes: InstanceUpdate, onSuccess: () => void = () => {}): void {
    const replace = this.replaceUnlessChanged(id);
    this.run(
      id,
      () => this.instancesService.update(id, changes),
      (instance) => {
        replace(instance);
        this.toast.show(t().bot.saved, 'success');
        onSuccess();
      },
    );
  }

  delete(id: string): void {
    this.run(
      id,
      () => this.instancesService.delete(id),
      () => {
        this.remove(id);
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

  private apply(event: InstanceEvent): void {
    switch (event.type) {
      case 'connected':
        return this.reloads.next();
      case 'changed':
        // Somebody registered after the names were loaded.
        if (this.knowsUsers() && !this.userNames().has(event.instance.user_id)) this.loadUsers();
        return this.addOrReplace(event.instance);
      case 'deleted':
        return this.remove(event.id);
    }
  }

  private addOrReplace(instance: Instance): void {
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
      this.reloads.next();
    } finally {
      this.busyIds.update((ids) => new Set([...ids].filter((busy) => busy !== id)));
    }
  }
}
