import { Component, effect } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { language } from './shared/i18n/i18n';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
})
export class App {
  constructor() {
    effect(() => (document.documentElement.lang = language()));
  }
}
