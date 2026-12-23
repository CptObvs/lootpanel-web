import { Service } from '@angular/core';
import { api } from '../../api/client';
import { request } from '../../api/request';

const WEBHOOK_PATH = '/account/discord-webhook';

@Service()
export class NotificationsService {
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
