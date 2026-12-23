import { t } from './i18n/i18n';

const TWITCH_NAME = /^\w{1,25}$/;
const CHANNEL_LINK = /^(https?:\/\/)?((www|m)\.)?twitch\.tv\/([^/?#]*).*$/i;

/** The name in what the user has typed or pasted, which can also be a link or a mention. */
export const toTwitchName = (text: string): string =>
  text.trim().replace(CHANNEL_LINK, '$4').replace(/^@/, '');

export const isTwitchName = (name: string): boolean => TWITCH_NAME.test(name);

/** Read several names or links, separated by commas or spaces. */
export const parseTwitchNames = (text: string): string[] =>
  text
    .split(/[\s,;]+/)
    .map(toTwitchName)
    .filter(Boolean);

/** The list with the new names. Twitch does not tell upper and lower case apart. */
export function addTwitchNames(names: string[], added: string[]): string[] {
  const all = new Map<string, string>();
  for (const name of [...names, ...added]) {
    if (!all.has(name.toLowerCase())) all.set(name.toLowerCase(), name);
  }
  return [...all.values()];
}

/** Error message for the first name that cannot exist on Twitch, if any. */
export function invalidTwitchName(names: string[]): string {
  const invalid = names.find((name) => !isTwitchName(name));
  return invalid ? t().twitch.invalidName(invalid) : '';
}
