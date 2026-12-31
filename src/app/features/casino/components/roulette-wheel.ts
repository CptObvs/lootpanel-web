import { Component, ElementRef, input, viewChild } from '@angular/core';
import { canAnimate } from '../../../shared/effects';
import { angleOf, colorOf, LANDS_AT, spinAt, WHEEL } from '../roulette';
import { playWheel } from '../sounds';

const SPIN_MS = 4_600;
/** Enough for a straight line between two of them to look round. */
const STEPS = 90;
/** From its pocket out to the edge, then down again with some hops. In heights of the ball. */
const BALL_PATH: Keyframe[] = [
  { transform: 'translateY(420%)', easing: 'ease-out' },
  { transform: 'translateY(0)', offset: 0.05 },
  { transform: 'translateY(0)', offset: 0.54, easing: 'ease-in' },
  { transform: 'translateY(390%)', offset: 0.64, easing: 'ease-out' },
  { transform: 'translateY(180%)', offset: 0.68, easing: 'ease-in' },
  { transform: 'translateY(410%)', offset: 0.73, easing: 'ease-out' },
  { transform: 'translateY(320%)', offset: 0.76, easing: 'ease-in' },
  { transform: 'translateY(420%)', offset: 0.79 },
  { transform: 'translateY(420%)' },
];

const RIM = 91;
const HUB = 50;
/** A point of a circle around the middle, by its angle from the top. */
function point(radius: number, degrees: number): string {
  const angle = (degrees * Math.PI) / 180;
  return `${(radius * Math.sin(angle)).toFixed(2)} ${(-radius * Math.cos(angle)).toFixed(2)}`;
}
const HALF = 180 / WHEEL.length;
const POCKET = `M${point(HUB, -HALF)} L${point(RIM, -HALF)} A${RIM} ${RIM} 0 0 1 ${point(RIM, HALF)} L${point(HUB, HALF)} A${HUB} ${HUB} 0 0 0 ${point(HUB, -HALF)}Z`;

/** The wheel from above. Only its upper part is visible, where the ball ends. */
@Component({
  selector: 'app-roulette-wheel',
  host: { class: '@container block', 'aria-hidden': 'true' },
  template: `
    <div class="wheel">
      <svg class="wheel-layer" viewBox="-100 -100 200 200">
        <circle r="100" fill="#4a2c22" />
        <circle r="98" fill="#8a5636" />
        <circle r="96" fill="#6d4129" />
        <circle [attr.r]="rim + 1" fill="#c9a35c" />
      </svg>
      <svg
        #rotor
        class="wheel-layer will-change-transform"
        viewBox="-100 -100 200 200"
        [style.transform]="'rotate(' + angleOf(number()) + 'deg)'"
      >
        @for (item of numbers; track item) {
          <g [attr.transform]="'rotate(' + -angleOf(item) + ')'">
            <path [attr.d]="pocket" [attr.class]="'wheel-' + colorOf(item)" />
            <text y="-81.5">{{ item }}</text>
          </g>
        }
        <circle r="77.5" fill="none" stroke="#c9a35c" stroke-width="0.6" />
        <circle r="50" fill="#c9a35c" />
        <circle r="49" fill="#6d4129" />
        @for (spoke of spokes; track spoke) {
          <path d="M-1.5 0V-48H1.5V0Z" fill="#8a5636" [attr.transform]="'rotate(' + spoke + ')'" />
        }
      </svg>
      <div #arm class="wheel-arm"><i #ball class="wheel-ball"></i></div>
    </div>
  `,
})
export class RouletteWheel {
  protected readonly numbers = WHEEL;
  protected readonly spokes = Array.from({ length: 12 }, (_, index) => index * 30);
  protected readonly pocket = POCKET;
  protected readonly rim = RIM;
  protected readonly angleOf = angleOf;
  protected readonly colorOf = colorOf;
  /** The one at the top, where the ball lies. */
  readonly number = input.required<number>();
  private readonly rotor = viewChild.required<ElementRef<Element>>('rotor');
  private readonly arm = viewChild.required<ElementRef<Element>>('arm');
  private readonly ball = viewChild.required<ElementRef<Element>>('ball');

  /** Runs until the ball lies still. Set the number afterwards. */
  async spin(to: number, isAudible: boolean): Promise<void> {
    const rotor = this.rotor().nativeElement;
    if (!canAnimate(rotor)) return;
    if (isAudible) playWheel((SPIN_MS / 1_000) * LANDS_AT);
    const from = this.number();
    const steps = Array.from({ length: STEPS + 1 }, (_, step) => spinAt(step / STEPS, from, to));
    const turn = (angle: number) => ({ transform: `rotate(${angle}deg)` });
    const animations = [
      rotor.animate(
        steps.map(({ wheel }) => turn(wheel)),
        SPIN_MS,
      ),
      this.arm().nativeElement.animate(
        steps.map(({ ball }) => turn(ball)),
        SPIN_MS,
      ),
      this.ball().nativeElement.animate(BALL_PATH, SPIN_MS),
    ];
    // Rejects when the user leaves the page meanwhile.
    await Promise.all(animations.map(({ finished }) => finished)).catch(() => undefined);
  }
}
