import { addTwitchNames, invalidTwitchName, parseTwitchNames } from './twitch-names';

describe('Twitch names', () => {
  it('are read from names, mentions and links', () => {
    expect(
      parseTwitchNames('One, @two https://www.twitch.tv/three?ref=x\ntwitch.tv/four/videos,,'),
    ).toEqual(['One', 'two', 'three', 'four']);
  });

  it('are added once and keep their order', () => {
    expect(addTwitchNames(['One', 'two'], ['TWO', 'three'])).toEqual(['One', 'two', 'three']);
  });

  it('are checked', () => {
    expect(invalidTwitchName(['fine_1'])).toBe('');
    expect(invalidTwitchName(['fine_1', 'not-fine'])).toContain('not-fine');
  });
});
