import type { Point } from './engine';

export const TIP_HOLD_MS = 350;
export const BALL_DRAG_SLOP = 8;
export const TIP_FINE_STEP = .01; // About 0.31mm on a 61.5mm carom ball.

export function clampTip(x: number, y: number): Point {
  const radius = Math.hypot(x, y), scale = radius > .55 ? .55 / radius : 1;
  return { x: x * scale, y: y * scale };
}

export function tipKeyChange(x: number, y: number, key: string, precise = false): Point | null {
  if (key === 'Home') return { x: 0, y: 0 };
  const moves: Record<string, Point> = { ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: 1 }, ArrowDown: { x: 0, y: -1 } };
  const delta = moves[key];
  if (!delta) return null;
  const step = precise ? TIP_FINE_STEP / 2 : TIP_FINE_STEP;
  return clampTip(Math.round((x + delta.x * step) * 1e6) / 1e6, Math.round((y + delta.y * step) * 1e6) / 1e6);
}

/** Screen-relative movement keeps spin directions consistent on rotated tables. */
export function tipFromDrag(start: Point, delta: Point): Point {
  let x = start.x + delta.x / 72, y = start.y - delta.y / 72;
  return clampTip(x, y);
}
