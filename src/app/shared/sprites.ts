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
  points: `
................
.....kkkkkk.....
...kkvvvvvvkk...
..kvvwwwwvvvVk..
..kvwvvvvvvVVk..
.kvwvvkkkkvvVVk.
.kvwvvkwwkvvVVk.
.kvwvvkwwkvvVVk.
.kvvvvkkkkvvVVk.
.kvvvvkkvvvVVVk.
.kvvvvkkvvvVVVk.
..kvvvvvvVVVVk..
..kvvvVVVVVVVk..
...kkVVVVVVkk...
.....kkkkkk.....
................`,
  /** LootPanel's own coins, with an L */
  coin: `
................
.....kkkkkk.....
...kkggggggkk...
..kggwwwwgggGk..
..kgwggggggGGk..
.kgwggkkggggGGk.
.kgwggkkggggGGk.
.kgwggkkggggGGk.
.kggggkkggggGGk.
.kggggkkggggGGk.
.kggggkkkkkGGGk.
..kgggkkkkkGGk..
..kgggGGGGGGGk..
...kkGGGGGGkk...
.....kkkkkk.....
................`,
  /** Gold only exists in the mine */
  nugget: `
................
................
......kkkk......
....kkgwggkk....
...kgwwggggGk...
...kgwgggggGGk..
..kggggggggGGk..
.kkgggGgggggGGk.
kgwgkGGGggGGGGGk
kgggggkGGGGGGGGk
kgggggGkkGGGGGGk
.kggGGGGGkGGGGk.
..kkkkkkkkkkkk..
................
................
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
  /** Saves a streak */
  shield: `
................
..kkkkkkkkkkkk..
..kwssssSSSSSk..
..kwssssSSSSSk..
..kwsssggSSSSk..
..kwsssggSSSSk..
..kwggggggggSk..
..kwggggggggSk..
..kwsssggSSSSk..
..kwsssggSSSSk..
..kkssssSSSSkk..
...kkssssSSkk...
....kksssSkk....
.....kkSSkk.....
......kkkk......
................`,
  /** Loud messages */
  megaphone: `
................
...........kk...
.........kkrk...
.......kkwrrkk..
.....kkwwwrrkrk.
..kkkwwwwwrrkrk.
.krrkwwwwwrrkrk.
.krrkwwwwwrrkrk.
.krrkllllLrrkrk.
..kkkllllLrrkk..
...kGkkllLrrk...
...kGGkkkLrrk...
....kGGk.kkrk...
....kGGk...kk...
.....kk.........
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
  /** An opened chest of the mine */
  openChest: `
...kkkkkkkkkk...
..kbbbbbbbbbbk..
.kbBBBBBBBBBBbk.
kggBkkkkkkkkBggk
kggkggwggwggkggk
kkkgwggggggwgkkk
.kgggwggwggggggk
kkkkkkkkkkkkkkkk
kggbbbbbbbbbbggk
kggbbbkkkkbbbggk
kggbbbkgGkbbbggk
kggbbbkkkkbbbggk
kggbbbbbbbbbbggk
kGGBBBBBBBBBBGGk
.kkkkkkkkkkkkkk.
................`,
  /** For a new mine */
  star: `
................
.......kk.......
......kggk......
......kggk......
.....kgwggk.....
.kkkkkgwggkkkkk.
kggggggwggggggGk
.kgggggggggggGk.
..kgggkggkggGk..
...kggkggkgGk...
...kgggggggGk...
..kggggggggGGk..
..kgggGkkGggGk..
.kggGkk..kkGgGk.
.kkkk......kkkk.
................`,
  /** Helpers of the mine */
  mole: `
................
................
.....kkkkkk.....
...kkBbbbbBkk...
..kBbbbbbbbbBk..
..kbbkbbbbkbbk..
..kbkkbbbbkkbk..
.kBbbbbrrbbbbBk.
.kBbbbrrrrbbbBk.
.kBbbbbrrbbbbBk.
.kkbbbbwwbbbbkk.
kwwkBbbwwbbBkwwk
kwwwkbbbbbbkwwwk
.kkkBBbbbbBBkkk.
...kkkkkkkkkk...
................`,
  robot: `
.......kk.......
.......kk.......
..kkkkkkkkkkkk..
..kssssssssssk..
..ksskkkkkkssk..
..kskmmkkmmksk..
..kskmmkkmmksk..
..ksskkkkkkSSk..
..kSSSSSSSSSSk..
...kkkkkkkkkk...
.kkkllllllllkkk.
.kLklgglLLLlkLk.
.kLklgglLLLlkLk.
..kkkkkkkkkkkk..
..kLLLk..kLLLk..
..kkkkk..kkkkk..`,
  bat: `
................
................
....kk....kk....
.kk.kvk..kvk.kk.
kVvkkvvkkvvkkvVk
kVvvkvvvvvvkvvVk
kVvvvvkvvkvvvvVk
kVvvvvwvvwvvvvVk
kVvvvvvvvvvvvvVk
kVkvvvvwwvvvvkVk
.k.kvvwkkwvvk.k.
....kVvvvvVk....
.....kVvvVk.....
......kkkk......
................
................`,
  cart: `
................
......kkk.......
...kkkgwgkkkk...
..kgwgkggksswk..
.kgggggkssssssk.
kkkkkkkkkkkkkkkk
kLllllllllllllLk
.kLlllllllllLLk.
.kLlLllllllLlLk.
..kLllllllllLk..
..kLLLLLLLLLLk..
..kkkkkkkkkkkk..
..kbkk....kkbk..
.kbbBk....kbbBk.
.kbBBk....kbBBk.
..kkk......kkk..`,
  golem: `
....kkkkkkkk....
...kllllllLLk...
...klmkllkmLk...
...klmkllkmLk...
...kllllllLLk...
.kkkLkkkkkkLkkk.
kllLkllllllkLlLk
klLLklLllLlkLLLk
klLkllllllllkLLk
klLkllmmmmllkLLk
kLLkLllmmllLkLLk
kLLkLLllllLLkLLk
.kk.kLLLLLLk.kk.
...kllLkkLllk...
...kLLLkkLLLk...
...kkkkkkkkkk...`,
  dragon: `
..kk........kk..
..kgk......kgk..
..kggkkkkkkggk..
...krrrrrrrrk...
..krrrrrrrrrrk..
..krkwrrrrkwrk..
..krkkrrrrkkrk..
.krrrrrrrrrrrrk.
.krrRrrrrrrRrrk.
.kRrkRrrrrRkrRk.
..kRrrrrrrrrRk..
...kwkwkkwkwk...
...krrkggkrrk...
..kRrrggggrrRk..
..kRRRggggRRRk..
...kkkkkkkkkk...`,
  /** Tools of the mine */
  fist: `
................
................
....kkkkkkk.....
..kkwwkwwkwkk...
.kwwkwwkwwkwwk..
.kwwkwwkwwkwwk..
.kwwkwwkwwkwwk..
.kwwwkkkkkkkwk..
.kwwkwwwwwwwkk..
.kwwwkkkkwwwlk..
.kwwwwwwwkwwlk..
..kwwwwwwwwlk...
...klllllllk....
...kvvvvvvVk....
...kvvvvvvVk....
...kkkkkkkkk....`,
  shovel: `
.kkkkk..........
kllllLk.........
klwlllLk........
kllllllk........
kllllLkk........
kLllLkbBk.......
.kLkkbbBk.......
..kkkBbbBk......
.....kBbbBk.....
......kBbbBk....
.......kBbbBkk..
........kBbbbbk.
.........kbbkbBk
.........kbkkkBk
..........kbBBk.
...........kkk..`,
  pickaxe: `
...kkkkkkk......
..kLllllllkk....
...kkkkkllllk...
.......kbkllk...
......kbbbkllk..
.....kbbBkkllk..
....kbbBk.kllk..
...kbbBk..kllk..
..kbbBk...kllk..
.kbbBk....kLlk..
kbbBk.....kLk...
kbBk......kLk...
kBk........k....
.k..............
................
................`,
  hammer: `
........kkk.....
.......kSsskk...
......kSssssskk.
.....kSssswsssSk
....kSssssssSSSk
....kSSsssSSSSk.
.....kSSbbSSSk..
.....kkbbbkSk...
....kbbbBkkk....
...kbbbBk.......
..kbbbBk........
.kbbbBk.........
kbbbBk..........
kbbBk...........
kkBk............
..k.............`,
  drill: `
................
................
.........kkkkkk.
........kggggGGk
.....kkkkgggggGk
...kklLlkgwgggGk
.kklLllLkgggggGk
kllLllLlkkkkkGGk
.kklLllLkggggGGk
...kklLlkkkkGGGk
.....kkk..kgGGk.
..........kkkkk.
..........krRk..
..........krRk..
..........krRk..
..........kkkk..`,
  dynamite: `
...........kk...
..........kgwk..
.........kkgk...
........kkkk....
.......kk.......
..kkkkkkkkkkkk..
.krrkrrrkrrrkRk.
.krwkrwrkrwrkRk.
.krwkrwrkrwrkRk.
.kkkkkkkkkkkkkk.
.kbbbbbbbbbbbBk.
.kkkkkkkkkkkkkk.
.krrkrrrkrrrkRk.
.krrkrrrkrrrkRk.
..kkkkkkkkkkkk..
................`,
  laser: `
................
................
................
....kkkkkkkkk...
kkkkkvvvvvvvVkk.
kmwmkvwwwwvvVVVk
kmwmkvvvvvvvVVVk
kkkkkvmmmmmvVVVk
....kvvvvvvvVkk.
....kkkkkkkVVk..
......kVk.kVVk..
......kkk.kVVk..
..........kkkk..
................
................
................`,
  ufo: `
................
.....kkkkkk.....
....kswwsssk....
...kswwssssSk...
...kswssssSSk...
.kkkkkkkkkkkkkk.
kllwllllllllLLLk
klgllgllgllgLLLk
kLLLLLLLLLLLLLLk
.kkLLLLLLLLLLkk.
...kkkkkkkkkk...
.....kmwwmk.....
.....kmwwmk.....
....kmmwwmmk....
....kkkkkkkk....
................`,
  acid: `
................
.....kk.........
....kmMk...kk...
.....kk...kmMk..
...........kk...
..kk............
.kmmk...kkkk....
.kMMk..kmwmmk...
..kk...kmmmMk...
........kMMk....
.kkkk....kk.kkk.
kmmwmkkkkkkkmmmk
kmwmmmmmmmmmmmMk
kmmmmmmwmmmMMMMk
.kMMMMMMMMMMMMk.
..kkkkkkkkkkkk..`,
  stone: `
................
................
.....kkkkkk.....
...kkwwlllLkk...
..kwwllllllLLk..
..kwllllLlllLk..
.kwllllLLllllLk.
.kllllllLlllLLk.
kwlllLllllllLLLk
kllllLLllllLLLLk
kllllllllllLLLLk
klLlllllllLLLLLk
kLLLllLLLLLLLLLk
.kLLLLLLLLLLLLk.
..kkkkkkkkkkkk..
................`,
  vault: `
................
.kkkkkkkkkkkkkk.
kllllllllllllLLk
klkkkkkkkkkkkkLk
klkLLLLLLLLLLkLk
klkLLkkkkkkLLkLk
klkLkggggggkLkLk
klkLkgkGGkgkLkLk
klkLkgkGGkgkLkLk
klkLkggggggkLkLk
klkLLkkkkkkLLkLk
klkLLLLLLLLLLkLk
kLkkkkkkkkkkkkLk
kLLLLLLLLLLLLLLk
.kkkkkkkkkkkkkk.
..kkk......kkk..`,
  /** Things to break in the worlds of the mine */
  mushroom: `
................
.....kkkkkk.....
...kkrrrrrrkk...
..krrrwwwwrrrk..
.krrrrwwwwrrrrk.
.krwwrrrrrrwwrk.
krrwwrrrrrrwwrrk
krrrrrrrrrrrrrrk
kRRRRRRRRRRRRRRk
.kkkkkkkkkkkkkk.
...kwwwwwwwwk...
...kwwwwwwwwk...
...klwwwwwwlk...
...klwwwwwwlk...
...kllllllllk...
....kkkkkkkk....`,
  barrel: `
................
...kkkkkkkkkk...
..kbbbbbbbbbbk..
.kkkkkkkkkkkkkk.
.kllllllllllllk.
.kkkkkkkkkkkkkk.
kbbBbbbBBbbbBbbk
kbbBbbbBBbbbBbbk
kbbBbbbBBbbbBbbk
kbbBbbbBBbbbBbbk
.kkkkkkkkkkkkkk.
.kLLLLLLLLLLLLk.
.kkkkkkkkkkkkkk.
.kBbbbbbbbbbbBk.
..kBBBBBBBBBBk..
...kkkkkkkkkk...`,
  crystal: `
................
.......kk.......
......kwsk......
......kwssk.....
.....kwwssk.....
.....kwsssSk.kk.
..kk.kwsssSkkwsk
.kwskkwsssSkwssk
.kwsskwsssSkwsSk
.kwsskwsssSkwsSk
.kwsSkwsssSkwsSk
.kwsSkwsssSksSSk
..ksSkwssSSkSSk.
..kkkkkkkkkkkkk.
.kLLLLLLLLLLLLk.
..kkkkkkkkkkkk..`,
  /** Relics */
  amulet: `
..kk........kk..
.kgk........kgk.
.kGk........kGk.
..kgk......kgk..
..kGk......kGk..
...kgk....kgk...
....kgkkkkgk....
.....kggggk.....
....kgkkkkgk....
...kgkvwvvkgk...
...kgkwvvVkgk...
...kGkvvvVkGk...
...kGkvvVVkGk...
....kGkkkkGk....
.....kGGGGk.....
......kkkk......`,
  fossil: `
................
.....kkkkkk.....
...kkllllllkk...
..kllwwwwwllLk..
.kllwkkkkkkwlLk.
.klwkllllllkwLk.
kllwklwkkklkwLLk
kllwklwklwlkwLLk
kllwkllkkklkwLLk
.klLkllllllkLLk.
.kllLkkkkkkkLLk.
..kllLLLLLLLLk..
...kkLLLLLLkk...
.....kkkkkk.....
................
................`,
  gem: `
................
................
...kkkkkkkkkk...
..kwwssssssSSk..
.kwwskssssksSSk.
kwwskwsssssksSSk
kkkkkkkkkkkkkkkk
kwsskwsssSkSSSSk
.kwssksssSkSSSk.
..kwsskssSkSSk..
...kwsksSkSSk...
....kwskSkSk....
.....kwkkSk.....
......kwSk......
.......kk.......
................`,
  feather: `
............kkk.
..........kkmwk.
........kkmmwmk.
.......kmmmwmmk.
......kmmmwmmMk.
.....kmmmwmmMk..
....kmmmwmmkk...
....kmmwmmMk....
...kmmwmmMk.....
...kmwmmkk......
..kmwmmMk.......
..kwmMkk........
..kwkk..........
.kwk............
.kk.............
................`,
  skull: `
................
....kkkkkkkk....
..kkwwwwwwwwkk..
.kwwwwwwwwwwwlk.
.kwwwwwwwwwwwlk.
kwwkkkwwwkkkwllk
kwkrrkkwkrrkkwlk
kwkrRkkwkrRkkwlk
kwwkkkwwwkkkwllk
.kwwwwkkkwwwwlk.
..kwwwwwwwwwlk..
...kwkwkwkwlk...
...kwkwkwkwlk...
....kkkkkkkk....
................
................`,
  hourglass: `
..kkkkkkkkkkkk..
..kbbbbbbbbbBk..
..kkkkkkkkkkkk..
...kwsssssssk...
...kwggggggsk...
....kwggggsk....
.....kwggsk.....
......kgGk......
......kgGk......
.....kwsgsk.....
....kwssgssk....
...kwsggggssk...
...kwggggGGsk...
..kkkkkkkkkkkk..
..kbbbbbbbbbBk..
..kkkkkkkkkkkk..`,
  ember: `
................
.....kkkkkk.....
...kkBBrBBBkk...
..kBBBrgrBBBBk..
..kBBrgrBBBBBk..
.kBBBBrgrBBBBBk.
.kBrBBBrgrBBrBk.
kBrgrBBBrBBrgrBk
kBBrgrBBrgrgrBBk
kBBBrgrrgggrBBBk
kBBBBrgggrBBBBBk
kBBBrgrBrgrBBBBk
.kBrgrBBBrgrBBk.
..kkrBBBBBrrkk..
....kkkkkkkk....
................`,
  sack: `
................
......kkkk......
.....kbggbk.....
......kBBk......
.....kbbbbk.....
....kbbbbbbk....
...kbbbbbbbBk...
..kbbbkkkkbbBk..
..kbbkggggkbBk..
.kbbbkgwggkbbBk.
.kbbbkggGGkbbBk.
.kbbbbkkkkbbbBk.
.kbbbbbbbbbbBBk.
.kBbbbbbbbbBBBk.
..kBBBBBBBBBBk..
...kkkkkkkkkk...`,
  /** Bosses of the mine */
  rat: `
.....kgkkgk.....
.....kggggk.....
.kkk.kGGGGk.kkk.
kLrrkkkkkkkkrrLk
kLrrLLLLLLLLrrLk
.kkLLLLLLLLLLkk.
..kLwkLLLLkwLk..
..kLwkLLLLkwLk..
..kLLLLLLLLLLk..
...kLLLrrLLLk...
...kLLkkkkLLk...
....kLwwwwLk....
...kLLkwwkLLk...
..kLLLLLLLLLLk..
..kLLllllllLLk..
..kkkkkkkkkkkk..`,
  slime: `
.....kgkkgk.....
.....kggggk.....
.....kkkkkk.....
....kmmmmmmk....
...kmwmmmmwmk...
..kmwmmmmmmwmk..
..kmmmmmmmmmmk..
.kmmwkmmmmkwmmk.
.kmmkkmmmmkkmmk.
.kmmmmmmmmmmmmk.
kmmmmkkkkkkmmmmk
kmmmmmkwwkmmmmmk
kmMmmmkkkkmmmMmk
kMmMmmmmmmmmMmMk
kMMMMMMMMMMMMMMk
.kkkkkkkkkkkkkk.`,
  spider: `
..kk........kk..
.k..k......k..k.
.k...kkkkkk...k.
k...kvvvvvvk...k
k.kkvvvvvvvvkk.k
.k.kvwwvvwwvk.k.
.kkkvwkvvkwvkkk.
k..kvvvvvvvvk..k
k.kkvrvvvvrvkk.k
..k.kVVVVVVk.k..
.k.kkkkkkkkkk.k.
.k.k.kw..wk.k.k.
k..k........k..k
k..k........k..k
..k..........k..
..k..........k..`,
  toad: `
................
...kkkk..kkkk...
..kmwwmkkmwwmk..
..kmkkmkkmkkmk..
.kkmmmmkkmmmmkk.
kmmmmmmmmmmmmmmk
kmMmmmmmmmmmmMmk
kmmmmmMmmMmmmmmk
kmkkkkkkkkkkkkmk
.kmmmmmmmmmmmmk.
.kkggggggggggkk.
kmmkggggggggkmmk
kmmmkggggggkmmmk
kMmmkkggggkkmmMk
kkMmmkkkkkkmmMkk
.kkkkk....kkkkk.`,
  worm: `
................
...k........k...
..krk.kkkk.krk..
..krrkrrrrkrrk..
...krrrrrrrrk...
..krrrrrrrrrrk..
.krgkrrrrrrkgrk.
.krkkrrrrrrkkrk.
.krrrrrrrrrrrrk.
.kRrrkrrrrkrrRk.
..kRrrrrrrrrRk..
..kwkwkwwkwkwk..
..kggggggggggk..
.kRkwkwkkwkwkRk.
kRRrrrrrrrrrrRRk
kkkkkkkkkkkkkkkk`,
  bandit: `
...kkkkkkkk.....
..kggrggrggk....
.kkkkkkkkkkkk...
.krrrrrrrrrRk.kk
.krkkkkkkkkRkkrk
.krkwwkkwwkRkkRk
.krkwRkkRwkRk.kk
.krkwwkkwwkRk.k.
.krkkkkkkkkRkkk.
.krrrrrrrrrRkk..
.krkwkwkwkkRk...
.krkkwkwkwkRk...
.kRRRRRRRRRRk...
kkkkkkkkkkkkkk..
kGgggGggggGGGk..
kkkkkkkkkkkkkk..`,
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
