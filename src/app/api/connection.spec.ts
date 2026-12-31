import { api } from './client';
import { isOffline } from './connection';

describe('isOffline', () => {
  const answerWith = async (answer: () => Promise<Response>) => {
    await api.GET('/auth/me', { baseUrl: 'http://panel.test', fetch: answer }).catch(() => {});
    return isOffline();
  };

  it('follows the latest request', async () => {
    const cancelled = new DOMException('', 'AbortError');
    expect(await answerWith(() => Promise.reject(cancelled))).toBe(false);
    expect(await answerWith(() => Promise.reject(new TypeError()))).toBe(true);
    // An error of the server is an answer, too.
    expect(await answerWith(async () => new Response('{}', { status: 502 }))).toBe(false);
  });
});
