import { language, setLanguage, t, translateServerMessage } from './i18n';

describe('i18n', () => {
  afterEach(() => setLanguage('en'));

  it('starts with the language of the browser and remembers the choice', () => {
    expect(language()).toBe('en');
    setLanguage('de');
    expect(t().common.save).toBe('Speichern');
    expect(localStorage.getItem('language')).toBe('de');
  });

  it('keeps server messages that have no translation', () => {
    setLanguage('de');
    expect(translateServerMessage('This is the last admin')).toBe('Das ist der letzte Admin.');
    expect(translateServerMessage('Something new')).toBe('Something new');
    expect(translateServerMessage('The bot stopped with exit code 137')).toBe(
      'Der Bot wurde mit Exit-Code 137 beendet.',
    );
  });
});
