# <img src="public/logo.svg" width="32" alt=""> LootPanel Web

_The web app of [LootPanel](https://github.com/CptObvs/lootpanel), a self-hosted panel for bots that claim Twitch points, drops and store giveaways. To use it, follow the [installation](https://github.com/CptObvs/lootpanel#install)._

Die Weboberfläche von **[LootPanel](https://github.com/CptObvs/lootpanel)**: Angular mit Signals und Tailwind, auf Deutsch und Englisch, hell und dunkel, auch fürs Handy.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/bots-dark.webp">
  <img src="docs/media/bots-light.webp" alt="Übersicht der Bots">
</picture>

**Du willst LootPanel nur benutzen?** Dann brauchst du dieses Repo nicht. Die [Installation](https://github.com/CptObvs/lootpanel/blob/main/README.de.md#installation) bringt die Weboberfläche mit.

## Loslegen

Zuerst das [Backend mit dem Profil `local`](https://github.com/CptObvs/lootpanel/blob/main/docs/entwicklung.md) starten, dann:

```bash
npm ci
npm start                                      # Backend auf http://127.0.0.1:8000
API_URL=https://miner.example.com npm start    # anderes Backend
```

| Befehl            | Zweck                                                 |
| ----------------- | ----------------------------------------------------- |
| `npm test`        | Unit-Tests                                            |
| `npm run build`   | Produktions-Build                                     |
| `npm run format`  | Code formatieren                                      |
| `npm run gen-api` | `src/app/api/schema.d.ts` aus `openapi.json` erzeugen |

Nach API-Änderungen `openapi.json` vom Backend (`/api/openapi.json`) übernehmen und `gen-api` ausführen.

Regeln für Code und Design stehen in [AGENTS.md](AGENTS.md).

<details>
<summary>Aufbau des Codes</summary>

- `src/app/api` – generierte Typen, HTTP-Client, Fehlerbehandlung (`request`), Server-Sent Events (`eventStream$`)
- `src/app/shared` – Services und wiederverwendete Komponenten
- `src/app/shared/instance-list.ts` – Zustand und Aktionen der Instanz-Seiten, live aktualisiert über `/api/events`
- `src/app/shared/console` – Live-Konsole mit Farben, Filter und automatischer Neuverbindung
- `src/app/shared/lasting-resource.ts` – `resource`, die ihren Wert behält, wenn erneutes Laden fehlschlägt
- `src/app/shared/miner-types.ts` – alles, was sich zwischen den Bot-Arten unterscheidet
- `src/app/shared/i18n` – alle Texte. Eine neue Sprache ist eine Datei wie `de.ts` und ein Eintrag in `i18n.ts`; fehlende Texte meldet der Compiler
- `src/app/shared/results.ts` – Punkte, Drops und Spiele der Bots, jede Minute aktualisiert
- `src/app/shared/game-selection.ts` – Filter und Sortierung der Spiele
- `src/app/shared/components/bar-chart.ts` – Balkendiagramm über Zeit
- `src/app/shared/theme.ts` und `src/styles.css` – hell und dunkel, jede Farbe steht als `light-dark(hell, dunkel)`
- `src/app/shared/sprites.ts` – die Pixel-Grafiken, ein Zeichen je Pixel; `public/logo.svg` ist die Truhe daraus
- `src/app/shared/instance-status.ts` – Aussehen der Status
- `src/app/shared/app-name.ts` – angezeigter Name der App (zusätzlich der Titel in `src/index.html`)
- `src/app/layout/navigation.ts` – Einträge der Navigation (links, auf dem Handy unten)
- `src/app/features` – Seiten: `bots`, `instance-detail`, `store-login`, `admin`, `settings`, `auth`

</details>

<details>
<summary>Docker-Container</summary>

Der Container enthält [Caddy](https://caddyserver.com): Er liefert die App aus, leitet `/api` ans Backend weiter und holt bei gesetzter Domain selbst ein HTTPS-Zertifikat.

| Variable          | Standard         | Bedeutung                                                   |
| ----------------- | ---------------- | ----------------------------------------------------------- |
| `SITE_ADDRESS`    | `:80`            | Domain (`miner.example.com`) oder Port (`:8080`)            |
| `BOT_UI_PORT`     | `0`              | Öffentlicher Port nur für die Oberflächen der Bots          |
| `API_ADDRESS`     | `127.0.0.1:8000` | Adresse des Backends                                        |
| `TRUSTED_PROXIES` | leer             | Adressen weiterer Webserver davor, mit Leerzeichen getrennt |

Die App erwartet die API immer unter `/api` auf derselben Domain.

</details>
