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
  /** Drops */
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
  /** Trading cards */
  cards: `
................
.....kkkkkkkkkk.
.....kvvvvvvvVk.
.....kvvvvvvvVk.
.kkkkkkkkkkvvVk.
.kwwwwwwwwkvvVk.
.kwssssssskvvVk.
.kwsswwsswkvvVk.
.kwswggwswkvvVk.
.kwswggwswkvvVk.
.kwsswwsswkvvVk.
.kwssssssskvVVk.
.kwwwwwwwwkkkkk.
.kwllllllwk.....
.kkkkkkkkkk.....
................`,
  /** First place */
  crown: `
................
................
.k.....kk.....k.
kgk...kggk...kgk
kggk.kggggk.kggk
.kggkggggggkggk.
.kgggggwwgggggk.
.kggggwwggggggk.
.kggrggssggrggk.
.kggggggggggggk.
.kGGGGGGGGGGGGk.
.kkkkkkkkkkkkkk.
................
................
................
................`,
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
  /** Raids */
  flag: `
................
..kk............
..kkkkkkk.......
..kbkrrrrkkkkk..
..kbkrrrrrrrrk..
..kbkrrwwrrrrk..
..kbkrrwwwwrrk..
..kbkrrwwrrrrk..
..kbkRRRRrrrrk..
..kbkkkkkRRRRk..
..kbk...kkkkkk..
..kbk...........
..kbk...........
..kBk...........
..kBk...........
..kkk...........`,
  /** Chat */
  bubble: `
................
................
..kkkkkkkkkkkk..
.kwwwwwwwwwwwwk.
.kwwwwwwwwwwwwk.
.kwwkkwkkwkkwwk.
.kwwkkwkkwkkwwk.
.kwwwwwwwwwwwwk.
.kllllllllllllk.
..kkkkkllkkkkk..
.....klllk......
.....kllk.......
.....klk........
.....kk.........
................
................`,
  /** Community goals */
  heart: `
................
................
..kkkk....kkkk..
.krrrrk..krrrrk.
krwwrrrkkrrrrrRk
krwrrrrrrrrrrrRk
krrrrrrrrrrrrrRk
krrrrrrrrrrrrRRk
.krrrrrrrrrrrRk.
..krrrrrrrrrRk..
...krrrrrrrRk...
....krrrrrRk....
.....krrrRk.....
......krRk......
.......kk.......
................`,
  /** Predictions */
  dice: `
................
.kkkkkkkkkkkkkk.
kwwwwwwwwwwwwwlk
kwwwwwwwwwwwwwlk
kwwkkwwwwwkkwwlk
kwwkkwwwwwkkwwlk
kwwwwwwwwwwwwwlk
kwwwwwwkkwwwwwlk
kwwwwwwkkwwwwwlk
kwwwwwwwwwwwwwlk
kwwkkwwwwwkkwwlk
kwwkkwwwwwkkwwlk
kwwwwwwwwwwwwwlk
kllllllllllllllk
.kkkkkkkkkkkkkk.
................`,
} as const;

/** Symbols in the colour of the text, "#" is a pixel. */
export const GLYPHS = {
  bot: `
............
.....##.....
.....##.....
.##########.
.##########.
###..##..###
###..##..###
.##########.
.###....###.
.##########.
.##########.
............`,
  cup: `
............
..########..
############
#.########.#
#.########.#
############
..########..
...######...
.....##.....
.....##.....
...######...
..########..`,
  cog: `
.....##.....
.##.####.##.
.##########.
..########..
.####..####.
####....####
####....####
.####..####.
..########..
.##########.
.##.####.##.
.....##.....`,
  key: `
............
............
..####......
.######.....
###..#######
##....######
##....######
###..#..#.##
.######...##
..####......
............
............`,
  power: `
...##...
.#.##.#.
##.##.##
#..##..#
#......#
##....##
.######.
..####..`,
} as const;

export type GlyphName = keyof typeof GLYPHS;

export function glyph(name: GlyphName): { size: number; path: string } {
  const rows = GLYPHS[name].trim().split('\n');
  return { size: rows.length, path: [...pixelPaths(rows).values()].join('') };
}

export type SpriteName = keyof typeof SPRITES;

/** One SVG path for each colour of a picture. */
export function spritePaths(name: SpriteName): { color: string; path: string }[] {
  const paths = pixelPaths(SPRITES[name].trim().split('\n'));
  return [...paths].map(([key, path]) => ({ color: PALETTE[key], path }));
}

/** The path of each character. Dots are empty. */
function pixelPaths(rows: string[]): Map<string, string> {
  const paths = new Map<string, string>();
  rows.forEach((row, y) => {
    for (const { 0: run, index: x } of row.matchAll(/([^.])\1*/g)) {
      const square = `M${x} ${y}h${run.length}v1h-${run.length}z`;
      paths.set(run[0], (paths.get(run[0]) ?? '') + square);
    }
  });
  return paths;
}
