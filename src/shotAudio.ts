import type { ShotPlayback } from './shotPlayback';
import type { ShotSimulation } from './simulation';
export type AudioCue = { kind: 'stroke' | 'cue' | 'ball' | 'cushion'; delay: number; intensity: number };
const strength = (speed: number) => Math.max(.08, Math.min(1, Math.sqrt(Math.max(0, speed) / 4)));

/** Called only by live playback, so seeking does not replay contacts or the cue strike. */
export function shotAudioCues(before: ShotPlayback, after: ShotPlayback, result: ShotSimulation, speed: number): AudioCue[] {
  const cues: AudioCue[] = [];
  const profile = before.motion?.profile;
  if (!before.hasShot && profile && before.motion!.elapsed < profile.backSeconds && (after.motion?.elapsed ?? (after.hasShot ? profile.duration : 0)) >= profile.backSeconds) cues.push({ kind: 'stroke', delay: 0, intensity: strength(profile.cueSpeed) });
  if (!before.hasShot && after.hasShot) cues.push({ kind: 'cue', delay: 0, intensity: strength(result.diagnostics.initialBallSpeed) });
  if (!after.hasShot) return cues;
  const from = before.hasShot ? before.progress * result.duration : -1e-9, to = after.progress * result.duration;
  // Skip an accumulated burst after an unusually delayed frame (e.g. a suspended tab).
  const audibleFrom = Math.max(from, to - .12 * Math.max(.5, speed));
  for (const event of result.soundEvents) if (event.time > audibleFrom && event.time <= to && event.speed >= .03) {
    cues.push({ kind: event.kind, delay: Math.max(0, Math.min(.03, (event.time - Math.max(0, from)) / Math.max(.5, speed))), intensity: strength(event.speed) });
  }
  return cues;
}
export function rollingLevel(result: ShotSimulation, progress: number) {
  const time = Math.max(0, Math.min(1, progress)) * result.duration;
  const frames = result.frames;
  let low = 0, high = frames.length - 1;
  while (high - low > 1) { const mid = (low + high) >>> 1; if (frames[mid].time <= time) low = mid; else high = mid; }
  const a = frames[low], b = frames[high];
  const t = b.time === a.time ? 0 : Math.max(0, Math.min(1, (time - a.time) / (b.time - a.time)));
  return Math.sqrt(a.balls.reduce((sum, ball, i) => sum + ((ball.speed ?? 0) + ((b.balls[i].speed ?? 0) - (ball.speed ?? 0)) * t) ** 2, 0));
}
