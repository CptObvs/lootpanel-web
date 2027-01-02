import { storedChoice } from '../../shared/stored-choice';

/** Frequency in hertz, start and length in seconds. */
type Note = [frequency: number, start: number, length: number];

const VOLUME = 0.05;
const MELODIES = {
  chip: [
    [1_400, 0, 0.03],
    [2_100, 0.03, 0.05],
  ],
  card: [[320, 0, 0.04]],
  win: [
    [523, 0, 0.1],
    [659, 0.09, 0.1],
    [784, 0.18, 0.1],
    [1_047, 0.27, 0.25],
  ],
  bigWin: [
    [523, 0, 0.1],
    [659, 0.09, 0.1],
    [784, 0.18, 0.1],
    [1_047, 0.27, 0.12],
    [784, 0.39, 0.1],
    [1_047, 0.48, 0.12],
    [1_319, 0.6, 0.12],
    [1_568, 0.72, 0.45],
  ],
  lose: [[196, 0, 0.14]],
  xp: [
    [880, 0, 0.05],
    [1_175, 0.05, 0.05],
    [1_568, 0.1, 0.09],
  ],
  levelUp: [
    [392, 0, 0.1],
    [523, 0.1, 0.1],
    [659, 0.2, 0.1],
    [784, 0.3, 0.18],
    [659, 0.48, 0.08],
    [784, 0.56, 0.5],
  ],
} satisfies Record<string, Note[]>;

export const sounds = storedChoice('casino-sounds', ['on', 'off'], 'on');

let context: AudioContext | undefined;

function play(notes: Note[]): void {
  // Before the first click, browsers would keep the sounds and play them all at once later.
  if (sounds.value() === 'off' || !navigator.userActivation?.hasBeenActive) return;
  context ??= new AudioContext();
  for (const [frequency, start, length] of notes) {
    const from = context.currentTime + start;
    const oscillator = new OscillatorNode(context, { type: 'square', frequency });
    const volume = new GainNode(context, { gain: VOLUME });
    volume.gain.setValueAtTime(VOLUME, from);
    volume.gain.exponentialRampToValueAtTime(0.0001, from + length);
    oscillator.connect(volume).connect(context.destination);
    oscillator.start(from);
    oscillator.stop(from + length);
  }
}

export const playSound = (name: keyof typeof MELODIES): void => play(MELODIES[name]);

/** One tick for each time. The last ones get deeper, as the strip slows down. */
export function playWheel(seconds: number[]): void {
  play(
    seconds.map((second, index) => {
      const left = seconds.length - 1 - index;
      return [Math.min(900, 700 + 40 * left), second, 0.02];
    }),
  );
}
