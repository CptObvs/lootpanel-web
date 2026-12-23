import { setLanguage } from './i18n/i18n';
import { botTypeInfo, typesOf } from './miner-types';

describe('botTypeInfo', () => {
  afterEach(() => setLanguage('en'));

  it('describes a type in the chosen language', () => {
    expect(botTypeInfo('TwitchPointsMiner').label).toBe('Channel Points');
    setLanguage('de');
    expect(botTypeInfo('TwitchPointsMiner').label).toBe('Kanalpunkte');
  });

  it('marks unknown types as removed', () => {
    expect(botTypeInfo('old')).toMatchObject({ label: 'old', removed: true });
    expect(typesOf('/games-claimer')).toEqual(['GamesClaimer']);
  });
});
