import type { StrokeMotion } from './strokes';
export type ShotPlayback = { progress: number; hasShot: boolean; motion: StrokeMotion | null };
/** Preparation runs at 1×; from contact onward the ball and cue share the selected replay clock. */
export function advanceShotPlayback(state: ShotPlayback, wallSeconds: number, ballDuration: number, speed: number): ShotPlayback {
  let { progress, hasShot, motion } = state;
  let remaining = Math.max(0, wallSeconds);
  if (motion && !hasShot) {
    const toImpact = Math.max(0, motion.profile.impactAt - motion.elapsed);
    const preparation = Math.min(remaining, toImpact);
    motion = { ...motion, elapsed: motion.elapsed + preparation };
    remaining -= preparation;
    if (preparation >= toImpact - 1e-10) {
      hasShot = true;
      motion = { ...motion, elapsed: motion.profile.impactAt };
    }
  }
  if (hasShot) {
    const delta = remaining * speed;
    progress = Math.min(1, progress + delta / Math.max(.001, ballDuration));
    if (motion) {
      const elapsed = motion.elapsed + delta;
      motion = elapsed >= motion.profile.duration ? null : { ...motion, elapsed };
    }
  }
  return { progress, hasShot, motion };
}
