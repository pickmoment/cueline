import { describe, expect, it } from 'vitest';
import type { Ball } from './engine';
import type { BallCollision } from './simulation';
import { classifyKisses } from './kisses';

const balls: Ball[] = [
  { id: 'cue', x: 100, y: 200, color: '#fff', label: '내 공' },
  { id: 'red', x: 400, y: 200, color: '#f00', label: '빨간 공' },
  { id: 'yellow', x: 700, y: 200, color: '#ff0', label: '노란 공' },
];
const hit = (time: number, a: string, b: string): BallCollision => ({ time, ballIds: [a, b], position: { x: 400, y: 200 } });
const first = hit(1, 'cue', 'red'), second = hit(3, 'cue', 'yellow');

describe('kiss classification', () => {
  it('does not call the two normal scoring contacts kisses', () => {
    expect(classifyKisses([first, second], balls, 3)).toEqual({ kind: 'none', beforeScore: [], afterScore: [] });
  });
  it('detects a cue-ball recontact before scoring', () => {
    const result = classifyKisses([first, hit(2, 'cue', 'red'), second], balls, 3);
    expect(result.kind).toBe('before-score');
    expect(result.beforeScore).toMatchObject([{ time: 2, labels: ['내 공', '빨간 공'] }]);
    expect(result.afterScore).toHaveLength(0);
  });
  it('detects object-ball collisions the cue-only scoring log cannot see', () => {
    const result = classifyKisses([first, hit(2, 'red', 'yellow'), second], balls, 3);
    expect(result.kind).toBe('before-score');
    expect(result.beforeScore[0].labels).toEqual(['빨간 공', '노란 공']);
  });
  it('separates post-score kisses without calling the scoring hit itself a kiss', () => {
    const result = classifyKisses([first, second, hit(4, 'cue', 'red'), hit(5, 'red', 'yellow')], balls, 3);
    expect(result.kind).toBe('after-score');
    expect(result.beforeScore).toHaveLength(0);
    expect(result.afterScore).toHaveLength(2);
  });
  it('keeps before-score and after-score collisions when both occur', () => {
    const result = classifyKisses([first, hit(2, 'cue', 'red'), second, hit(4, 'cue', 'yellow')], balls, 3);
    expect(result.kind).toBe('before-score');
    expect(result.beforeScore).toHaveLength(1);
    expect(result.afterScore).toHaveLength(1);
  });
  it('deduplicates a solver revisit at the same instant, including reversed pair order', () => {
    const result = classifyKisses([first, hit(1 + 1e-9, 'red', 'cue'), hit(2, 'red', 'cue'), second], balls, 3);
    expect(result.beforeScore).toHaveLength(1);
    expect(result.beforeScore[0].time).toBe(2);
  });
  it('treats an object collision simultaneous with scoring as part of the scoring path', () => {
    const result = classifyKisses([first, second, hit(3, 'red', 'yellow')], balls, 3);
    expect(result.kind).toBe('before-score');
    expect(result.beforeScore).toHaveLength(1);
  });
});
