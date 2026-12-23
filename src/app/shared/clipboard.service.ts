import { inject, Service, signal } from '@angular/core';
import { t } from './i18n/i18n';
import { ToastService } from './toast.service';

const COPIED_HINT_MS = 2_000;

@Service()
export class ClipboardService {
  private readonly toast = inject(ToastService);
  /** The text copied a moment ago, to confirm it on its button. */
  readonly copied = signal('');

  async copy(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.copied.set(text);
      this.toast.show(t().common.copied, 'success');
      setTimeout(() => this.copied.set(''), COPIED_HINT_MS);
    } catch {
      this.toast.show(t().errors.copy, 'error');
    }
  }
}
