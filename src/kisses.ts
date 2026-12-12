import type { Ball } from './engine';
import type { BallCollision } from './simulation';

export type KissEvent = BallCollision & { labels: [string, string] };
export type KissSummary = { kind: 'none' | 'before-score' | 'after-score'; beforeScore: KissEvent[]; afterScore: KissEvent[] };
export const kissLabel = (kind: KissSummary['kind']) => kind === 'before-score' ? '키스 있음' : kind === 'after-score' ? '득점 후 키스' : '키스 없음';
export const kissRank = (kind: KissSummary['kind']) => kind === 'none' ? 0 : kind === 'after-score' ? 1 : 2;

/** First cue/object contacts are normal. Recontacts and object/object contacts are kisses. */
export function classifyKisses(collisions: BallCollision[], balls: Ball[], scoringTime: number): KissSummary {
  const beforeScore: KissEvent[] = [], afterScore: KissEvent[] = [];
  const touched = new Set<string>(), lastContact = new Map<string, number>();
  const labels = new Map(balls.map(ball => [ball.id, ball.label]));
  for (const collision of collisions) {
    const pair = [...collision.ballIds].sort().join(':');
    const previous = lastContact.get(pair);
    lastContact.set(pair, collision.time);
    // A solver can revisit simultaneous contacts; do not count the same instant twice.
    if (previous !== undefined && collision.time - previous < 1e-7) continue;
    if (collision.ballIds.includes('cue')) {
      const other = collision.ballIds.find(id => id !== 'cue')!;
      if (!touched.has(other)) { touched.add(other); continue; }
    }
    const event: KissEvent = { ...collision, labels: collision.ballIds.map(id => labels.get(id) ?? id) as [string, string] };
    (collision.time <= scoringTime + 1e-8 ? beforeScore : afterScore).push(event);
  }
  return { kind: beforeScore.length ? 'before-score' : afterScore.length ? 'after-score' : 'none', beforeScore, afterScore };
}
