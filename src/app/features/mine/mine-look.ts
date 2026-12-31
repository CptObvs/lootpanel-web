import type { MineHelperName, MinePerk, MineReward, MineTool } from '../../shared/mine.service';
import type { SpriteName } from '../../shared/sprites';

/** Every few chests the mine looks different. */
const CHESTS_PER_LAYER = 5;
const LAYERS = [
  { tint: 'oklch(0.67 0.19 295)', chest: 0 },
  { tint: 'oklch(0.78 0.13 160)', chest: 95 },
  { tint: 'oklch(0.74 0.12 245)', chest: 185 },
  { tint: 'oklch(0.7 0.17 25)', chest: 325 },
  { tint: 'oklch(0.84 0.16 85)', chest: 25 },
  { tint: 'oklch(0.7 0.17 340)', chest: 280 },
] as const;

export const layerOf = (depth: number) =>
  LAYERS[Math.floor((depth - 1) / CHESTS_PER_LAYER) % LAYERS.length];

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
  /** From its place to the chest, which is x and y pixels away. */
  steps: (x: number, y: number) => Keyframe[];
  /** Colour of what flies over to the chest. */
  shoots?: string;
}

/** Runs up to the chest, hits it and goes back. */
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
  combo: 'dice',
  fury: 'hammer',
  heirloom: 'shovel',
  training: 'mole',
  night: 'ghost',
  bargain: 'nugget',
  magnet: 'parachute',
  lookout: 'bat',
  treasure: 'chest',
  stargazer: 'star',
  team: 'robot',
  partner: 'heart',
};

/** What a skill brings at a level, as in the API. The texts say of what. */
export const PERK_AMOUNTS: Record<MinePerk['perk'], (level: number) => number> = {
  strength: (level) => 2 * level,
  combo: (level) => 20 - 2 * level,
  fury: (level) => 10 + 5 * level,
  heirloom: (level) => level,
  training: (level) => 10 * level,
  night: (level) => 4 + 4 * level,
  bargain: (level) => Math.round(100 * (1 - 0.97 ** level)),
  magnet: (level) => 50 * level,
  lookout: (level) => 15 * level,
  treasure: (level) => 30 * level,
  stargazer: (level) => level,
  team: (level) => 10 + 2 * level,
  partner: (level) => level,
};

/** The colours have no picture, they are shown on a name. */
export const REWARD_SPRITES: Partial<Record<MineReward['reward'], SpriteName>> = {
  purse: 'coin',
  pickaxe: 'pickaxe',
  shield: 'shield',
  sack: 'coin',
  laser: 'laser',
  ufo: 'ufo',
};
