import { mailLink } from './mail-link';

describe('mailLink', () => {
  it('only accepts a plain address', () => {
    expect(mailLink('mira@example.org')).toBe('mailto:mira@example.org?subject=LootPanel');
    expect(mailLink('Discord: mira')).toBeNull();
    expect(mailLink('a@example.org?bcc=b@example.org')).toBeNull();
  });
});
