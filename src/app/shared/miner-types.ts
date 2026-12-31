import type { components } from '../api/schema';
import { type Messages, t } from './i18n/i18n';
import type { SpriteName } from './sprites';

export type Instance = components['schemas']['InstanceResponse'];
export type InstanceCreate = components['schemas']['CreateInstanceRequest'];
export type InstanceUpdate = components['schemas']['UpdateInstanceRequest'];
export type GameStore = components['schemas']['GameStore'];
export type FreeGame = components['schemas']['FreeGame'];
export type StreamerPoints = components['schemas']['StreamerPoints'];
export type PointsSettings = components['schemas']['PointsSettings'];
export type ClaimSettings = components['schemas']['ClaimSettings'];
/** A game with the bot that found it. */
export type FoundGame = FreeGame & { instance_id: string };
export type KickLogin = components['schemas']['KickLogin'];
export type SteamSettings = components['schemas']['SteamSettings'];
export type KickSettings = components['schemas']['KickSettings'];
export type SteamGame = components['schemas']['SteamGame'];
export type LoginState = components['schemas']['LoginState'];
export type FreeGames = components['schemas']['FreeGamesResponse'];

type BotType = keyof Messages['bots'];
export type Tint = 'gold' | 'violet' | 'mint' | 'sky' | 'twitch' | 'kick' | 'steam';
/** Where the bots collect something. */
export type Platform = keyof Messages['platforms'];

interface BotTypeStyle {
  platform: Platform;
  homepage: string | null;
  /** Its picture next to other bots of the same platform, and everywhere if the platform has no logo. */
  sprite: SpriteName;
  /** Colour of the picture's frame, one of the tint-* classes in styles.css. */
  tint: Tint;
  /** It collects the channel points of streamers. */
  hasStreamers?: boolean;
  /** Pictures of what it collects. */
  collects: SpriteName[];
  hasDrops?: boolean;
  /** The user can choose the games on Kick. */
  hasKickGames?: boolean;
  /** It collects trading cards on Steam. */
  hasSteamCards?: boolean;
  /** The user logs in to several stores, one after the other, with the help of a page of its own. */
  hasStoreLogins?: boolean;
}

/** What differs between the types besides their texts, which are in the dictionaries. */
const BOT_TYPES: Record<BotType, BotTypeStyle> = {
  TwitchPointsMiner: {
    homepage: 'https://github.com/mpforce1/Twitch-Channel-Points-Miner',
    platform: 'twitch',
    sprite: 'points',
    tint: 'twitch',
    hasStreamers: true,
    hasDrops: true,
    collects: ['points', 'parachute'],
  },
  TwitchDropsMiner: {
    homepage: 'https://github.com/rangermix/TwitchDropsMiner',
    platform: 'twitch',
    sprite: 'parachute',
    tint: 'twitch',
    hasDrops: true,
    collects: ['parachute'],
  },
  KickDropsMiner: {
    homepage: 'https://github.com/jamezrin/lurkloot',
    platform: 'kick',
    sprite: 'parachute',
    tint: 'kick',
    hasDrops: true,
    hasKickGames: true,
    collects: ['parachute'],
  },
  GamesClaimer: {
    homepage: 'https://github.com/P-Adamiec/Free-Games-Claimer-Remaster',
    platform: 'games',
    sprite: 'handheld',
    tint: 'sky',
    hasStoreLogins: true,
    collects: ['handheld'],
  },
  SteamCardFarmer: {
    homepage: 'https://github.com/JustArchiNET/ArchiSteamFarm',
    platform: 'steam',
    sprite: 'cards',
    tint: 'steam',
    hasSteamCards: true,
    collects: ['cards'],
  },
};

export interface BotTypeInfo extends BotTypeStyle {
  label: string;
  /** What it does in a few words, to choose one. */
  kind: string;
  /** The same in one sentence. */
  description: string;
  /** What the user has to do after the first start. */
  firstSteps: string[];
  /** Text of the button that opens the bot's own web UI, if it has one. */
  uiLabel: string;
  /** This version of LootPanel does not know the type, so its bots can only be deleted. */
  removed?: boolean;
}

const isBotType = (type: string): type is BotType => Object.hasOwn(BOT_TYPES, type);

export function botTypeInfo(type: string): BotTypeInfo {
  if (isBotType(type)) return { ...BOT_TYPES[type], ...t().bots[type] };
  return {
    label: type,
    homepage: null,
    platform: 'games',
    sprite: 'ghost',
    tint: 'violet',
    collects: [],
    kind: '',
    description: '',
    firstSteps: [],
    uiLabel: '',
    removed: true,
  };
}

export const BOT_TYPE_NAMES: string[] = Object.keys(BOT_TYPES);
export const PLATFORMS: Platform[] = ['twitch', 'kick', 'games', 'steam'];

/** The first one is what most users want. */
export const typesOf = (platform: Platform): string[] =>
  BOT_TYPE_NAMES.filter((type) => botTypeInfo(type).platform === platform);

export const MAX_NAME_LENGTH = 40;

export const instanceName = ({ name, twitch_username, miner_type }: Instance): string =>
  name || twitch_username || botTypeInfo(miner_type).label;
