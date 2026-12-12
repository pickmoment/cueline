import { describe, expect, it } from 'vitest';
import { distance, presets, R, validBalls } from './engine';
import { selectCueBall, selectedCueColor } from './cueBall';
import { randomBallLayout } from './randomLayout';

function seededRandom(seed: number) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}
describe('random ball layouts', () => {
  it('keeps both games valid and separated while preserving selected cue and ball identities', () => {
    for (const mode of ['3', '4'] as const) for (const color of ['white', 'yellow'] as const) {
      const original = selectCueBall(presets[mode][0].balls, mode, color), before = structuredClone(original);
      const random = seededRandom(1234);
      for (let i = 0; i < 100; i++) {
        const next = randomBallLayout(original, random);
        expect(validBalls(next, mode)).toBe(true);
        expect(selectedCueColor(next)).toBe(color);
        expect(next.map(({ x, y, ...ball }) => ball)).toEqual(original.map(({ x, y, ...ball }) => ball));
        for (let a = 0; a < next.length; a++) for (let b = a + 1; b < next.length; b++) expect(distance(next[a], next[b])).toBeGreaterThanOrEqual(2 * R + 16);
      }
      expect(original).toEqual(before);
    }
  });
  it('generates different layouts on subsequent requests', () => {
    const random = seededRandom(42), balls = presets['3'][0].balls;
    expect(randomBallLayout(balls, random)).not.toEqual(randomBallLayout(balls, random));
  });
  it('finishes with valid positions even when every random sample repeats', () => {
    let calls = 0;
    const next = randomBallLayout(presets['4'][0].balls, () => { calls++; return 0; });
    expect(validBalls(next, '4')).toBe(true);
    expect(calls).toBeLessThanOrEqual(4 * 64 * 2);
  });
});
