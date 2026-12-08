import { describe, expect, it } from 'vitest';
import { presets } from './engine';
import { defaultShot, simulateShot, type ShotEvent } from './simulation';
import { replaySummary } from './replaySummary';

const events: ShotEvent[] = [
  { time: 1, kind: 'ball', label: '빨간 공', ballId: 'red' },
  { time: 2, kind: 'cushion', label: '위' },
  { time: 3, kind: 'ball', label: '빨간 공', ballId: 'red' },
  { time: 4, kind: 'ball', label: '노란 공', ballId: 'yellow' },
  { time: 6, kind: 'ball', label: '상대 공', ballId: 'white' },
];
const result = { ...simulateShot(presets['3'][0].balls, '3', defaultShot), duration: 10, events, success: false, foul: true };
describe('playback-time shot information', () => {
  it('shows no contacts or completed outcome during cue preparation', () => {
    const summary = replaySummary(result, '4', 1, false);
    expect(summary.elapsed).toBe(0);
    expect(summary.events).toEqual([]);
    expect(summary.targets).toBe(0);
    expect(summary.verdict).toBeNull();
  });
  it('does not reveal future cushion contacts, targets or fouls', () => {
    const summary = replaySummary(result, '4', .15, true);
    expect(summary.events).toHaveLength(1);
    expect(summary.cushions).toBe(0);
    expect(summary.targets).toBe(1);
    expect(summary.foul).toBe(false);
    expect(summary.verdict).toBeNull();
  });
  it('counts repeated target contacts once and uses the current playback time', () => {
    const summary = replaySummary(result, '3', .45, true);
    expect(summary.events).toHaveLength(4);
    expect(summary.cushions).toBe(1);
    expect(summary.targets).toBe(2);
    expect(summary.complete).toBe(false);
  });
  it('counts only red targets in four-ball and reports a completed foul', () => {
    const summary = replaySummary(result, '4', 1, true);
    expect(summary.targets).toBe(1);
    expect(summary.foul).toBe(true);
    expect(summary.verdict).toBe('파울');
  });
  it('reports success only when playback completes and handles a missing result', () => {
    const scoring = { ...result, foul: false, success: true };
    expect(replaySummary(scoring, '3', .5, true).verdict).toBeNull();
    expect(replaySummary(scoring, '3', 1, true).verdict).toBe('득점');
    expect(replaySummary(null, '3', 1, true).complete).toBe(false);
  });
});
