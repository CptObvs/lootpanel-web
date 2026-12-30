import { type SpriteName, spritePaths } from './sprites';

const PIECES = 12;
const COLORS = ['#ffc93c', '#fff8e7', '#a77bff', '#5fd6a0'];

/** Tests have no animations, and some users do not want any. */
export const canAnimate = (element: Element): boolean =>
  !!element.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Pixels fly out of an element, once. Only for something that has really happened. */
export function burst(origin: Element | undefined): void {
  if (!origin || !canAnimate(origin)) return;
  const { left, top, width, height } = origin.getBoundingClientRect();
  for (let piece = 0; piece < PIECES; piece++) {
    const angle = (piece / PIECES) * 2 * Math.PI;
    const distance = width * (0.7 + 0.25 * (piece % 3));
    const [x, y] = [Math.cos(angle) * distance, Math.sin(angle) * distance];
    const pixel = document.createElement('i');
    pixel.setAttribute('aria-hidden', 'true');
    Object.assign(pixel.style, {
      position: 'fixed',
      zIndex: '50',
      pointerEvents: 'none',
      left: `${left + width / 2}px`,
      top: `${top + height / 2}px`,
      width: '4px',
      height: '4px',
      background: COLORS[piece % COLORS.length],
    });
    document.body.append(pixel);
    // Only the transform moves, which costs the browser no layout.
    pixel.animate(
      [
        { transform: 'none' },
        { transform: `translate(${x}px, ${y}px)`, offset: 0.6 },
        { transform: `translate(${x * 1.15}px, ${y + height / 2}px) scale(0)` },
      ],
      { duration: 700, easing: 'steps(12)' },
    ).onfinish = () => pixel.remove();
  }
}

/** Puts something on the page that moves and vanishes again. It never gets in the way of a click. */
function show(element: HTMLElement, x: number, y: number): HTMLElement {
  element.setAttribute('aria-hidden', 'true');
  Object.assign(element.style, {
    position: 'fixed',
    zIndex: '50',
    pointerEvents: 'none',
    left: `${x}px`,
    top: `${y}px`,
  });
  document.body.append(element);
  return element;
}

/** A number rises from a point of the window. */
export function floatText(text: string, x: number, y: number, isBig: boolean): void {
  if (!canAnimate(document.body)) return;
  const label = document.createElement('span');
  label.textContent = text;
  label.className = isBig ? 'float-text float-text-big' : 'float-text';
  // Several in a row must stay readable.
  const drift = (Math.random() - 0.5) * 48;
  show(label, x, y).animate(
    [
      { transform: 'translate(-50%, -50%) scale(0.6)' },
      { transform: `translate(calc(-50% + ${drift / 3}px), -110%) scale(1.1)`, offset: 0.15 },
      { transform: `translate(calc(-50% + ${drift}px), -260%)`, opacity: 1, offset: 0.7 },
      { transform: `translate(calc(-50% + ${drift}px), -320%)`, opacity: 0 },
    ],
    { duration: isBig ? 1_100 : 750, easing: 'ease-out' },
  ).onfinish = () => label.remove();
}

/** A picture flies from one element into another one, which jumps a little. */
export function flyTo(sprite: SpriteName, from: Element, to: Element): void {
  if (!canAnimate(from)) return;
  const start = from.getBoundingClientRect();
  const end = to.getBoundingClientRect();
  const picture = document.createElement('span');
  const paths = spritePaths(sprite).map(({ color, path }) => `<path fill="${color}" d="${path}"/>`);
  picture.innerHTML = `<svg width="32" height="32" viewBox="0 0 16 16" shape-rendering="crispEdges">${paths.join('')}</svg>`;
  const [x, y] = [start.left + start.width / 2 - 16, start.top];
  const [dx, dy] = [end.left - x, end.top - y];
  show(picture, x, y).animate(
    [
      { transform: 'translateY(0) scale(0.5)' },
      { transform: 'translateY(-48px) scale(1.4)', offset: 0.3 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.6)` },
    ],
    { duration: 800, easing: 'ease-in' },
  ).onfinish = () => {
    picture.remove();
    to.animate([{ transform: 'scale(1.25)' }, { transform: 'none' }], {
      duration: 200,
      easing: 'steps(4)',
    });
  };
}
