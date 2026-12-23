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
export type LoginState = components['schemas']['LoginState'];
export type FreeGames = components['schemas']['FreeGamesResponse'];

export type BotPage = '/twitch' | '/games-claimer';
type BotType = keyof Messages['bots'];
export type Tint = 'gold' | 'violet' | 'mint' | 'sky';

interface BotTypeStyle {
  /** Page that lists the bots of this type. */
  page: BotPage;
  homepage: string | null;
  sprite: SpriteName;
  /** Colour of the picture's frame, one of the tint-* classes in styles.css. */
  tint: Tint;
  /** It collects the channel points of streamers. */
  hasStreamers?: boolean;
  hasDrops?: boolean;
  /** The user can choose the games on Kick. */
  hasKickGames?: boolean;
  /** The user logs in to several stores, one after the other, with the help of a page of its own. */
  hasStoreLogins?: boolean;
}

/** What differs between the types besides their texts, which are in the dictionaries. */
const BOT_TYPES: Record<BotType, BotTypeStyle> = {
  TwitchPointsMiner: {
    page: '/twitch',
    homepage: 'https://github.com/mpforce1/Twitch-Channel-Points-Miner',
    sprite: 'coin',
    tint: 'gold',
    hasStreamers: true,
  },
  TwitchDropsMiner: {
    page: '/twitch',
    homepage: 'https://github.com/rangermix/TwitchDropsMiner',
    sprite: 'parachute',
    tint: 'violet',
    hasDrops: true,
  },
  KickDropsMiner: {
    page: '/twitch',
    homepage: 'https://github.com/jamezrin/lurkloot',
    sprite: 'kickParachute',
    tint: 'mint',
    hasDrops: true,
    hasKickGames: true,
  },
  GamesClaimer: {
    page: '/games-claimer',
    homepage: 'https://github.com/P-Adamiec/Free-Games-Claimer-Remaster',
    sprite: 'handheld',
    tint: 'mint',
    hasStoreLogins: true,
  },
};

export interface BotTypeInfo extends BotTypeStyle {
  label: string;
  /** What the bot does for the user, in one sentence. */
  description: string;
  /** What the user has to do after the first start. */
  firstSteps: string[];
  /** Text of the button that opens the bot's own web UI, if it has one. */
  uiLabel: string;
  /** What to know about that UI, also after the first steps. */
  uiHint: string;
  /** This version of LootPanel does not know the type, so its bots can only be deleted. */
  removed?: boolean;
}

const isBotType = (type: string): type is BotType => Object.hasOwn(BOT_TYPES, type);

export function botTypeInfo(type: string): BotTypeInfo {
  if (isBotType(type)) return { ...BOT_TYPES[type], ...t().bots[type] };
  return {
    label: type,
    page: '/twitch',
    homepage: null,
    sprite: 'ghost',
    tint: 'violet',
    description: '',
    firstSteps: [],
    uiLabel: '',
    uiHint: '',
    removed: true,
  };
}

export const typesOf = (page: BotPage): string[] =>
  Object.entries(BOT_TYPES)
    .filter(([, style]) => style.page === page)
    .map(([type]) => type);

export const MAX_NAME_LENGTH = 40;

export const instanceName = ({ name, twitch_username, miner_type }: Instance): string =>
  name || twitch_username || botTypeInfo(miner_type).label;
