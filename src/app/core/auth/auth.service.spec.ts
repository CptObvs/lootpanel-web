import { TestBed } from '@angular/core/testing';
import { api } from '../../api/client';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  afterEach(() => vi.restoreAllMocks());

  const answer = (status: number) =>
    vi
      .spyOn(api, 'GET')
      .mockResolvedValue({ error: {}, response: new Response(null, { status }) } as never);

  it('only takes a token for invalid if the server says so', async () => {
    const auth = TestBed.inject(AuthService);
    answer(502);
    expect(await auth.validateToken()).toBe(true);
    vi.spyOn(api, 'GET').mockRejectedValue(new TypeError('offline'));
    expect(await auth.validateToken()).toBe(true);
    answer(401);
    expect(await auth.validateToken()).toBe(false);
  });
});
