import { Service } from '@angular/core';
import { api } from '../../api/client';
import { request } from '../../api/request';
import type { components } from '../../api/schema';

export type NotificationKind = components['schemas']['NotificationKind'];

const WEBHOOK_PATH = '/account/discord-webhook';

@Service()
export class NotificationsService {
  async muted(): Promise<NotificationKind[]> {
    return (await request(api.GET('/account/notifications'))).muted;
  }

  mute(muted: NotificationKind[]): Promise<unknown> {
    return request(api.PUT('/account/notifications', { body: { muted } }));
  }

  setWebhook(url: string): Promise<unknown> {
    return request(api.PUT(WEBHOOK_PATH, { body: { url } }));
  }

  removeWebhook(): Promise<unknown> {
    return request(api.DELETE(WEBHOOK_PATH));
  }

  sendTest(): Promise<unknown> {
    return request(api.POST(`${WEBHOOK_PATH}/test`));
  }
}
