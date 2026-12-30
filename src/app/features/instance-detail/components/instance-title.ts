import {
  afterRenderEffect,
  Component,
  computed,
  type ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { t } from '../../../shared/i18n/i18n';
import { Button } from '../../../shared/components/button';
import { Icon } from '../../../shared/components/icon';
import { InstanceList } from '../../../shared/instance-list';
import { type Instance, instanceName, MAX_NAME_LENGTH } from '../../../shared/miner-types';

/** The instance's name as page title, with a form to change it. */
@Component({
  selector: 'app-instance-title',
  imports: [Button, Icon],
  template: `
    @if (editing()) {
      <form
        class="flex flex-wrap items-center gap-2"
        (submit)="$event.preventDefault(); save(nameInput.value)"
        (keydown.escape)="editing.set(false)"
      >
        <input
          #nameInput
          type="text"
          [attr.aria-label]="t().bot.name"
          [value]="instance().name ?? ''"
          [placeholder]="fallbackName()"
          [maxLength]="maxLength"
          class="field min-w-0 flex-1"
        />
        <app-button type="submit" [loading]="saving()">{{ t().common.save }}</app-button>
        <app-button variant="secondary" (click)="editing.set(false)">{{
          t().common.cancel
        }}</app-button>
      </form>
    } @else {
      <div class="flex items-center gap-1.5">
        <h1 class="min-w-0 text-2xl font-bold tracking-tight break-words">{{ name() }}</h1>
        <app-button variant="ghost" [label]="t().bot.rename" (click)="editing.set(true)"
          ><app-icon name="pencil"
        /></app-button>
      </div>
    }
  `,
})
export class InstanceTitle {
  private readonly list = inject(InstanceList);
  protected readonly t = t;

  readonly instance = input.required<Instance>();

  protected readonly editing = signal(false);
  protected readonly saving = computed(() => this.list.isBusy(this.instance().id));
  protected readonly name = computed(() => instanceName(this.instance()));
  /** Shown when the name is removed */
  protected readonly fallbackName = computed(() =>
    instanceName({ ...this.instance(), name: null }),
  );
  protected readonly maxLength = MAX_NAME_LENGTH;

  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  constructor() {
    afterRenderEffect(() => this.nameInput()?.nativeElement.focus());
  }

  protected save(name: string): void {
    this.list.update(this.instance().id, { name: name.trim() }, () => this.editing.set(false));
  }
}
