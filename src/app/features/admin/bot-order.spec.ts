import { compareBots, groupByOwner } from './bot-order';

const bot = (id: string, owner: string, name: string, memory = 0) => ({
  instance: { id, status: memory ? 'running' : 'stopped' },
  owner,
  name,
  usage: { memory_bytes: memory },
});

describe('compareBots', () => {
  it('sorts by owner, then name, then id, whatever the bots use', () => {
    const bots = [
      bot('4', 'bob', 'Alpha', 900),
      bot('3', 'anna', 'Drops', 500),
      bot('2', 'anna', 'Drops'),
      bot('1', 'anna', 'Claimer', 100),
    ];
    const ids = () => bots.sort(compareBots).map(({ instance }) => instance.id);
    expect(ids()).toEqual(['1', '2', '3', '4']);
    bots.reverse();
    bots.forEach((entry, index) => (entry.usage.memory_bytes = index));
    expect(ids()).toEqual(['1', '2', '3', '4']);
  });
});

describe('groupByOwner', () => {
  const bot = (user_id: string, more: object = {}, memory_bytes?: number) => ({
    owner: `name of ${user_id}`,
    instance: {
      user_id,
      status: 'stopped' as const,
      waits_for_drops: false,
      retry_at: null,
      last_error: null,
      crashing: false,
      ...more,
    },
    usage: memory_bytes ? { cpu_percent: 1, memory_bytes } : undefined,
  });

  it('adds up the bots of each user', () => {
    const groups = groupByOwner([
      bot('a', { status: 'running' }, 100),
      bot('a', { status: 'running' }, 50),
      bot('a', { last_error: 'Oops' }),
      bot('b', { waits_for_drops: true }),
    ]);
    expect(
      groups.map(({ owner, bots, active, problems, memory }) => [
        owner,
        bots.length,
        active,
        problems,
        memory,
      ]),
    ).toEqual([
      ['name of a', 3, 2, 1, 150],
      ['name of b', 1, 1, 0, 0],
    ]);
  });
});
