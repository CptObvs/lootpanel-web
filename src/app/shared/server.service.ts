import { Service } from '@angular/core';
import { api } from '../api/client';
import { request } from '../api/request';
import type { components } from '../api/schema';
import type { InstanceAction } from './instances.service';

export type Check = components['schemas']['CheckResponse'];
export type Backup = components['schemas']['BackupResponse'];
export type Settings = components['schemas']['SettingsDto'];

const byName = (name: string) => ({ params: { path: { name } } });

/** The server itself: checks, backups, disk space and rules. Only for admins. */
@Service()
export class ServerService {
  /** Takes a few seconds. The most urgent results come first. */
  runChecks() {
    return request(api.GET('/admin/checks'));
  }

  controlAllBots(action: InstanceAction) {
    return request(api.POST(`/admin/bots/${action}`));
  }

  backups() {
    return request(api.GET('/admin/backups'));
  }

  createBackup() {
    return request(api.POST('/admin/backups'));
  }

  downloadBackup(name: string): Promise<Blob> {
    return request(
      api.GET('/admin/backups/{name}/download', { ...byName(name), parseAs: 'blob' }),
    ) as Promise<unknown> as Promise<Blob>;
  }

  deleteBackup(name: string) {
    return request(api.DELETE('/admin/backups/{name}', byName(name)));
  }

  /** The panel restarts afterwards. */
  restoreBackup(name: string) {
    return request(api.POST('/admin/backups/{name}/restore', byName(name)));
  }

  storage() {
    return request(api.GET('/admin/storage'));
  }

  cleanUp() {
    return request(api.POST('/admin/storage/clean-up'));
  }

  log() {
    return request(api.GET('/admin/log'));
  }

  settings() {
    return request(api.GET('/admin/settings'));
  }

  saveSettings(settings: Settings) {
    return request(api.PUT('/admin/settings', { body: settings }));
  }
}
