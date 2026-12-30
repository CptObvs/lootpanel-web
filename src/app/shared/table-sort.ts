import { signal } from '@angular/core';
import { locale } from './i18n/i18n';

/** Unknown values are null. They stay at the end. */
type SortValue = string | number | null | undefined;

/** The order of a table that its user can change, see SortHeader. Without a choice the rows stay as they are. */
export class TableSort<Row, Column extends string = string> {
  private readonly choice = signal<{ column: Column; descending: boolean } | null>(null);

  constructor(private readonly values: Record<Column, (row: Row) => SortValue>) {}

  /** Texts start with A, numbers and times with the largest. The next clicks reverse it and end it. */
  toggle(column: Column, isText: boolean): void {
    const choice = this.choice();
    if (choice?.column !== column) this.choice.set({ column, descending: !isText });
    else if (choice.descending === !isText) this.choice.set({ column, descending: isText });
    else this.choice.set(null);
  }

  direction(column: Column): 'ascending' | 'descending' | null {
    const choice = this.choice();
    if (choice?.column !== column) return null;
    return choice.descending ? 'descending' : 'ascending';
  }

  /** What the user has chosen. */
  column(): Column | undefined {
    return this.choice()?.column;
  }

  apply(rows: Row[]): Row[] {
    const choice = this.choice();
    if (!choice) return rows;
    const value = this.values[choice.column];
    const sign = choice.descending ? -1 : 1;
    return [...rows].sort((a, b) => {
      const [first, second] = [value(a) ?? null, value(b) ?? null];
      if (first === null || second === null) return +(first === null) - +(second === null);
      return sign * compare(first, second);
    });
  }
}

const compare = (a: string | number, b: string | number): number =>
  typeof a === 'number' && typeof b === 'number'
    ? a - b
    : String(a).localeCompare(String(b), locale(), { numeric: true });

/** For a TableSort. */
export const timeOf = (iso: string | null | undefined): number | null =>
  iso ? Date.parse(iso) : null;
