import { Component } from '@angular/core';
import { language, LANGUAGES, setLanguage, t } from '../i18n/i18n';
import { setTheme, theme, THEMES } from '../theme';
import { Icon, type IconName } from './icon';

const ICONS = {
  light: 'sun',
  dark: 'moon',
  system: 'screen',
} satisfies Record<(typeof THEMES)[number], IconName>;

/** Language and light or dark. Both apply at once and are kept in the browser. */
@Component({
  selector: 'app-preferences',
  imports: [Icon],
  host: { class: 'flex flex-wrap items-center gap-2' },
  template: `
    <div class="segments" role="group" [attr.aria-label]="t().preferences.theme">
      @for (option of themes; track option) {
        <button
          type="button"
          [attr.aria-pressed]="theme() === option"
          [attr.aria-label]="t().preferences[option]"
          [title]="t().preferences[option]"
          (click)="setTheme(option)"
        >
          <app-icon [name]="icons[option]" />
        </button>
      }
    </div>
    <div class="segments" role="group" [attr.aria-label]="t().preferences.language">
      @for (option of languages; track option) {
        <button
          type="button"
          class="uppercase"
          [attr.aria-pressed]="language() === option"
          (click)="setLanguage(option)"
        >
          {{ option }}
        </button>
      }
    </div>
  `,
})
export class Preferences {
  protected readonly t = t;
  protected readonly themes = THEMES;
  protected readonly icons = ICONS;
  protected readonly theme = theme;
  protected readonly setTheme = setTheme;
  protected readonly languages = LANGUAGES;
  protected readonly language = language;
  protected readonly setLanguage = setLanguage;
}
