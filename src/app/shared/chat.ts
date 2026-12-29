import { computed, inject, Service, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../core/auth/auth.service';
import { type ChatMessage, InstancesService } from './instances.service';

/** The conversation of all users. The layout provides it, so that the navigation can tell about new messages. */
@Service({ autoProvided: false })
export class Chat {
  private readonly api = inject(InstancesService);
  private readonly currentUser = inject(AuthService).currentUser;
  private readonly all = signal<ChatMessage[]>([]);
  /** The oldest first. */
  readonly messages = this.all.asReadonly();
  /** Why the messages could not be loaded, otherwise empty. */
  readonly error = signal('');

  /** Answers may still contain them. */
  private readonly deletedIds = new Set<string>();
  private loads = 0;

  private readonly storageKey = `chat-read-${this.currentUser()?.id}`;
  private readonly readUntil = signal(Number(localStorage.getItem(this.storageKey)));
  /** Messages of others since the user has last seen the chat. */
  readonly unread = computed(
    () =>
      this.all().filter(
        ({ user_id, sent_at }) =>
          user_id !== this.currentUser()?.id && Date.parse(sent_at) > this.readUntil(),
      ).length,
  );

  constructor() {
    // What was written before the first visit is not new.
    if (!this.readUntil()) this.remember(Date.now());
    this.api.events$.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event.type === 'connected') this.load();
      if (event.type === 'chat') this.add(event.message);
      if (event.type === 'chat_deleted') this.remove(event.id);
    });
    this.load();
  }

  async send(message: string): Promise<void> {
    this.add(await this.api.sendChatMessage(message));
  }

  async delete(id: string): Promise<void> {
    await this.api.deleteChatMessage(id);
    this.remove(id);
  }

  markAsRead(): void {
    const latest = this.all().at(-1);
    if (latest && Date.parse(latest.sent_at) > this.readUntil()) {
      this.remember(Date.parse(latest.sent_at));
    }
  }

  private async load(): Promise<void> {
    const load = ++this.loads;
    const before = this.all();
    try {
      const answer = await this.api.chatMessages();
      if (load !== this.loads) return;
      const known = new Set([...before, ...answer].map(({ id }) => id));
      // Events may have overtaken the answer.
      this.all.update((now) => [
        ...answer.filter(({ id }) => !this.deletedIds.has(id)),
        ...now.filter(({ id }) => !known.has(id)),
      ]);
      this.error.set('');
    } catch (error) {
      if (load !== this.loads) return;
      this.error.set((error as Error).message);
    }
  }

  /** A message of one's own arrives as an answer and as an event. */
  private add(message: ChatMessage): void {
    this.all.update((list) =>
      list.some(({ id }) => id === message.id) ? list : [...list, message],
    );
  }

  private remove(id: string): void {
    this.deletedIds.add(id);
    this.all.update((list) => list.filter((message) => message.id !== id));
  }

  private remember(time: number): void {
    localStorage.setItem(this.storageKey, String(time));
    this.readUntil.set(time);
  }
}
