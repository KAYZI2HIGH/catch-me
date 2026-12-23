import Phaser from 'phaser';

/**
 * Cosmetic motion for menus and the HUD (DECISIONS 2026-12-23). Tweens only: nothing here
 * decides gameplay, and every entry is over within ENTRY_TOTAL_MS so taps are never kept waiting.
 * With "reduce motion" set on the device, everything becomes a short fade.
 */
const ENTRY_MS = 160;
/** The last object starts this long after the first, top to bottom. */
const ENTRY_STAGGER_MS = 90;
export const ENTRY_TOTAL_MS = ENTRY_MS + ENTRY_STAGGER_MS;
const ENTRY_RISE_PX = 18;
/**
 * Where entries fade from. Not 0: Phaser drops input for anything (or inside anything) at alpha 0,
 * and buttons must take taps from the first frame.
 */
const ENTRY_ALPHA = 0.01;

let reduced: boolean | null = null;

export function prefersReducedMotion(): boolean {
  if (reduced === null) {
    reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return reduced;
}

/** What these helpers move: images, text, shapes and containers all qualify. */
export type Movable = Phaser.GameObjects.GameObject & {
  x: number;
  y: number;
  alpha: number;
  scaleX: number;
  scaleY: number;
  visible: boolean;
  setAlpha(value: number): unknown;
  setScale(x: number, y?: number): unknown;
};

function isMovable(object: Phaser.GameObjects.GameObject): object is Movable {
  return 'alpha' in object && 'y' in object && 'setAlpha' in object;
}

/**
 * Fades and lifts everything in `objects` into place, a cascade from `top` to `bottom`. Objects
 * keep their final place for input from the start, so a quick tap still lands.
 */
export function enterCascade(
  scene: Phaser.Scene,
  objects: readonly Phaser.GameObjects.GameObject[],
  top: number,
  bottom: number,
  rise = ENTRY_RISE_PX,
): void {
  const span = Math.max(1, bottom - top);
  const still = prefersReducedMotion();
  for (const object of objects) {
    // Alpha 0 means another opener (a stamp) is already bringing it in.
    if (!isMovable(object) || !object.visible || object.alpha === 0) continue;
    const alpha = object.alpha;
    const y = object.y;
    const share = Phaser.Math.Clamp((y - top) / span, 0, 1);
    object.setAlpha(ENTRY_ALPHA);
    if (!still) object.y = y + rise;
    scene.tweens.add({
      targets: object,
      alpha,
      y,
      duration: ENTRY_MS,
      delay: still ? 0 : share * ENTRY_STAGGER_MS,
      ease: 'Cubic.easeOut',
    });
  }
}

/** Grows from small with a little overshoot: titles, stamps, ticks. */
export function popIn(scene: Phaser.Scene, target: Movable, delay = 0, from = 0.4): void {
  const scaleX = target.scaleX;
  const scaleY = target.scaleY;
  // Under reduced motion the screen's own fade is enough; a second fade would fight it.
  if (prefersReducedMotion()) return;
  target.setScale(scaleX * from, scaleY * from);
  scene.tweens.add({
    targets: target,
    scaleX,
    scaleY,
    duration: 320,
    delay,
    ease: 'Back.easeOut',
  });
}

/** Slams down from large, like a rubber stamp. */
export function stamp(scene: Phaser.Scene, target: Movable, delay = 0): void {
  const scaleX = target.scaleX;
  const scaleY = target.scaleY;
  target.setAlpha(0);
  const still = prefersReducedMotion();
  if (!still) target.setScale(scaleX * 1.8, scaleY * 1.8);
  scene.tweens.add({
    targets: target,
    alpha: 1,
    scaleX,
    scaleY,
    duration: still ? 120 : 200,
    delay,
    ease: 'Quad.easeIn',
    onComplete: () => {
      if (!still) scene.cameras.main.shake(120, 0.004);
    },
  });
}

/** A slow, endless swell that says "tap me". */
export function breathe(scene: Phaser.Scene, target: Movable, amount = 0.04): void {
  if (prefersReducedMotion()) return;
  scene.tweens.add({
    targets: target,
    scaleX: target.scaleX * (1 + amount),
    scaleY: target.scaleY * (1 + amount),
    duration: 700,
    ease: 'Sine.easeInOut',
    yoyo: true,
    repeat: -1,
  });
}

/** A gentle endless float, for characters standing about. */
export function bob(
  scene: Phaser.Scene,
  target: Movable,
  px = 6,
  ms = 900,
  // Waits for the entry, which also moves y; the bob then starts from the settled place.
  delay = ENTRY_TOTAL_MS,
): void {
  if (prefersReducedMotion()) return;
  scene.tweens.add({
    targets: target,
    y: target.y - px,
    duration: ms,
    delay,
    ease: 'Sine.easeInOut',
    yoyo: true,
    repeat: -1,
  });
}

/** Side to side, for "not now" (too few coins). */
export function shake(scene: Phaser.Scene, target: Movable): void {
  if (prefersReducedMotion()) return;
  const x = target.x;
  scene.tweens.killTweensOf(target);
  target.x = x;
  scene.tweens.add({
    targets: target,
    x: x + 8,
    duration: 45,
    yoyo: true,
    repeat: 3,
    ease: 'Sine.easeInOut',
    onComplete: () => (target.x = x),
  });
}

/** Counts a number up in `label`, ending exactly on `to`. */
export function countUp(
  scene: Phaser.Scene,
  label: Phaser.GameObjects.Text,
  from: number,
  to: number,
  format: (n: number) => string,
  ms = 600,
  delay = 0,
): void {
  if (prefersReducedMotion() || from === to) {
    label.setText(format(to));
    return;
  }
  const counter = { value: from };
  label.setText(format(from));
  scene.tweens.add({
    targets: counter,
    value: to,
    duration: ms,
    delay,
    ease: 'Cubic.easeOut',
    onUpdate: () => label.setText(format(Math.round(counter.value))),
    onComplete: () => label.setText(format(to)),
  });
}

/** Grows a bar from `fromWidth` to its drawn width. */
export function fillBar(
  scene: Phaser.Scene,
  bar: Phaser.GameObjects.Rectangle,
  fromWidth: number,
  delay = 0,
): void {
  const width = bar.width;
  if (prefersReducedMotion() || width === fromWidth) return;
  bar.setSize(fromWidth, bar.height);
  const size = { w: fromWidth };
  scene.tweens.add({
    targets: size,
    w: width,
    duration: 500,
    delay,
    ease: 'Cubic.easeOut',
    onUpdate: () => bar.setSize(size.w, bar.height),
  });
}

/** A quick bump in size, for a number or icon that just changed; `base` is its resting scale. */
export function bump(scene: Phaser.Scene, target: Movable, amount = 0.18, base = 1): void {
  if (prefersReducedMotion()) return;
  scene.tweens.killTweensOf(target);
  target.setScale(base * (1 + amount));
  scene.tweens.add({
    targets: target,
    scaleX: base,
    scaleY: base,
    duration: 180,
    ease: 'Quad.easeOut',
  });
}

/** Now and then the coin turns over and catches the light. */
export function shimmer(scene: Phaser.Scene, target: Movable): void {
  if (prefersReducedMotion()) return;
  scene.tweens.add({
    targets: target,
    scaleX: 0.15 * target.scaleX,
    duration: 140,
    ease: 'Sine.easeIn',
    yoyo: true,
    repeat: -1,
    repeatDelay: 2600,
    delay: 900,
  });
}

/** Turns over like a card, edge first. */
export function flipIn(scene: Phaser.Scene, target: Movable, delay = 0): void {
  if (prefersReducedMotion()) return;
  const scaleX = target.scaleX;
  target.setScale(0, target.scaleY);
  scene.tweens.add({ targets: target, scaleX, duration: 300, delay, ease: 'Back.easeOut' });
}

/** Sends a spare object to `to` in an arc and removes it there. */
export function flyTo(
  scene: Phaser.Scene,
  target: Movable,
  to: { readonly x: number; readonly y: number },
): void {
  if (prefersReducedMotion()) {
    target.destroy();
    return;
  }
  scene.tweens.add({ targets: target, x: to.x, duration: 420, ease: 'Sine.easeIn' });
  scene.tweens.add({
    targets: target,
    y: to.y,
    duration: 420,
    ease: 'Back.easeIn',
    onComplete: () => target.destroy(),
  });
}
