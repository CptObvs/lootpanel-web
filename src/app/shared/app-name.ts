import { version } from '../../../package.json';

/** Name shown in the UI. The start page's title is in index.html. */
export const APP_NAME = 'LootPanel';

/** Same as the backend's, as both only fit together. */
export const APP_VERSION = version;
export const RELEASE_URL = `https://github.com/CptObvs/lootpanel/releases/tag/v${version}`;
