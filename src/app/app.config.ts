import { ApplicationConfig, inject, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  provideRouter,
  Router,
  TitleStrategy,
  withComponentInputBinding,
  withNavigationErrorHandler,
  withViewTransitions,
} from '@angular/router';
import { routes } from './app.routes';
import { PageTitle } from './core/page-title';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withViewTransitions({ skipInitialTransition: true }),
      // After an update the files of the old version are gone. Not on the first page, or it could reload forever.
      withNavigationErrorHandler(({ url }) => {
        if (inject(Router).navigated) location.href = url;
      }),
    ),
    { provide: TitleStrategy, useClass: PageTitle },
  ],
};
