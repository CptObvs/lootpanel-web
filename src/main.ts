import { isDevMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig).catch((err) => console.error(err));

// Keeps the app for starts without a connection. Browsers only allow it with HTTPS or on this machine.
if (!isDevMode()) navigator.serviceWorker?.register('push.js').catch(() => {});
