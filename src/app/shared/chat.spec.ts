import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { Chat } from './chat';
import { type ChatMessage, InstancesService, type ServerUpdate } from './instances.service';

const message = (id: string, username = 'lena', sent_at = '2100-01-01T00:00:00Z'): ChatMessage => ({
  id,
  user_id: username,
  username,
  flair: null,
  name_color: null,
  badge: null,
  loud: false,
  message: id,
  sent_at,
});

describe('Chat', () => {
  const events = new Subject<ServerUpdate>();
  let answer: () => Promise<ChatMessage[]>;
  let chat: Chat;
  const ids = () => chat.messages().map(({ id }) => id);
  const settle = () => new Promise((resolve) => setTimeout(resolve));

  beforeEach(async () => {
    localStorage.clear();
    answer = async () => [message('old', 'lena', '2020-01-01T00:00:00Z')];
    TestBed.configureTestingModule({
      providers: [
        Chat,
        {
          provide: InstancesService,
          useValue: {
            events$: events,
            chatMessages: () => answer(),
            sendChatMessage: async () => message('mine', 'me'),
          },
        },
        {
          provide: AuthService,
          useValue: { currentUser: () => ({ id: 'me', username: 'new name' }) },
        },
      ],
    });
    chat = TestBed.inject(Chat);
    await settle();
  });

  it('shows own messages once and counts only new ones of others', async () => {
    expect(chat.unread()).toBe(0);
    await chat.send('mine');
    events.next({ type: 'chat', message: message('mine', 'me') });
    events.next({ type: 'chat', message: message('new') });
    expect(ids()).toEqual(['old', 'mine', 'new']);
    expect(chat.unread()).toBe(1);
    chat.markAsRead();
    expect(chat.unread()).toBe(0);
  });

  it('keeps what arrives while it loads again, but nothing that was deleted before', async () => {
    let respond!: (messages: ChatMessage[]) => void;
    answer = () => new Promise((resolve) => (respond = resolve));
    events.next({ type: 'connected' });
    events.next({ type: 'chat', message: message('new') });
    events.next({ type: 'chat_deleted', id: 'gone' });
    respond([message('gone'), message('other')]);
    await settle();
    expect(ids()).toEqual(['other', 'new']);
    events.next({ type: 'chat_deleted', id: 'other' });
    expect(ids()).toEqual(['new']);
  });
});
