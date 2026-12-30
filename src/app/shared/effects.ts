const PIECES = 12;
const COLORS = ['#ffc93c', '#fff8e7', '#a77bff', '#5fd6a0'];

/** Pixels fly out of an element, once. Only for something that has really happened. */
export function burst(origin: Element | undefined): void {
  // Tests have no animations.
  if (!origin?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
