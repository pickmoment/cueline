import type { Mode } from './engine';
import type { ShotSimulation } from './simulation';

/** Describe only contacts already reached by the playback clock. */
export function replaySummary(result: ShotSimulation | null, mode: Mode, progress: number, hasShot: boolean) {
  const fraction = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
  const elapsed = hasShot && result ? fraction * result.duration : 0;
  const events = hasShot && result ? result.events.filter(event => event.time <= elapsed + 1e-9) : [];
  const targets = new Set(events.filter(event => event.kind === 'ball' && event.ballId && (mode === '4' ? event.ballId.startsWith('red') : event.ballId !== 'white')).map(event => event.ballId));
  const cushions = events.filter(event => event.kind === 'cushion').length;
  const foul = mode === '4' && events.some(event => event.kind === 'ball' && event.ballId === 'white');
  const complete = hasShot && !!result && fraction >= 1;
  const verdict = complete ? result.foul || foul ? '파울' : result.success ? '득점' : '샷 완료' : null;
  return { elapsed, events, cushions, targets: targets.size, foul, complete, verdict };
}
