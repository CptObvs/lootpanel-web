import { computed, inject, Service } from '@angular/core';
import { api } from '../api/client';
import { request } from '../api/request';
import { AuthService } from '../core/auth/auth.service';
import { lastingResource } from './lasting-resource';

/** Updates of the panel and of the bots' images. Only for admins. */
@Service()
export class UpdatesService {
  private readonly auth = inject(AuthService);
  readonly updates = lastingResource({
    params: () => this.auth.can('manage_server') || undefined,
    loader: () => request(api.GET('/admin/updates')),
  });
  /** Number of components and images with something new to install. */
  readonly available = computed(() => {
    const { components = [], images = [] } = this.updates.value() ?? {};
    return (
      components.filter((component) => component.new_commits.length > 0).length +
      images.filter((image) => image.outdated_bots > 0).length
    );
  });

  /** The check runs in the background; the updates tell when it is done. */
  check(): Promise<unknown> {
    return request(api.POST('/admin/updates/check'));
  }

  /** Restart all running bots with an old image. Their statuses arrive as events. */
  restartBots(): Promise<unknown> {
    return request(api.POST('/admin/updates/restart-bots'));
  }

  installation() {
    return request(api.GET('/admin/updates/installation'));
  }

  /** Saves the database and lets the server install the newest version. */
  install(): Promise<unknown> {
    return request(api.POST('/admin/updates/installation'));
  }
}
