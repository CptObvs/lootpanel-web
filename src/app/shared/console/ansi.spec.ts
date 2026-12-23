import { parseAnsi } from './ansi';

describe('parseAnsi', () => {
  it('returns plain text unchanged', () => {
    expect(parseAnsi('  hello')).toEqual([{ text: '  hello' }]);
  });

  it('splits at color codes and resets', () => {
    expect(parseAnsi('a\x1b[1;32mb\x1b[0mc')).toEqual([
      { text: 'a' },
      { text: 'b', bold: true, color: '#4ade80' },
      { text: 'c' },
    ]);
  });

  it('treats an empty code as reset', () => {
    expect(parseAnsi('\x1b[31ma\x1b[mb')).toEqual([{ text: 'a', color: '#f87171' }, { text: 'b' }]);
  });

  it('reads extended colors and skips backgrounds', () => {
    expect(parseAnsi('\x1b[48;5;1;38;2;1;2;3ma')).toEqual([{ text: 'a', color: 'rgb(1, 2, 3)' }]);
    expect(parseAnsi('\x1b[38;5;196ma')).toEqual([{ text: 'a', color: 'rgb(255, 0, 0)' }]);
  });
});
