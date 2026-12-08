import { H, R, W, type Ball, type Point } from './engine';
import { aimedThickness, shotDirection, type ShotSettings, type ShotSimulation } from './simulation';
export type Sight = { kind: 'ball'; point: Point; ball: Ball; thickness: number; side: -1 | 1; predicted: boolean; short: boolean } | { kind: 'cushion'; point: Point; wall: ShotSettings['cushionWall']; railPoint: number; contactPoint: number; predicted: boolean; short: boolean };
const wallLabels = { top: '위', bottom: '아래', left: '왼쪽', right: '오른쪽' };
export const sightWallLabel = (wall: ShotSettings['cushionWall']) => wallLabels[wall];
function cushionSight(point: Point, rail: Point, wall: ShotSettings['cushionWall'], predicted: boolean, short: boolean): Sight {
  const horizontal = wall === 'top' || wall === 'bottom', max = horizontal ? 80 : 40;
  return { kind: 'cushion', point, wall, railPoint: Math.max(0, Math.min(max, (horizontal ? rail.x : rail.y) / 12.5)), contactPoint: (horizontal ? point.x : point.y) / 12.5, predicted, short };
}
/** The sight follows the first thing in front of the cue, independent of a previously selected target. */
export function buildSight(balls: Ball[], settings: ShotSettings, result: Pick<ShotSimulation, 'events'> | null, pending: boolean): Sight {
  const first = !pending ? result?.events[0] : undefined;
  if (first?.kind === 'ball' && first.impact) {
    const ball = balls.find(b => b.id === first.ballId)!;
    return { kind: 'ball', point: ball, ball, ...first.impact, predicted: true, short: false };
  }
  if (first?.kind === 'cushion' && first.position && first.railPosition) {
    const wall = (Object.keys(wallLabels) as ShotSettings['cushionWall'][]).find(key => wallLabels[key] === first.label)!;
    return cushionSight(first.position, first.railPosition, wall, true, false);
  }
  const cue = balls[0], { dir } = shotDirection(balls, settings);
  const tx = dir.x > 1e-9 ? (W - R - cue.x) / dir.x : dir.x < -1e-9 ? (R - cue.x) / dir.x : Infinity;
  const ty = dir.y > 1e-9 ? (H - R - cue.y) / dir.y : dir.y < -1e-9 ? (R - cue.y) / dir.y : Infinity;
  let distance = Math.min(tx, ty), target: Ball | undefined;
  for (const ball of balls.slice(1)) {
    const x = ball.x - cue.x, y = ball.y - cue.y, along = x * dir.x + y * dir.y;
    const cross = x * dir.y - y * dir.x;
    if (along <= 0 || Math.abs(cross) > 2 * R) continue;
    const contact = along - Math.sqrt(Math.max(0, 4 * R * R - cross * cross));
    if (contact >= 0 && contact < distance) { distance = contact; target = ball; }
  }
  const short = !!result && !pending && !first;
  if (target) return { kind: 'ball', point: target, ball: target, ...aimedThickness(balls, { ...settings, targetId: target.id }), predicted: false, short };
  const wall = tx < ty ? dir.x > 0 ? 'right' : 'left' : dir.y > 0 ? 'bottom' : 'top';
  const point = { x: cue.x + dir.x * distance, y: cue.y + dir.y * distance };
  const extension = wall === 'top' ? (-30 - point.y) / dir.y : wall === 'bottom' ? (H + 30 - point.y) / dir.y : wall === 'left' ? (-30 - point.x) / dir.x : (W + 30 - point.x) / dir.x;
  return cushionSight(point, { x: point.x + dir.x * extension, y: point.y + dir.y * extension }, wall, false, short);
}
