/** A run of text with the same style. */
export interface Segment {
  text: string;
  color?: string;
  bold?: boolean;
  dim?: boolean;
}

// Tailwind's 400 shades, readable on the dark console background
const COLORS = [
  '#6b7280',
  '#f87171',
  '#4ade80',
  '#facc15',
  '#60a5fa',
  '#c084fc',
  '#22d3ee',
  '#d1d5db',
];
const BRIGHT_COLORS = [
  '#9ca3af',
  '#fca5a5',
  '#86efac',
  '#fde047',
  '#93c5fd',
  '#d8b4fe',
  '#67e8f9',
  '#f9fafb',
];

const COLOR_CODE = /\x1b\[([0-9;]*)m/g;

/** Color 0-255 of the extended palette: 16 basic colors, a 6x6x6 cube, 24 grays. */
function paletteColor(index: number): string {
  if (index < 8) return COLORS[index];
  if (index < 16) return BRIGHT_COLORS[index - 8];
  if (index >= 232) {
    const gray = (index - 232) * 10 + 8;
    return `rgb(${gray}, ${gray}, ${gray})`;
  }
  const level = (value: number) => (value === 0 ? 0 : value * 40 + 55);
  const cube = index - 16;
  return `rgb(${level(Math.floor(cube / 36))}, ${level(Math.floor(cube / 6) % 6)}, ${level(cube % 6)})`;
}

function applyCodes(style: Omit<Segment, 'text'>, codes: number[]): Omit<Segment, 'text'> {
  let next = { ...style };
  for (let i = 0; i < codes.length; i++) {
    const code = codes[i];
    if (code === 0) next = {};
    else if (code === 1) next.bold = true;
    else if (code === 2) next.dim = true;
    else if (code === 22) next.bold = next.dim = undefined;
    else if (code >= 30 && code <= 37) next.color = COLORS[code - 30];
    else if (code >= 90 && code <= 97) next.color = BRIGHT_COLORS[code - 90];
    else if (code === 39) next.color = undefined;
    else if (code === 38 || code === 48) {
      // 38;5;n and 38;2;r;g;b set the text color, 48;… the background, which is ignored.
      const [mode, ...values] = codes.slice(i + 1);
      const color =
        mode === 5 ? paletteColor(values[0] ?? 7) : `rgb(${values.slice(0, 3).join(', ')})`;
      if (code === 38) next.color = color;
      i += mode === 5 ? 2 : 4;
    }
  }
  return next;
}

/** Split a console line at its color codes. */
export function parseAnsi(line: string): Segment[] {
  const segments: Segment[] = [];
  let style: Omit<Segment, 'text'> = {};
  let position = 0;
  const push = (end: number) => {
    if (end > position) segments.push({ text: line.slice(position, end), ...style });
  };
  for (const match of line.matchAll(COLOR_CODE)) {
    push(match.index);
    style = applyCodes(style, match[1].split(';').map(Number));
    position = match.index + match[0].length;
  }
  push(line.length);
  return segments;
}
