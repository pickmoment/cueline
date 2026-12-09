import type { Point } from './engine';

export const TIP_HOLD_MS = 350;
export const BALL_DRAG_SLOP = 8;

/** Screen-relative movement keeps spin directions consistent on rotated tables. */
export function tipFromDrag(start: Point, delta: Point): Point {
  let x = start.x + delta.x / 72, y = start.y - delta.y / 72;
  const radius = Math.hypot(x, y);
  if (radius > .55) { x *= .55 / radius; y *= .55 / radius; }
  return { x, y };
}
