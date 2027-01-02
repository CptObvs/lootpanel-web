import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { InstancesService, type ServerUpdate } from '../../shared/instances.service';
import { type Mine, MineService } from '../../shared/mine.service';
import { connectionFound, connectionLost } from '../../api/connection';
import { MineGame } from './mine-game';

const mine = (values: Partial<Mine> = {}) =>
  ({
    gold: 100,
    per_second: 0,
    hit_power: 2,
    progress: 0,
    depth: 1,
    relics: [],
    targets: [
      { hardness: 1000, gold: 500, boss: false },
      { hardness: 2000, gold: 900, boss: true },
    ],
    steam: { hits: 0, most: 50, gold: 0, in_seconds: 0 },
    perks: [],
    shared: {},
    combo: 5,
    critical: 10,
    combo_hits: 3,
    drop_in_seconds: 60,
    ...values,
  }) as Mine;

describe('MineGame', () => {
  let answers: ((mine: Mine | Promise<Mine>) => void)[];
  let sent: number[];
  let events: Subject<ServerUpdate>;

  const configure = () => {
    events = new Subject();
    const answer = () => new Promise<Mine>((resolve) => answers.push((answer) => resolve(answer)));
    const api = {
      dig: (hits: number) => {
        sent.push(hits);
        return answer();
      },
      buyTool: answer,
    };
    TestBed.configureTestingModule({
      providers: [
        MineGame,
        { provide: MineService, useValue: api },
        { provide: InstancesService, useValue: { events$: events } },
        { provide: AuthService, useValue: { currentUser: () => ({ id: 'u1' }) } },
      ],
    });
  };

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    answers = [];
    sent = [];
    configure();
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    connectionFound();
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

  it('follows what others dig in the shared shaft', async () => {
    const game = await start({
      shared: { layer: 2, metres: 5, goal: 50, own: 3 } as Mine['shared'],
    });
    const dug = { username: 'fee', dug: 4, layer: 2, metres: 9, goal: 50 };
    events.next({ type: 'shaft', shaft: { ...dug, user_id: 'u1' } });
    expect(game.news()).toEqual([]);
    events.next({ type: 'shaft', shaft: { ...dug, user_id: 'u2' } });
    expect(game.news()).toHaveLength(1);
    expect(game.state()?.shared).toMatchObject({ metres: 9, own: 3 });
    events.next({ type: 'shaft', shaft: { ...dug, user_id: 'u2', layer: 3, metres: 0 } });
    expect(game.state()?.shared).toMatchObject({ layer: 3, own: 0 });
  });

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

  it('breaks things before the server knows', async () => {
    const game = await start({ progress: 999, combo_hits: 0 });
    game.hit();
    expect(game.depth()).toBe(2);
    expect(game.gold()).toBe(602);
    expect(game.progress()).toBeCloseTo(1 / 2000);
    // The last known one resists until the server tells what comes next.
    for (let hit = 0; hit < 2_000; hit++) game.hit();
    expect(game.depth()).toBe(2);
    expect(game.progress()).toBe(1);
  });

  it('lets the helpers join in while there is steam', async () => {
    const game = await start({ steam: { hits: 2, most: 50, gold: 30, in_seconds: 90 } });
    expect(game.hit()).toEqual({ gold: 32, isCritical: false });
    expect(game.hit()).toEqual({ gold: 50, isCritical: true });
    expect(game.steam()).toBe(0);
    expect(game.hit()).toEqual({ gold: 2, isCritical: false });
    expect(game.gold()).toBe(184);
    await vi.advanceTimersByTimeAsync(3_000);
    expect(game.steamIn()).toBe(87);
  });

  it('goes on without a connection and reports the hits later', async () => {
    await start({ per_second: 1 });
    TestBed.inject(MineGame).hit();
    dispatchEvent(new Event('pagehide'));
    const saved = localStorage.getItem('mine')!;
    TestBed.resetTestingModule();
    // The closed game reports its hits.
    await vi.advanceTimersByTimeAsync(0);
    localStorage.setItem('mine', saved);
    configure();
    answers = [];
    sent = [];
    await vi.advanceTimersByTimeAsync(5_000);

    const game = TestBed.inject(MineGame);
    expect(game.gold()).toBeCloseTo(107, 0);
    await vi.advanceTimersByTimeAsync(0);
    connectionLost();
    answers.shift()!(Promise.reject(new Error('unreachable')));
    await vi.advanceTimersByTimeAsync(0);
    expect(game.isOffline()).toBe(true);
    expect(game.error()).toBe('');
    game.hit();
    connectionFound();
    await vi.advanceTimersByTimeAsync(0);
    expect(sent).toEqual([1, 2]);
    await reply({ gold: 111 });
    expect(game.isOffline()).toBe(false);
    expect(game.gold()).toBe(111);
  });

  it('shows errors of the server', async () => {
    const game = TestBed.inject(MineGame);
    await vi.advanceTimersByTimeAsync(0);
    answers.shift()!(Promise.reject(new Error('Broken')));
    await vi.advanceTimersByTimeAsync(0);
    expect(game.error()).toBe('Broken');
    expect(game.isOffline()).toBe(false);
  });
});
