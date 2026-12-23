import { TestBed } from '@angular/core/testing';
import { lastingResource } from '../../shared/lasting-resource';
import { ServerService } from '../../shared/server.service';
import { ToastService } from '../../shared/toast.service';
import { UpdatesService } from '../../shared/updates.service';
import { ServerChecks } from './server-checks';

describe('ServerChecks', () => {
  afterEach(() => vi.useRealTimers());

  it('keeps asking for the updates after a failed poll', async () => {
    vi.useFakeTimers();
    const answers = [
      { checking: true, checked_at: 'today' },
      new Error('502'),
      { checking: false, checked_at: 'today' },
    ];
    const loader = vi.fn(async () => {
      const answer = answers.shift();
      if (answer instanceof Error) throw answer;
      return answer;
    });
    TestBed.configureTestingModule({
      providers: [
        ServerChecks,
        { provide: ToastService, useValue: {} },
        { provide: ServerService, useValue: { runChecks: async () => [] } },
        {
          provide: UpdatesService,
          useFactory: () => ({ updates: lastingResource({ loader }) }),
        },
      ],
    });
    const checks = TestBed.inject(ServerChecks);
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(100);
    expect(checks.searchingUpdates()).toBe(true);
    for (let seconds = 0; seconds < 10; seconds++) {
      TestBed.tick();
      await vi.advanceTimersByTimeAsync(1_000);
    }
    expect(loader).toHaveBeenCalledTimes(3);
    expect(checks.searchingUpdates()).toBe(false);
  });
});
