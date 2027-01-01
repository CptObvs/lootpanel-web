import { Service, signal } from '@angular/core';
import type { Reaction } from './casino.service';

export type ToastVariant = 'success' | 'error';

export interface ToastMessage {
  id: number;
  message: string;
  variant: ToastVariant;
  /** Takes back what the message is about. */
  undo?: () => void;
  /** What another user shows instead of the usual icon. */
  reaction?: Reaction;
}

/** Errors stay longer, because there is more to read. */
const DURATION_MS: Record<ToastVariant, number> = { success: 2_500, error: 8_000 };
const UNDO_MS = 20_000;
const CHEER_MS = 5_000;

@Service()
export class ToastService {
  readonly toasts = signal<ToastMessage[]>([]);
  private nextId = 0;

  show(message: string, variant: ToastVariant, undo?: () => void) {
    this.add({ message, variant, undo }, undo ? UNDO_MS : DURATION_MS[variant]);
  }

  /** A greeting of another user. */
  cheer(message: string, reaction: Reaction) {
    this.add({ message, variant: 'success', reaction }, CHEER_MS);
  }

  private add(toast: Omit<ToastMessage, 'id'>, duration: number) {
    const id = this.nextId++;
    this.toasts.update((list) => [...list, { id, ...toast }]);
    setTimeout(() => this.dismiss(id), duration);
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
