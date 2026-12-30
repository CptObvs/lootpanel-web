import { TestBed } from '@angular/core/testing';
import { type Mine, MineService } from '../../shared/mine.service';
import { MineGame } from './mine-game';

const mine = (values: Partial<Mine> = {}) =>
  ({
    gold: 100,
    per_second: 0,
    hit_power: 2,
    progress: 0,
    hardness: 1000,
    combo: 5,
    critical: 10,
    combo_hits: 3,
    drop_in_seconds: 60,
    ...values,
  }) as Mine;

describe('MineGame', () => {
  let answers: ((mine: Mine) => void)[];
  let sent: number[];

  beforeEach(() => {
    vi.useFakeTimers();
    answers = [];
    sent = [];
    const answer = () => new Promise<Mine>((resolve) => answers.push(resolve));
    const api = {
      dig: (hits: number) => {
        sent.push(hits);
        return answer();
      },
      buyTool: answer,
    };
    TestBed.configureTestingModule({
      providers: [MineGame, { provide: MineService, useValue: api }],
    });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  const reply = async (values?: Partial<Mine>) => {
    answers.shift()!(mine(values));
    await vi.advanceTimersByTimeAsync(0);
  };
  const start = async (values?: Partial<Mine>) => {
    const game = TestBed.inject(MineGame);
    await vi.advanceTimersByTimeAsync(0);
    await reply(values);
    return game;
  };

  it('counts hits at once and reports them together', async () => {
    const game = await start();
    expect(game.hit()).toEqual({ gold: 2, isCritical: false });
    expect(game.hit()).toEqual({ gold: 20, isCritical: true });
    expect(game.gold()).toBe(122);
    expect(game.combo()).toBe(0);
    await vi.advanceTimersByTimeAsync(4_000);
    expect(sent).toEqual([0, 2]);
    // Those during the request count on top of its answer.
    game.hit();
    await reply({ gold: 122, combo_hits: 0 });
    expect(game.gold()).toBe(124);
  });

  it('reports hits before it buys something', async () => {
    const game = await start();
    game.hit();
    const bought = game.act((api) => api.buyTool());
    await vi.advanceTimersByTimeAsync(0);
    expect(sent).toEqual([0, 1]);
    await reply({ gold: 102 });
    await reply({ gold: 7 });
    await bought;
    expect(game.gold()).toBe(7);
    expect(game.isBusy()).toBe(false);
  });

  it('does one thing after the other', async () => {
    const game = await start();
    const done = Promise.all([1, 2].map(() => game.act((api) => api.buyTool())));
    await vi.advanceTimersByTimeAsync(0);
    expect(answers.length).toBe(1);
    await reply({ gold: 50 });
    expect(game.isBusy()).toBe(true);
    await reply({ gold: 9 });
    await done;
    expect(game.gold()).toBe(9);
    expect(game.isBusy()).toBe(false);
  });

  it('lets the helpers work and shows a drop for a while', async () => {
    const game = await start({ per_second: 10, drop_in_seconds: 2 });
    expect(game.hasDrop()).toBe(false);
    await vi.advanceTimersByTimeAsync(3_000);
    expect(game.gold()).toBeCloseTo(130, 0);
    expect(game.hasDrop()).toBe(true);
    await vi.advanceTimersByTimeAsync(12_000);
    expect(game.hasDrop()).toBe(false);
  });
});
