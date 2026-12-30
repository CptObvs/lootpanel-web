# LootPanel – Weboberfläche

Für Menschen und Agents, die hier weiterarbeiten. Das Backend [lootpanel](https://github.com/CptObvs/lootpanel) gehört dazu und passt nur in derselben Version. Hinweise zum Server stehen in dessen `AGENTS.md`.

## Befehle

```bash
npm ci
npm start               # Backend auf http://127.0.0.1:8000, anderes mit API_URL=https://…
npm test                # beobachtet Änderungen, einmalig: npx ng test --watch=false
npm run build
npm run format
```

Vor jedem Commit müssen Tests, Build und `npm run format:check` durchlaufen.

Commits auf Englisch nach [Conventional Commits](https://www.conventionalcommits.org), zum Beispiel `feat: add store filter`.

## Regeln

- Angular mit Signals: `input()`, `computed()`, `linkedSignal()`, `resource`, Signal Forms, `@if`/`@for`. Kein `ngOnInit`, kein `NgModule`, keine RxJS-Subjects, wo ein Signal reicht.
- `src/app/api/schema.d.ts` ist erzeugt. Nach API-Änderungen `openapi.json` vom Backend übernehmen und `npm run gen-api` ausführen.
- Jeder Text steht in `i18n/en.ts` und `i18n/de.ts`. Kurz und verständlich, deutsch mit „du“. Texte vom Server werden unter `server` übersetzt.
- Was sich zwischen den Bot-Arten unterscheidet, steht in `miner-types.ts`, nicht in den Seiten.
- Grenzwerte in Formularen müssen zu denen im Backend passen.
- Daten von Bots mit `lastingResource` und `pollWhileVisible` laden, siehe `results.ts`.

## Design

- Farben nur aus `src/styles.css`, immer für hell und dunkel. Gold ist für die eine nächste Aktion, Lila für alles, was man bedient oder ausgewählt hat, Grün, Orange und Rot nur für Status. Zahlen und Diagramme bleiben neutral.
- Vorhandene Klassen nutzen: `panel`, `report`, `segments`, `stats`, `data-table`, `tag`, `field`, `button`, `menu`, `tabs`.
- Eine Komponente mit Abstand nach außen braucht `host: { class: 'block' }`.
- Jede Seite bei 390 und 1440 Pixeln prüfen, hell und dunkel. Tabellen werden auf dem Handy zu Listen (`data-label`).
- Pixel-Grafiken stehen in `sprites.ts`. Die Pixel-Schrift gibt es nur im Logo und bei der großen Zahl eines Bots.
- An und aus ist ein Bot nur über `PowerSwitch`. Was er gerade macht, steht als Text daneben.
- Tiefe gibt es nur an drei Stellen: Tasten zum Drücken, Schalter in ihrer Rille und der Bildschirm eines Bots (`screen`, `stage`).
- Effekte (`effects.ts`) laufen einmal, nur nach einem echten Ereignis, bewegen nur `transform` und achten auf `prefers-reduced-motion`.
