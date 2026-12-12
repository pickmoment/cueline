import { describe, expect, it } from 'vitest';
import { presets } from './engine';
import { defaultShot, simulateShot } from './simulation';
import { findRecommendedShots } from './recommendations';
import { selectCueBall } from './cueBall';
import { classifyKisses, kissRank } from './kisses';
import { defaultPhysics } from './physics';
describe('physically verified recommended routes', () => {
  for (const mode of ['3', '4'] as const) for (const preset of presets[mode]) {
    it(`finds scoring ${mode}-ball routes for ${preset.name} that replay with identical settings`, () => {
      const result = findRecommendedShots(preset.balls, mode, defaultShot);
      expect(result.checked).toBeLessThanOrEqual(1600);
      expect(result.shots.length).toBeGreaterThan(0);
      expect(result.shots.length).toBeLessThanOrEqual(3);
      expect(result.shots.map(shot => kissRank(shot.kiss.kind))).toEqual(result.shots.map(shot => kissRank(shot.kiss.kind)).sort((a, b) => a - b));
      for (const shot of result.shots) {
        const replay = simulateShot(preset.balls, mode, shot.settings);
        expect(replay.success).toBe(true);
        expect(replay.foul).toBe(false);
        const scoringHit = replay.events.find(event => event.kind === 'ball' && event.ballId === replay.objectHits[1])!;
        expect(shot.kiss).toEqual(classifyKisses(replay.ballCollisions, replay.frames[0].balls, scoringHit.time));
        expect(Math.hypot(shot.settings.tipX, shot.settings.tipY)).toBeLessThanOrEqual(.55000001);
        if (mode === '3') expect(shot.cushionCount).toBeGreaterThanOrEqual(3);
        expect(shot.points[0].x).toBeCloseTo(preset.balls[0].x, 7);
        expect(shot.contacts.filter(c => c.kind === 'ball').length).toBeGreaterThanOrEqual(2);
      }
    }, 30000);
  }
  it('honors a bounded search and reports progress without inventing successes', () => {
    const progress: number[] = [];
    const result = findRecommendedShots(presets['3'][0].balls, '3', defaultShot, { maxChecks: 24, onProgress: p => progress.push(p.checked) });
    expect(result.checked).toBe(24);
    expect(progress.at(-1)).toBe(24);
    for (const shot of result.shots) expect(simulateShot(presets['3'][0].balls, '3', shot.settings).success).toBe(true);
  });
  it('uses the selected cue ball and custom table properties in every returned route', () => {
    const balls = selectCueBall(presets['4'][0].balls, '4', 'white');
    const physics = { ...defaultPhysics, cushionRestitution: .8, rollingFriction: .01 };
    const result = findRecommendedShots(balls, '4', { ...defaultShot, physics });
    expect(result.shots.length).toBeGreaterThan(0);
    for (const shot of result.shots) {
      expect(shot.settings.physics).toEqual(physics);
      expect(shot.points[0].x).toBeCloseTo(balls[0].x, 7);
      expect(simulateShot(balls, '4', shot.settings).success).toBe(true);
    }
  }, 30000);
});
