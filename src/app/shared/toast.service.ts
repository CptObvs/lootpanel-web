import { Service, signal } from '@angular/core';

export type ToastVariant = 'success' | 'error';

export interface ToastMessage {
  id: number;
  message: string;
  variant: ToastVariant;
}

/** Errors stay longer, because there is more to read. */
const DURATION_MS: Record<ToastVariant, number> = { success: 2_500, error: 8_000 };

@Service()
export class ToastService {
  readonly toasts = signal<ToastMessage[]>([]);
  private nextId = 0;

  show(message: string, variant: ToastVariant) {
    const id = this.nextId++;
    this.toasts.update((list) => [...list, { id, message, variant }]);
    setTimeout(() => this.dismiss(id), DURATION_MS[variant]);
  }

  readonly showError = (error: Error) => this.show(error.message, 'error');

  dismiss(id: number) {
    this.toasts.update((list) => list.filter((toast) => toast.id !== id));
  }
}
