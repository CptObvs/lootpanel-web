import { Service, signal } from '@angular/core';

export type ToastVariant = 'success' | 'error';

export interface ToastMessage {
  id: number;
  message: string;
  variant: ToastVariant;
  /** Takes back what the message is about. */
  undo?: () => void;
}

/** Errors stay longer, because there is more to read. */
const DURATION_MS: Record<ToastVariant, number> = { success: 2_500, error: 8_000 };
const UNDO_MS = 20_000;

@Service()
export class ToastService {
  readonly toasts = signal<ToastMessage[]>([]);
  private nextId = 0;

  show(message: string, variant: ToastVariant, undo?: () => void) {
    const id = this.nextId++;
    this.toasts.update((list) => [...list, { id, message, variant, undo }]);
    setTimeout(() => this.dismiss(id), undo ? UNDO_MS : DURATION_MS[variant]);
  }

  readonly showError = (error: Error) => this.show(error.message, 'error');

  /** What came before the latest change cannot be brought back without losing that change. */
  dismissUndo() {
    this.toasts.update((list) => list.filter(({ undo }) => !undo));
  }

  dismiss(id: number) {
    this.toasts.update((list) => list.filter((toast) => toast.id !== id));
  }
}
