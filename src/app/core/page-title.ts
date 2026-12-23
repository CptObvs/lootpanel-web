import { effect, inject, Service, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { type RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { APP_NAME } from '../shared/app-name';

/** Names are functions, so they follow the language, see app.routes.ts. */
export type PageName = () => string;

/** Shows the name of the current page in the browser's tab, in the chosen language. */
@Service({ autoProvided: false })
export class PageTitle extends TitleStrategy {
  private readonly page = signal<PageName | undefined>(undefined);

  constructor() {
    super();
    const title = inject(Title);
    effect(() => {
      const name = this.page()?.();
      title.setTitle(name ? `${name} | ${APP_NAME}` : APP_NAME);
    });
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    let route = snapshot.root;
    while (route.firstChild) route = route.firstChild;
    this.page.set(route.data['pageName'] as PageName | undefined);
  }
}
