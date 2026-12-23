import { inject, Service, signal } from '@angular/core';
import { ToastService } from '../../shared/toast.service';

interface Question {
  title: string;
  message: string;
  action: string;
  variant?: 'primary';
  onConfirm: () => void;
}

/** Questions and results of the actions in the admin area, which shows them for all its sections. */
@Service({ autoProvided: false })
export class Confirmation {
  private readonly toast = inject(ToastService);
  readonly question = signal<Question | null>(null);

  ask(question: Question): void {
    this.question.set(question);
  }

  /** Tells how the action ended. */
  report(action: Promise<unknown>, success: string, onSuccess?: () => void): void {
    action.then(() => {
      this.toast.show(success, 'success');
      onSuccess?.();
    }, this.toast.showError);
  }
}
