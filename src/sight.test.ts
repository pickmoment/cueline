import { describe, expect, it } from 'vitest';
import { buildSight } from './sight';
import { defaultShot, simulateShot, type ShotSettings } from './simulation';
import { type Ball } from './engine';
const balls: Ball[] = [
  { id: 'cue', x: 200, y: 250, color: '#fff', label: '내 공' },
  { id: 'red', x: 500, y: 250, color: '#e65', label: '빨간 공' },
  { id: 'yellow', x: 850, y: 400, color: '#ed5', label: '노란 공' },
];
const settings: ShotSettings = { ...defaultShot, aimMode: 'free', cueAngle: 0, tipX: 0, tipY: 0 };
describe('on-table sight', () => {
  it('shows the first physical ball instead of a previously selected target', () => {
    const input = { ...settings, targetId: 'yellow' }, result = simulateShot(balls, '3', input);
    const sight = buildSight(balls, input, result, false);
    expect(sight.kind).toBe('ball');
    if (sight.kind !== 'ball') throw Error('Expected ball');
    expect(sight.ball.id).toBe('red');
    expect(sight.thickness).toBeCloseTo(1, 6);
    expect(sight.predicted).toBe(true);
  });
  it('shows the cushion and its diamond point when the shot misses all balls', () => {
    const input = { ...settings, cueAngle: -90 }, result = simulateShot(balls, '3', input);
    const sight = buildSight(balls, input, result, false);
    expect(sight.kind).toBe('cushion');
    if (sight.kind !== 'cushion') throw Error('Expected cushion');
    expect(sight.wall).toBe('top');
    expect(sight.railPoint).toBeCloseTo(16, 5);
    expect(sight.predicted).toBe(true);
  });
  it('distinguishes the rail sight point from the cushion nose on oblique shots', () => {
    const sight = buildSight(balls, { ...settings, cueAngle: 45 }, null, true);
    if (sight.kind !== 'cushion') throw Error('Expected cushion');
    expect(sight.wall).toBe('bottom');
    expect(sight.railPoint).toBeCloseTo(38.4, 6);
    expect(sight.railPoint).toBeGreaterThan(sight.contactPoint);
  });
  it('discards stale ball feedback while the current heading points at a cushion', () => {
    const stale = simulateShot(balls, '3', settings);
    const sight = buildSight(balls, { ...settings, cueAngle: -90 }, stale, true);
    expect(sight.kind).toBe('cushion');
    expect(sight.predicted).toBe(false);
  });
  it('does not present an unachievable contact as a predicted hit when power is too low', () => {
    // Keep the target beyond the stopping distance on the faster default cloth.
    const distantBalls = balls.map(ball => ball.id === 'red' ? { ...ball, x: 800 } : ball);
    const input = { ...settings, power: 5 }, result = simulateShot(distantBalls, '3', input);
    expect(result.events).toHaveLength(0);
    const sight = buildSight(distantBalls, input, result, false);
    expect(sight.short).toBe(true);
    expect(sight.predicted).toBe(false);
  });
});
