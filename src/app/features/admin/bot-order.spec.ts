import { compareBots } from './bot-order';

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
