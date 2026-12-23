export type ConsoleFilter =
  'all' | 'points' | 'drops' | 'games' | 'prediction' | 'warnings' | 'errors';
type Category = Exclude<ConsoleFilter, 'all'>;

const PATTERNS: Record<Category, RegExp> = {
  errors:
    /❌|\b(ERROR|CRITICAL)\b|Exception|Traceback|^\s+File "|^\s+at .+:\d+:\d+|^\w*Error\b[:\s]/,
  warnings: /⚠|\bWARN(ING)?\b/,
  prediction: /EventPrediction|🔧|🍀|📊|⏰/u,
  points: /🚀/u,
  drops: /🎁|\bdrop/iu,
  games: /\bclaimed\b|\bfree games?\b|\bcurrent free\b/i,
};

const LINE_CLASSES: Record<Category, string> = {
  errors: 'text-bad',
  warnings: 'text-warn',
  prediction: 'text-accent',
  points: 'text-good',
  drops: 'text-blue-300',
  games: 'text-good',
};

export const CONSOLE_FILTERS: ConsoleFilter[] = [
  'all',
  'points',
  'drops',
  'games',
  'prediction',
  'warnings',
  'errors',
];

export function matchesFilter(text: string, filter: ConsoleFilter): boolean {
  return filter === 'all' || PATTERNS[filter].test(text);
}

/** Text color for lines without colors of their own. */
export function lineClass(text: string): string {
  const category = (Object.keys(PATTERNS) as Category[]).find((key) => PATTERNS[key].test(text));
  return category ? LINE_CLASSES[category] : 'text-ink';
}
