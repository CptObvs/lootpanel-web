import type { MineHelperName, MinePerk, MineTool } from '../../shared/mine.service';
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
  night: 'ghost',
  magnet: 'parachute',
};
