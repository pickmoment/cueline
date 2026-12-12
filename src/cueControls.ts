import { H, W, type Point } from './engine';
export const normalizeCueAngle = (angle: number) => ((angle + 180) % 360 + 360) % 360 - 180;
export function cueAngleFromPoint(cue: Point, point: Point) {
  return normalizeCueAngle(Math.atan2(point.y - cue.y, point.x - cue.x) * 180 / Math.PI);
}
/** Preserve the angular offset where the shaft/handle was grabbed instead of snapping it to its centerline. */
export function cueDragHeading(startHeading: number, startPointerAngle: number, pointerAngle: number) {
  return normalizeCueAngle(startHeading + normalizeCueAngle(pointerAngle - startPointerAngle));
}
export function cuePullPower(startPower: number, startDistance: number, distance: number) {
  return Math.max(5, Math.min(100, Math.round(startPower + (distance - startDistance) / 1.2)));
}
export function cueRoom(cue: Point, dir: Point) {
  const tx = dir.x > 1e-9 ? (W + 43 - cue.x) / dir.x : dir.x < -1e-9 ? (-43 - cue.x) / dir.x : Infinity;
  const ty = dir.y > 1e-9 ? (H + 43 - cue.y) / dir.y : dir.y < -1e-9 ? (-43 - cue.y) / dir.y : Infinity;
  return Math.max(22, Math.min(tx, ty) - 12);
}

/** Screen-space relative drag for an edge pad; does not depend on the cue's room. */
export function cueAssistHeading(startAngle: number, startX: number, currentX: number, fine = false) {
  return normalizeCueAngle(startAngle + (currentX - startX) * (fine ? .1 : .5));
}

/** Stroke uses screen-space vertical travel so rotation and table scale do not change its feel. */
export function cueStrokeBias(startBias: number, startY: number, currentY: number) {
  return Math.max(-100, Math.min(100, Math.round(startBias + startY - currentY)));
}
