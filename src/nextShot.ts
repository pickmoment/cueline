import { validBalls, type Ball, type Mode } from './engine';
import { shotDirection, type ShotSettings } from './simulation';
/** A new shot uses the visible positions, at rest, while preserving the cue heading. */
export function prepareNextShot(original: Ball[], visible: Ball[], mode: Mode, settings: ShotSettings) {
  const balls = visible.map(({ id, x, y, color, label }) => ({ id, x, y, color, label }));
  if (!validBalls(balls, mode)) return null;
  const { dir } = shotDirection(original, settings);
  return { balls, settings: { ...settings, aimMode: 'free' as const, cueAngle: Math.atan2(dir.y, dir.x) * 180 / Math.PI } };
}
