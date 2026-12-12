import type { Point } from './engine';
import { normalizeCueAngle } from './cueControls';
import type { ShotSettings } from './simulation';

export type ShotDragAxis = 'aim' | 'power';
type Start = Point & { power: number; angle: number };
const DRAG_SLOP = 6;
const fineDelta = (distance: number) => Math.sign(distance) * Math.max(0, Math.abs(distance) - DRAG_SLOP);

/** Lock the screen-space axis after tap jitter; keep that choice until release. */
export function shotButtonDrag(start: Start, current: Point, axis: ShotDragAxis | null): { axis: ShotDragAxis | null; change: Partial<ShotSettings> | null } {
  const dx = current.x - start.x, dy = current.y - start.y;
  if (!axis && Math.hypot(dx, dy) < DRAG_SLOP) return { axis: null, change: null };
  const nextAxis = axis ?? (Math.abs(dx) > Math.abs(dy) ? 'aim' : 'power');
  return {
    axis: nextAxis,
    change: nextAxis === 'aim'
      ? { aimMode: 'free', cueAngle: Math.round(normalizeCueAngle(start.angle + fineDelta(dx) * .1) * 10) / 10 }
      : { power: Math.max(5, Math.min(100, Math.round(start.power - fineDelta(dy) / 8))) },
  };
}
