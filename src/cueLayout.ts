import { R, type Ball } from './engine';
import { cueRoom } from './cueControls';
import { shotDirection, type ShotSettings } from './simulation';

/** Shared cue geometry for drawing, animation, labels and edge controls. */
export function cueLayout(balls: Ball[], settings: ShotSettings) {
  const cue = balls[0], { dir } = shotDirection(balls, settings);
  const angle = Math.atan2(dir.y, dir.x) * 180 / Math.PI;
  const rear = { x: -dir.x, y: -dir.y };
  const maxBack = Math.min(205, cueRoom(cue, rear));
  const base = Math.min(42, maxBack * .45);
  const butt = Math.max(Math.min(maxBack, R + 30), base + (maxBack - base) * settings.power / 100);
  return { cue, dir, angle, rear, maxBack, butt, front: Math.min(90, cueRoom(cue, dir)) };
}
