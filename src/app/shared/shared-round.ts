import { computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { InstancesService, type ServerUpdate } from './instances.service';

/** A table of the casino that all users share. It stays up to date by itself. */
export abstract class SharedRound<Table extends { version: number }> {
  private readonly latest = signal<{ table: Table; closesAt: number | null } | null>(null);
  readonly table = computed(() => this.latest()?.table ?? null);
  /** When the round goes on by itself, null while it does not. */
  readonly closesAt = computed(() => this.latest()?.closesAt ?? null);
  /** Why the table could not be loaded, otherwise empty. */
  readonly error = signal('');

  constructor(
    private readonly find: () => Promise<Table>,
    private readonly closesInMs: (table: Table) => number | null,
    tableOf: (event: ServerUpdate) => Table | null,
  ) {
    inject(InstancesService)
      .events$.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event.type === 'connected') this.load();
        const table = tableOf(event);
        if (table) this.update(table);
      });
    this.load();
  }

  /** Answers and events can overtake each other, so only newer ones count. */
  update(table: Table): void {
    this.error.set('');
    const known = this.table();
    if (known && table.version <= known.version) return;
    const closesIn = this.closesInMs(table);
    this.latest.set({ table, closesAt: closesIn === null ? null : Date.now() + closesIn });
  }

  load(): void {
    this.find().then(
      (table) => this.update(table),
      (error: Error) => this.error.set(error.message),
    );
  }
}
