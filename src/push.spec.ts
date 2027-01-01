// @ts-expect-error Its text, not a module
import source from '../public/push.js' with { loader: 'text' };

const ORIGIN = 'https://panel.test';
type Listener = (event: unknown) => void;

describe('push.js', () => {
  /** What the server has. Null without a connection. */
  let server: Record<string, string> | null;
  let cache: Map<string, Response>;
  let listeners: Record<string, Listener>;

  const pathOf = (request: string | { url: string }) =>
    new URL(typeof request === 'string' ? request : request.url, ORIGIN).pathname;

  const download = async (request: string | { url: string }) => {
    if (!server) throw new TypeError('offline');
    const path = pathOf(request);
    const file = server[path];
    // Like the Caddyfile: every unknown address is the page.
    const headers = { 'Content-Type': file !== undefined ? 'text/javascript' : 'text/html' };
    return new Response(file ?? server['page'], { headers });
  };

  const release = (version: string) => ({
    page: `<script src="main-${version}.js"></script>`,
    '/theme.js': '',
    '/logo.svg': '',
    [`/main-${version}.js`]: `import("./chunk-${version}.js")`,
    [`/chunk-${version}.js`]: '',
  });

  async function dispatch(type: string, event: object = {}): Promise<Response | undefined> {
    const work: Promise<unknown>[] = [];
    let answer: Promise<Response> | undefined;
    listeners[type]({
      ...event,
      waitUntil: (promise: Promise<unknown>) => work.push(promise),
      respondWith: (promise: Promise<Response>) => (answer = promise),
    });
    const response = await answer;
    await Promise.all(work);
    return response;
  }

  const get = (path: string, mode = 'no-cors') =>
    dispatch('fetch', { request: { method: 'GET', mode, url: ORIGIN + path } });

  beforeEach(async () => {
    cache = new Map();
    listeners = {};
    const match = async (request: string) => cache.get(pathOf(request))?.clone();
    const store = {
      match,
      put: async (path: string, response: Response) => void cache.set(path, response),
      addAll: async (paths: string[]) => {
        for (const path of paths) cache.set(path, await download(path));
      },
      keys: async () => [...cache.keys()].map((path) => ({ url: ORIGIN + path })),
      delete: async (request: { url: string }) => cache.delete(pathOf(request)),
    };
    const scope = {
      addEventListener: (type: string, listener: Listener) => (listeners[type] = listener),
      skipWaiting: () => {},
    };
    new Function('self', 'caches', 'fetch', 'location', source)(
      scope,
      { match, open: async () => store },
      download,
      { origin: ORIGIN },
    );
    server = release('AAAAAAAA');
    await dispatch('install');
  });

  it('starts without a connection, with all files', async () => {
    server = null;
    expect(await (await get('/community/mine', 'navigate'))!.text()).toContain('main-AAAAAAAA.js');
    expect((await get('/chunk-AAAAAAAA.js'))!.ok).toBe(true);
    expect(await get('/api/instances')).toBeUndefined();
  });

  it('shows a new version at once and drops the old one', async () => {
    server = release('BBBBBBBB');
    expect(await (await get('/bots', 'navigate'))!.text()).toContain('main-BBBBBBBB.js');
    expect([...cache.keys()].sort()).toEqual(
      [
        '/bots',
        '/chunk-BBBBBBBB.js',
        '/logo.svg',
        '/main-BBBBBBBB.js',
        ...[1, 2, 3, 4, 5, 6].map((world) => `/mine/world-${world}.svg`),
        '/theme.js',
      ].sort(),
    );
  });

  it('stays with the old version until the new one is complete', async () => {
    const { [`/chunk-BBBBBBBB.js`]: _missing, ...incomplete } = release('BBBBBBBB');
    server = incomplete as unknown as Record<string, string>;
    await get('/bots', 'navigate');
    server = null;
    expect(await (await get('/', 'navigate'))!.text()).toContain('main-AAAAAAAA.js');
    expect((await get('/chunk-AAAAAAAA.js'))!.ok).toBe(true);
  });
});
