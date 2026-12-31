# LootPanel – web app

For people and agents who work on this code. It only fits together with the backend [lootpanel](https://github.com/CptObvs/lootpanel) in the same version. Its `AGENTS.md` also has the release steps and notes on the server, its `docs/decisions.md` the decisions for both.

## Commands

```bash
npm ci
npm start               # backend at http://127.0.0.1:8000, another one with API_URL=https://…
npm test                # watches for changes, once: npx ng test --watch=false
npm run build
npm run format
npm run gen-api         # src/app/api/schema.d.ts from openapi.json
node scripts/icons.mjs  # draws the icons of the installed app
```

Tests, build and `npm run format:check` have to pass before every commit.

Commits and docs are written in English. Commits follow [Conventional Commits](https://www.conventionalcommits.org), for example `feat: add store filter`.

## Structure

In `src/app`:

| Where                     | What                                                                                                  |
| ------------------------- | ----------------------------------------------------------------------------------------------------- |
| `api`                     | Generated types, HTTP client, errors (`request`), live events (`eventStream$`), offline (`isOffline`) |
| `features`                | The pages                                                                                             |
| `layout`                  | Frame of all pages, entries of the navigation                                                         |
| `shared`                  | Services, `components`, `console`                                                                     |
| `shared/i18n`             | All texts. A new language is a file like `de.ts` and an entry in `i18n.ts`                            |
| `shared/miner-types.ts`   | What differs between the kinds of bots                                                                |
| `shared/instance-list.ts` | State and actions of the bots, updated live                                                           |
| `shared/shared-round.ts`  | Base of the shared roulette and blackjack rounds                                                      |
| `shared/sprites.ts`       | Pixel art, one character per pixel                                                                    |

Outside of it: `public/push.js` is the service worker for notifications and starts without a connection, `public/landing` the public landing page.

## Rules

- Angular with signals: `input()`, `computed()`, `linkedSignal()`, `resource`, Signal Forms, `@if`/`@for`. No `ngOnInit`, no `NgModule`, no RxJS subjects where a signal is enough.
- Never edit `src/app/api/schema.d.ts`. After changes of the API, copy `openapi.json` from the backend (`/api/openapi.json`) and run `npm run gen-api`.
- Every text is in `i18n/en.ts` and `i18n/de.ts`: short, easy to understand, in German with “du”. Texts of the server are translated under `server`.
- What differs between the kinds of bots belongs into `miner-types.ts`, not into the pages.
- Limits in forms have to match those of the backend.
- Load data of bots with `lastingResource` and `pollWhileVisible`, see `results.ts`.

## Design

- Colours only from `src/styles.css`, always for light and dark. Gold is for the one next action, purple for everything that can be used or is selected, green, orange and red only for states. Numbers and charts stay neutral.
- Use the existing classes: `panel`, `report`, `segments`, `stats`, `data-table`, `tag`, `field`, `button`, `menu`, `tabs`.
- A component with a margin needs `host: { class: 'block' }`.
- Check every page at 390 and 1440 pixels, light and dark. Tables become lists on phones (`data-label`).
- The pixel font is for the logo, a few titles and the games, never for numbers that have to be read.
- A bot is only turned on and off with `PowerSwitch`. What it is doing stands next to it as text.
- Channel points, coins and gold have different pictures: `points`, `coin` and `nugget`.
- Depth is only in three places: keys to press, switches in their groove and the screen of a bot (`screen`, `stage`).
- Effects (`effects.ts`) run once, only after a real event, only move `transform` and respect `prefers-reduced-motion`.
