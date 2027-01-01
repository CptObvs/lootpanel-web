import type { MineHelperName, MinePerk, MineReward, MineTool } from '../../shared/mine.service';
import { t, type Messages } from '../../shared/i18n/i18n';
import { formatNumber } from '../../shared/numbers';
import type { SpriteName } from '../../shared/sprites';

/** Something to break. Some have another colour, turned by so many degrees. */
interface Target {
  sprite: SpriteName & keyof Messages['mine']['targets'];
  hue?: number;
}

/** Each world has ten things to break. The last one is its boss. */
export const WORLD_SIZE = 10;
/** Which of the three usual things stands where, so that they do not simply take turns. */
const ORDER = [0, 1, 0, 2, 0, 1, 2, 0, 1];

/** The texts of a world are at the same place in the translations. */
export const WORLDS: { tint: string; targets: [Target, Target, Target]; boss: SpriteName }[] = [
  {
    tint: 'oklch(0.68 0.1 65)',
    targets: [{ sprite: 'stone' }, { sprite: 'chest' }, { sprite: 'barrel' }],
    boss: 'rat',
  },
  {
    tint: 'oklch(0.68 0.16 340)',
    targets: [{ sprite: 'mushroom' }, { sprite: 'barrel' }, { sprite: 'mushroom', hue: 250 }],
    boss: 'slime',
  },
  {
    tint: 'oklch(0.72 0.12 245)',
    targets: [{ sprite: 'crystal' }, { sprite: 'stone' }, { sprite: 'crystal', hue: 80 }],
    boss: 'spider',
  },
  {
    tint: 'oklch(0.8 0.17 145)',
    targets: [{ sprite: 'acid' }, { sprite: 'barrel', hue: 95 }, { sprite: 'chest', hue: 95 }],
    boss: 'toad',
  },
  {
    tint: 'oklch(0.66 0.19 30)',
    targets: [{ sprite: 'ember' }, { sprite: 'chest', hue: 325 }, { sprite: 'ember', hue: 310 }],
    boss: 'worm',
  },
  {
    tint: 'oklch(0.84 0.16 85)',
    targets: [{ sprite: 'sack' }, { sprite: 'nugget' }, { sprite: 'vault' }],
    boss: 'bandit',
  },
];

/** Behind the last world they start again, only harder. */
export function worldAt(depth: number) {
  const number = Math.floor((depth - 1) / WORLD_SIZE);
  const index = number % WORLDS.length;
  return { index, isDeeper: number >= WORLDS.length, ...WORLDS[index] };
}

/** How many things of its world are broken before this one. */
export const placeInWorld = (depth: number): number => (depth - 1) % WORLD_SIZE;

/** What stands there, null for the boss. */
export function targetAt(depth: number): Target | null {
  const place = placeInWorld(depth);
  return place === WORLD_SIZE - 1 ? null : worldAt(depth).targets[ORDER[place]];
}

export function nameOfWorld(depth: number): string {
  const { index, isDeeper } = worldAt(depth);
  const { name } = t().mine.worlds[index];
  return isDeeper ? t().mine.deeper(name) : name;
}

export function nameAt(depth: number): string {
  const target = targetAt(depth);
  return target ? t().mine.targets[target.sprite] : t().mine.worlds[worldAt(depth).index].boss;
}

/** Where a helper works: from the left and from the floor, in percent of the picture. */
export const PLACES: Record<MineHelperName, { left: number; bottom: number }> = {
  mole: { left: 19, bottom: 4 },
  robot: { left: 71, bottom: 4 },
  bat: { left: 12, bottom: 48 },
  cart: { left: 4, bottom: 4 },
  golem: { left: 85, bottom: 4 },
  dragon: { left: 76, bottom: 46 },
  ufo: { left: 58, bottom: 62 },
};

interface Move {
  /** From its place to the middle, which is x and y pixels away. */
  steps: (x: number, y: number) => Keyframe[];
  /** Colour of what flies over to the middle. */
  shoots?: string;
}

/** Runs up to the middle, hits it and goes back. */
const lunge = (part: number, turn: number) => (x: number) => [
  { transform: `translateX(${-Math.sign(x) * 6}px)`, offset: 0.2 },
  { transform: `translateX(${x * part}px) rotate(${Math.sign(x) * turn}deg)`, offset: 0.45 },
  {},
];

/** How each helper works, so that everybody sees that it does. */
export const MOVES: Record<MineHelperName, Move> = {
  mole: {
    steps: () => [
      { transform: 'translateY(45%) scale(1.1, 0.6)', offset: 0.3 },
      { transform: 'translateY(-35%) scale(0.9, 1.1)', offset: 0.5 },
      {},
    ],
    shoots: '#b8693b',
  },
  robot: { steps: lunge(0.3, 14) },
  bat: {
    steps: (x, y) => [
      { transform: `translate(${x * 0.2}px, -14px)`, offset: 0.2 },
      { transform: `translate(${x * 0.6}px, ${y * 0.6}px)`, offset: 0.5 },
      {},
    ],
  },
  cart: { steps: lunge(0.45, 0) },
  golem: {
    steps: () => [
      { transform: 'translateY(-55%)', offset: 0.3 },
      { transform: 'scale(1.25, 0.7)', offset: 0.45 },
      {},
    ],
    shoots: '#a39bc0',
  },
  dragon: { steps: lunge(0.12, -12), shoots: '#ff7a7a' },
  ufo: {
    steps: (x) => [{ transform: `translateX(${x * 0.6}px)`, offset: 0.35 }, {}],
    shoots: '#5fd6a0',
  },
};

/** More of them stand there from these numbers on, when they also get twice as fast. */
const MILESTONES = [1, 10, 25, 50, 100];
export const figures = (count: number): number[] =>
  MILESTONES.filter((from) => count >= from).map((_, index) => index);

export const TOOLS: MineTool[] = [
  'fist',
  'shovel',
  'pickaxe',
  'hammer',
  'drill',
  'dynamite',
  'laser',
];

export const PERK_SPRITES: Record<MinePerk['perk'], SpriteName> = {
  strength: 'fist',
  steady: 'drill',
  combo: 'dice',
  fury: 'hammer',
  training: 'mole',
  boiler: 'ember',
  night: 'ghost',
  team: 'robot',
  lookout: 'flag',
  magnet: 'parachute',
  catcher: 'bat',
  crew: 'cart',
  heirloom: 'parachute',
  stargazer: 'star',
  raise: 'coin',
  piggy: 'sack',
  bounty: 'crown',
  partner: 'heart',
};

/** What a skill brings at a level, as in the API. The texts say of what. */
export const PERK_AMOUNTS: Record<MinePerk['perk'], (level: number) => number> = {
  strength: (level) => 2 * level,
  steady: (level) => [0, 4, 6, 8][level],
  combo: (level) => 20 - 2 * level,
  fury: (level) => 10 + 5 * level,
  training: (level) => 20 * level,
  boiler: (level) => 50 + 25 * level,
  night: (level) => 4 + 4 * level,
  team: (level) => 10 + 4 * level,
  lookout: (level) => 15 * level,
  magnet: (level) => 50 * level,
  catcher: (level) => level,
  crew: (level) => 10 + 10 * level,
  heirloom: (level) => 1 + 5 * level,
  stargazer: (level) => level,
  raise: (level) => level,
  piggy: (level) => [24, 36, 48, 72][level],
  bounty: (level) => 100 + 50 * level,
  partner: (level) => level,
};

/** The colours have no picture, they are shown on a name. */
export const REWARD_SPRITES: Partial<Record<MineReward['reward'], SpriteName>> = {
  purse: 'coin',
  pickaxe: 'pickaxe',
  shield: 'shield',
  sack: 'coin',
  laser: 'laser',
  crate: 'coin',
  ufo: 'ufo',
  safe: 'coin',
  hoard: 'coin',
  mint: 'coin',
};

export const rewardName = ({ reward, coins }: MineReward): string =>
  coins > 0
    ? t().mine.coins(formatNumber(coins))
    : t().mine.rewardNames[reward as keyof Messages['mine']['rewardNames']];
