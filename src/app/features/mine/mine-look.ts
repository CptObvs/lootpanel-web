import type {
  MineGoal,
  MineHelper,
  MineHelperName,
  MinePerk,
  MineRelic,
  MineReward,
  MineTool,
} from '../../shared/mine.service';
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

/** The hired ones, those between them, and the next one. The others are a surprise. */
export function visibleHelpers(helpers: MineHelper[]): MineHelper[] {
  // Some kinds may be missing in between, because not all of them come along to a new mine.
  const last = helpers.map(({ count }) => count > 0).lastIndexOf(true);
  return helpers.slice(0, last + 2);
}

/** How many levels a talent has, and what each of them brings, as in the API. The texts say of what. */
export const TALENT_LEVELS = 5;
export const TALENT_AMOUNTS: Record<MineHelperName, number> = {
  mole: 10,
  robot: 1,
  bat: 30,
  cart: 2,
  golem: 50,
  dragon: 1,
  ufo: 1,
};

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
  /** How often, in milliseconds. */
  every: number;
  /** How long it takes, in milliseconds. */
  takes: number;
  /** When it hits, as a part of that time. */
  hits: number;
  /** The ground shakes. */
  isHeavy?: boolean;
  /** From its place to the middle, which is x and y pixels away. */
  steps: (x: number, y: number) => Keyframe[];
  /** Colour of what flies over to the middle. */
  shoots?: string;
}

/** How each helper works, so that everybody sees what it does. */
export const MOVES: Record<MineHelperName, Move> = {
  // Digs a tunnel, comes up right at the thing and goes back the same way.
  mole: {
    every: 2_300,
    takes: 1_300,
    hits: 0.45,
    steps: (x) => [
      { transform: 'translateY(80%) scale(1, 0.3)', opacity: 1, offset: 0.16 },
      { transform: 'translateY(80%) scale(1, 0.3)', opacity: 0, offset: 0.17 },
      { transform: `translate(${x * 0.55}px, 80%) scale(1, 0.3)`, opacity: 0, offset: 0.34 },
      { transform: `translate(${x * 0.55}px, 80%) scale(1, 0.3)`, opacity: 1, offset: 0.35 },
      { transform: `translate(${x * 0.55}px, -45%) scale(0.9, 1.15)`, offset: 0.48 },
      { transform: `translate(${x * 0.55}px, 0)`, offset: 0.6 },
      { transform: `translate(${x * 0.55}px, 80%) scale(1, 0.3)`, opacity: 1, offset: 0.74 },
      { transform: 'translateY(80%) scale(1, 0.3)', opacity: 0, offset: 0.75 },
      { transform: 'translateY(80%) scale(1, 0.3)', opacity: 1, offset: 0.88 },
      {},
    ],
    shoots: '#b8693b',
  },
  // Walks up and hits three times.
  robot: {
    every: 1_700,
    takes: 1_000,
    hits: 0.4,
    steps: (x) => {
      const at = `translateX(${x * 0.35}px)`;
      const turn = Math.sign(x) * 20;
      return [
        { transform: at, offset: 0.25 },
        { transform: `${at} rotate(${turn}deg)`, offset: 0.38 },
        { transform: `${at} rotate(${-turn / 2}deg)`, offset: 0.47 },
        { transform: `${at} rotate(${turn}deg)`, offset: 0.56 },
        { transform: `${at} rotate(${-turn / 2}deg)`, offset: 0.65 },
        { transform: `${at} rotate(${turn}deg)`, offset: 0.74 },
        {},
      ];
    },
  },
  // Swoops over the thing and flies back in a circle.
  bat: {
    every: 1_900,
    takes: 1_200,
    hits: 0.4,
    steps: (x, y) => [
      { transform: `translate(${x * 0.3}px, -22px) rotate(-10deg)`, offset: 0.18 },
      { transform: `translate(${x * 0.95}px, ${y * 0.7}px) rotate(18deg)`, offset: 0.42 },
      { transform: `translate(${x * 1.5}px, ${y * 0.1}px) rotate(-14deg)`, offset: 0.62 },
      { transform: `translate(${x * 0.8}px, -30px)`, offset: 0.82 },
      {},
    ],
  },
  // Rolls up, is loaded, brings the gold out of the picture and comes back empty.
  cart: {
    every: 3_200,
    takes: 1_900,
    hits: 0.24,
    steps: (x) => [
      { transform: `translateX(${x * 0.5}px)`, offset: 0.22 },
      { transform: `translateX(${x * 0.5}px) rotate(-7deg)`, offset: 0.3 },
      { transform: `translateX(${x * 0.5}px) rotate(4deg)`, offset: 0.38 },
      { transform: `translateX(${x * 0.5}px)`, offset: 0.46 },
      { transform: `translateX(${-x * 0.6}px)`, offset: 0.76 },
      { transform: `translateX(${-x * 0.6}px)`, offset: 0.86 },
      {},
    ],
  },
  // Jumps and lands so hard that the mine shakes.
  golem: {
    every: 2_900,
    takes: 1_100,
    hits: 0.52,
    isHeavy: true,
    steps: (x) => [
      { transform: 'scale(1.15, 0.8)', offset: 0.16 },
      { transform: `translate(${x * 0.25}px, -95%) scale(0.92, 1.12)`, offset: 0.38 },
      { transform: `translate(${x * 0.35}px, 0) scale(1.3, 0.65)`, offset: 0.52 },
      { transform: `translate(${x * 0.35}px, 0)`, offset: 0.66 },
      {},
    ],
    shoots: '#a39bc0',
  },
  // Takes a breath, then there is fire.
  dragon: {
    every: 2_600,
    takes: 1_200,
    hits: 0.4,
    steps: (x) => [
      { transform: `translate(${-x * 0.08}px, -14px) scale(1.08)`, offset: 0.24 },
      { transform: `translate(${x * 0.14}px, 4px) rotate(${-Math.sign(x) * 14}deg)`, offset: 0.4 },
      { transform: `translate(${x * 0.1}px, 0) rotate(${-Math.sign(x) * 8}deg)`, offset: 0.55 },
      { transform: `translate(${x * 0.14}px, 4px) rotate(${-Math.sign(x) * 14}deg)`, offset: 0.7 },
      {},
    ],
    shoots: '#ff7a7a',
  },
  // Stops above the thing and pulls the gold out with its beam.
  ufo: {
    every: 3_500,
    takes: 1_900,
    hits: 0.4,
    steps: (x) => [
      { transform: `translate(${x}px, -4px) rotate(${Math.sign(x) * 8}deg)`, offset: 0.24 },
      { transform: `translate(${x}px, 0)`, offset: 0.32 },
      { transform: `translate(${x}px, 0)`, offset: 0.7 },
      { transform: `translate(${x * 0.5}px, -10px) rotate(${-Math.sign(x) * 8}deg)`, offset: 0.85 },
      {},
    ],
  },
};

/** At how many of a kind they get twice as fast, as in the API. Behind them, every 50. */
const SPEED_UPS = [0, 10, 25, 50, 100];

/** How far it is from the last of these steps to the next one, from 0 to 1. */
export function shareOfMilestone(count: number, next: number): number {
  const last = SPEED_UPS[SPEED_UPS.indexOf(next) - 1] ?? next - 50;
  return (count - last) / (next - last);
}

/** Every further helper of a kind costs so many times as much, as in the API. */
const PRICE_GROWTH = 1.15;
/** What the API takes at once. */
const MAX_AT_ONCE = 1_000;

/** How many helpers the gold is enough for, at least one, and what they cost together. */
export function mostFor(price: number, gold: number): { count: number; price: number } {
  const enough = Math.floor(
    Math.log1p((gold * (PRICE_GROWTH - 1)) / price) / Math.log(PRICE_GROWTH) + 1e-9,
  );
  const count = Math.min(MAX_AT_ONCE, Math.max(1, enough));
  return { count, price: (price * (PRICE_GROWTH ** count - 1)) / (PRICE_GROWTH - 1) };
}

/** What a rank looks like. After the last colour they start again. */
const RANK_COLORS = ['#e0962b', '#d9d3ea', '#ffc93c', '#5fd6a0', '#74b9ff', '#a77bff', '#ff7a7a'];
export const rankColor = (rank: number): string | null =>
  rank > 0 ? RANK_COLORS[(rank - 1) % RANK_COLORS.length] : null;

/** What a level of a relic brings, as in the API. The texts say of what. */
export const RELIC_AMOUNTS: Record<MineRelic['relic'], number> = {
  amulet: 10,
  fossil: 10,
  gem: 10,
  feather: 10,
  skull: 1,
  hourglass: 2,
};

export const GOAL_SPRITES: Record<MineGoal['goal'], SpriteName> = {
  opened: 'stone',
  bosses: 'crown',
  hits: 'fist',
  drops: 'parachute',
  mines: 'cart',
  depth: 'flag',
  learned: 'mole',
};

/** How much of the way to the next step is done, from 0 to 1. */
export const shareOfGoal = ({ reached, needed }: MineGoal): number =>
  needed === null ? 0 : Math.min(1, reached / needed);

/** The one that is closest, undefined after the last one. */
export const nextGoal = (goals: MineGoal[]): MineGoal | undefined =>
  goals
    .filter(({ needed }) => needed !== null)
    .sort((one, other) => shareOfGoal(other) - shareOfGoal(one))[0];

/** Which of them brings the most for its gold. */
export const bestBuy = (helpers: MineHelper[]): MineHelperName | undefined =>
  [...helpers].sort((a, b) => b.gain / b.price - a.gain / a.price)[0]?.helper;

/** The picture of a world, drawn on 160 x 90 pixels. */
export const sceneOf = (world: number): string => `/mine/world-${world + 1}.svg`;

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
  trove: 'coin',
  palace: 'coin',
  legend: 'coin',
};

export const rewardName = ({ reward, coins }: MineReward): string =>
  coins > 0
    ? t().mine.coins(formatNumber(coins))
    : t().mine.rewardNames[reward as keyof Messages['mine']['rewardNames']];
