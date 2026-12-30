import { computed, inject, Service, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CasinoService, type RouletteTable } from './casino.service';
import { InstancesService } from './instances.service';

/** The round of roulette that all users share. The layout provides it, so that the tabs can tell about players. */
@Service({ autoProvided: false })
export class RouletteRound {
  private readonly api = inject(CasinoService);
  private readonly latest = signal<{ table: RouletteTable; closesAt: number | null } | null>(null);
  readonly table = computed(() => this.latest()?.table ?? null);
  /** When the wheel turns by itself, null while nobody has bet. */
  readonly closesAt = computed(() => this.latest()?.closesAt ?? null);
  /** Why the table could not be loaded, otherwise empty. */
  readonly error = signal('');

  constructor() {
    inject(InstancesService)
      .events$.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event.type === 'connected') this.load();
        if (event.type === 'roulette') this.update(event.table);
      });
    this.load();
  }

  /** Answers and events can overtake each other, so only newer ones count. */
  update(table: RouletteTable): void {
    this.error.set('');
    const known = this.table();
    if (known && table.version <= known.version) return;
    const closesAt = table.closes_in_ms === null ? null : Date.now() + table.closes_in_ms;
    this.latest.set({ table, closesAt });
  }

  load(): void {
    this.api.table().then(
      (table) => this.update(table),
      (error: Error) => this.error.set(error.message),
    );
  }
}
