export interface BotRow {
  owner: string;
  name: string;
  instance: { id: string };
}

/** By owner, then name. Nothing that changes on its own, or rows would move under the cursor. */
export const compareBots = (a: BotRow, b: BotRow): number =>
  a.owner.localeCompare(b.owner) ||
  a.name.localeCompare(b.name) ||
  a.instance.id.localeCompare(b.instance.id);
