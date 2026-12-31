# <img src="public/logo.svg" width="32" alt=""> LootPanel Web

The web app of **[LootPanel](https://github.com/CptObvs/lootpanel)**, a self-hosted panel for bots that claim Twitch points, drops and store giveaways. Built with Angular and Tailwind, in English and German, light and dark, and installable on phones.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/bots-dark.webp">
  <img src="docs/media/bots-light.webp" alt="Overview of the bots">
</picture>

**Just want to use LootPanel?** You do not need this repository. The [installation](https://github.com/CptObvs/lootpanel#install) includes the web app.

## Develop

Start the [backend](https://github.com/CptObvs/lootpanel/blob/main/docs/development.md#run-it) with the profile `local`, then:

```bash
npm ci
npm start      # http://localhost:4200, login admin/admin
```

To use another backend, run `API_URL=https://panel.example.com npm start`.

More commands, the structure and the rules for code and design are in [AGENTS.md](AGENTS.md).

## Container

The image contains [Caddy](https://caddyserver.com), which serves the app, forwards `/api` to the backend and gets HTTPS certificates. The `compose.yaml` of the backend sets these variables:

| Variable          | Default          | Meaning                                                         |
| ----------------- | ---------------- | --------------------------------------------------------------- |
| `SITE_ADDRESS`    | `:80`            | Domain (`panel.example.com`) or port (`:8080`)                  |
| `BOT_UI_PORT`     | `0`              | Public port that is only for the web pages of the bots          |
| `API_ADDRESS`     | `127.0.0.1:8000` | Address of the backend                                          |
| `TRUSTED_PROXIES` | empty            | Addresses of other web servers in front, with spaces in between |
| `PUBLIC_URL`      | empty            | Address of the panel, turns on the public landing page          |
