import { setLanguage } from './i18n/i18n';
import { BOT_TYPE_NAMES, botTypeInfo } from './miner-types';

describe('botTypeInfo', () => {
  afterEach(() => setLanguage('en'));

  it('describes a type in the chosen language', () => {
    expect(botTypeInfo('TwitchPointsMiner').label).toBe('Twitch Points + Drops');
    setLanguage('de');
    expect(botTypeInfo('TwitchPointsMiner').label).toBe('Twitch Punkte + Drops');
  });

  it('marks unknown types as removed', () => {
    expect(botTypeInfo('old')).toMatchObject({ label: 'old', removed: true });
    expect(BOT_TYPE_NAMES.some((type) => botTypeInfo(type).removed)).toBe(false);
  });
});
