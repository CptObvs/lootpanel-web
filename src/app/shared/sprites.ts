/**
 * The pixel art of the app. Every character is one pixel, its colour is in PALETTE.
 * All pictures are 16 pixels wide and have a dark outline, so they work on light and dark.
 */
export const PALETTE: Record<string, string> = {
  k: '#2b2140',
  w: '#fff8e7',
  g: '#ffc93c',
  G: '#e0962b',
  b: '#b8693b',
  B: '#8a4529',
  v: '#a77bff',
  V: '#7446d8',
  m: '#5fd6a0',
  M: '#2f9e75',
  s: '#74b9ff',
  S: '#3f7fd6',
  r: '#ff7a7a',
  R: '#d94a5c',
  l: '#d9d3ea',
  L: '#a39bc0',
};

export const SPRITES = {
  /** Logo */
  chest: `
................
......kkkk......
...kkkgwggkkk...
..kwggkkkkgggk..
.kkkkkkkkkkkkkk.
.kbbbbbbbbbbbbk.
kggbwbbbbbbbbggk
kggbbbbbbbbbbggk
kggBBBkkkkBBBggk
kkkkkkkwgkkkkkkk
kggbbbkgGkbbbggk
kggbbbkkkkbbbggk
kggbbbbbbbbbbggk
kGGBBBBBBBBBBGGk
.kkkkkkkkkkkkkk.
................`,
  /** Channel points */
  coin: `
................
.....kkkkkk.....
...kkggggggkk...
..kggwwwwgggGk..
..kgwggggggGGk..
.kgwggkkkkggGGk.
.kgwggkwwkggGGk.
.kgwggkwwkggGGk.
.kggggkkkkggGGk.
.kggggkkgggGGGk.
.kggggkkgggGGGk.
..kggggggGGGGk..
..kgggGGGGGGGk..
...kkGGGGGGkk...
.....kkkkkk.....
................`,
  /** Twitch drops */
  parachute: `
.....kkkkkk.....
...kkvvwwvvkk...
..kvvvwwwwvvvk..
.kVvvvwwwwvvvVk.
.kVVvwwwwwwvVVk.
.kkkkkkkkkkkkkk.
..L..L....L..L..
...L..L..L..L...
....L.L..L.L....
....kkkkkkkk....
...kbbbggbbbk...
...kbbbggbbbk...
...kggggggggk...
...kBBBGGBBBk...
...kBBBGGBBBk...
....kkkkkkkk....`,
  /** Kick drops */
  kickParachute: `
.....kkkkkk.....
...kkmmwwmmkk...
..kmmmwwwwmmmk..
.kMmmmwwwwmmmMk.
.kMMmwwwwwwmMMk.
.kkkkkkkkkkkkkk.
..L..L....L..L..
...L..L..L..L...
....L.L..L.L....
....kkkkkkkk....
...kbbbggbbbk...
...kbbbggbbbk...
...kggggggggk...
...kBBBGGBBBk...
...kBBBGGBBBk...
....kkkkkkkk....`,
  /** Games Claimer */
  handheld: `
...kkkkkkkkkk...
..kwssssssssSk..
..kskkkkkkkkSk..
..kskMmmmmwkSk..
..kskmmkkmmkSk..
..kskmkmmkmkSk..
..kskmmkkmMkSk..
..kskkkkkkkkSk..
..ksssssssssSk..
..ksskssssrrSk..
..kskkkssgrrSk..
..ksskssggssSk..
..ksssssssssSk..
..ksssssSsSsSk..
..kSSSSSSSSSSk..
...kkkkkkkkkk...`,
  /** Nothing there */
  ghost: `
................
.....kkkkkk.....
...kkwwwwwwkk...
..kwwwwwwwwwwk..
..kwwwwwwwwwlk..
.kwwkkwwwkkwwlk.
.kwwkkwwwkkwwlk.
.kwwkkwwwkkwwlk.
.kwrwwwwwwwrwlk.
.kwwwwwkkwwwwlk.
.kwwwwwwwwwwwlk.
.kwwwwwwwwwwwlk.
.kwwwwwwwwwwllk.
.kwlkwwlkkwwlkk.
..kk.kkk..kkk...
................`,
  /** Invitations and codes */
  ticket: `
................
................
................
.kkkkkkkkkkkkkk.
.krrrrkrrrrrrrk.
.krrrrrrwrrrrrk.
..krrrkwwwrrrk..
..krrrrwwwwrrk..
..krrrkrwwwrrk..
..kRrrrrrwrRRk..
.kRRRRkRRRRRRRk.
.kRRRRRRRRRRRRk.
.kkkkkkkkkkkkkk.
................
................
................`,
} as const;

export type SpriteName = keyof typeof SPRITES;

/** One SVG path for each colour of a picture. */
export function spritePaths(name: SpriteName): { color: string; path: string }[] {
  const paths = new Map<string, string>();
  const rows = SPRITES[name].trim().split('\n');
  rows.forEach((row, y) => {
    for (const { 0: run, index: x } of row.matchAll(/([a-z])\1*/gi)) {
      const square = `M${x} ${y}h${run.length}v1h-${run.length}z`;
      paths.set(run[0], (paths.get(run[0]) ?? '') + square);
    }
  });
  return [...paths].map(([key, path]) => ({ color: PALETTE[key], path }));
}
