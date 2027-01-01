// Service worker: keeps the app for starts without a connection and shows notifications while it is
// closed. See src/main.ts, src/app/api/connection.ts and src/app/core/push.service.ts.
const CACHE = 'app';
/** Any page of the app. Not "/", because that can be the landing page. */
const APP_PAGE = '/bots';
const WORLDS = [1, 2, 3, 4, 5, 6];
const FILES_WITHOUT_HASH = [
  '/theme.js',
  '/logo.svg',
  ...WORLDS.map((world) => `/mine/world-${world}.svg`),
];
/** As the build names them, in the page and in the files that load others. */
const FILE_NAME = /(?:main|chunk|styles)-[\w-]{8}\.(?:js|css)|media\/[\w-]+\.woff2/g;
/** After this time the kept app is better than waiting. */
const SLOW_MS = 3_000;
const NOT_THE_APP = /^\/(api|legal)\/|^\/de$/;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  // Notifications have to work anyway, and the next start tries again.
  event.waitUntil(keepApp().catch(() => {}));
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== location.origin || NOT_THE_APP.test(pathname)) return;
  event.respondWith(request.mode === 'navigate' ? openPage(event) : openFile(request));
});

const openFile = async (request) => (await caches.match(request)) ?? fetch(request);

/** The server first, so that an old version never stays. */
async function openPage(event) {
  const answer = fetch(event.request);
  const slow = new Promise((_, reject) => setTimeout(reject, SLOW_MS));
  try {
    const page = await Promise.race([answer, slow]);
    if (page.status >= 500) throw new Error();
    event.waitUntil(keepApp().catch(() => {}));
    return page;
  } catch {
    const kept = await caches.match(APP_PAGE);
    if (!kept) return answer;
    // The kept version is about to run and still needs its files.
    event.waitUntil(answer.then(() => keepApp({ keepOld: true })).catch(() => {}));
    return kept;
  }
}

/** Keeps the files of the current version. The page comes last, so that it never lacks one of them. */
async function keepApp({ keepOld = false } = {}) {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES_WITHOUT_HASH);
  const page = await load(APP_PAGE);
  const html = await page.clone().text();
  if ((await (await cache.match(APP_PAGE))?.text()) === html) return;

  const names = new Set(html.match(FILE_NAME));
  // Grows while it runs.
  for (const name of names) {
    const file = (await cache.match(`/${name}`)) ?? (await load(`/${name}`));
    for (const next of (await file.clone().text()).match(FILE_NAME) ?? []) names.add(next);
    await cache.put(`/${name}`, file);
  }
  await cache.put(APP_PAGE, page);

  if (keepOld) return;
  const needed = new Set([
    APP_PAGE,
    ...FILES_WITHOUT_HASH,
    ...[...names].map((name) => `/${name}`),
  ]);
  for (const request of await cache.keys()) {
    if (!needed.has(new URL(request.url).pathname)) await cache.delete(request);
  }
}

async function load(path) {
  const answer = await fetch(path);
  // For a file that is gone the server sends the page.
  const isPage = answer.headers.get('Content-Type')?.startsWith('text/html');
  if (!answer.ok || isPage !== (path === APP_PAGE)) throw new Error(`No ${path}`);
  return answer;
}

self.addEventListener('push', (event) => {
  const { text, path } = event.data.json();
  event.waitUntil(
    self.registration.showNotification('LootPanel', {
      body: text,
      icon: 'icon-192.png',
      badge: 'icon-badge.png',
      data: path,
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = event.notification.data ?? '/bots';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
      // Not the documentation of the API.
      const open = windows.find(({ url }) => !new URL(url).pathname.startsWith('/api/'));
      if (!open) return self.clients.openWindow(path);
      // The app changes the page itself, so that nothing is lost.
      open.postMessage({ path });
      return open.focus();
    }),
  );
});
