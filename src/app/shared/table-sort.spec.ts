import { TableSort } from './table-sort';

describe('TableSort', () => {
  const rows = [
    { name: 'bot 10', size: 5 },
    { name: 'Älpler', size: null },
    { name: 'bot 9', size: 80 },
  ];

  it('sorts, reverses and goes back to the original order', () => {
    const sort = new TableSort<(typeof rows)[number]>({
      name: ({ name }) => name,
      size: ({ size }) => size,
    });
    const names = () => sort.apply(rows).map(({ name }) => name);
    expect(names()).toEqual(['bot 10', 'Älpler', 'bot 9']);
    sort.toggle('name', true);
    expect(names()).toEqual(['Älpler', 'bot 9', 'bot 10']);
    expect(sort.direction('name')).toBe('ascending');
    sort.toggle('name', true);
    expect(names()).toEqual(['bot 10', 'bot 9', 'Älpler']);
    sort.toggle('name', true);
    expect(names()).toEqual(['bot 10', 'Älpler', 'bot 9']);

    // Unknown values stay at the end in both directions.
    sort.toggle('size', false);
    expect(names()).toEqual(['bot 9', 'bot 10', 'Älpler']);
    sort.toggle('size', false);
    expect(names()).toEqual(['bot 10', 'bot 9', 'Älpler']);
    expect(sort.direction('name')).toBeNull();
  });
});
