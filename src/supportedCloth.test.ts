import { describe, expect, it } from 'vitest';
import { BALL_RADIUS, TABLE_LENGTH, advanceClothBall, clothMotion, defaultPhysics, kineticEnergy, stationaryBall } from './physics';
import { advanceSupportedBall, supportedClothStep } from './supportedCloth';

describe('cloth motion with sustained rail support', () => {
  it('balances cloth acceleration into a rail and dissipates energy without new impacts', () => {
    const ball = stationaryBall(TABLE_LENGTH - BALL_RADIUS, .7);
    Object.assign(ball, { vy: 1, wx: -1 / BALL_RADIUS, wy: 10, wz: 20 });
    const before = kineticEnergy(ball), step = supportedClothStep([ball], [clothMotion(ball, defaultPhysics)], .001, defaultPhysics)!;
    expect(step).not.toBeNull(); expect(step.converged).toBe(true);
    expect(Math.abs(step.motions[0].ax)).toBeLessThan(1e-8);
    advanceSupportedBall(ball, step.rates[0], .001);
    expect(ball.x).toBeCloseTo(TABLE_LENGTH - BALL_RADIUS, 12);
    expect(Math.abs(ball.vx)).toBeLessThan(1e-12);
    expect(kineticEnergy(ball)).toBeLessThan(before);
  });

  it('does not constrain free or separating motion', () => {
    const free = stationaryBall(1, .7); free.vy = 1; free.wy = 10;
    expect(supportedClothStep([free], [clothMotion(free, defaultPhysics)], .001, defaultPhysics)).toBeNull();
    free.x = TABLE_LENGTH - BALL_RADIUS; free.vx = -1;
    expect(supportedClothStep([free], [clothMotion(free, defaultPhysics)], .001, defaultPhysics)).toBeNull();
  });

  it('preserves the free cloth solution for other balls during a constrained step', () => {
    const supported = stationaryBall(TABLE_LENGTH - BALL_RADIUS, .7); supported.wy = 10;
    const free = stationaryBall(1, .7); Object.assign(free, { vx: 2, vy: .3, wx: 5, wy: -20, wz: 30 });
    const expected = structuredClone(free), balls = [supported, free];
    const step = supportedClothStep(balls, balls.map(ball => clothMotion(ball, defaultPhysics)), .001, defaultPhysics)!;
    advanceSupportedBall(free, step.rates[1], .001);
    advanceClothBall(expected, .001, defaultPhysics);
    for (const key of ['x', 'y', 'vx', 'vy', 'wx', 'wy', 'wz'] as const) expect(free[key]).toBeCloseTo(expected[key], 10);
  });
});
