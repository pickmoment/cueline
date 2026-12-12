import { describe, expect, it } from 'vitest';
import { resolveContacts, touchingContacts, type Contact } from './contacts';
import { BALL_RADIUS, TABLE_LENGTH, defaultPhysics, kineticEnergy, resolveBallCollision, resolveCushion, stationaryBall, type RigidBall } from './physics';

function symmetricSplit() {
  const r = BALL_RADIUS, y = 1.1 * r, x = Math.sqrt((2 * r) ** 2 - y ** 2);
  const balls = [stationaryBall(1, .7), stationaryBall(1 + x, .7 - y), stationaryBall(1 + x, .7 + y)];
  balls[0].vx = 2; balls[0].wy = 2 / r;
  return balls;
}
const velocity = (b: RigidBall) => [b.vx, b.vy, b.wx, b.wy, b.wz];
const energy = (balls: RigidBall[]) => balls.reduce((sum, b) => sum + kineticEnergy(b), 0);

describe('coupled simultaneous contacts', () => {
  it('preserves mirror symmetry and planar momentum in a two-target split', () => {
    const balls = symmetricSplit(), before = energy(balls);
    const result = resolveContacts(balls, touchingContacts(balls), defaultPhysics);
    expect(result.converged).toBe(true); expect(result.active).toHaveLength(2);
    expect(balls[0].vy).toBeCloseTo(0, 10);
    expect(balls[1].vx).toBeCloseTo(balls[2].vx, 10);
    expect(balls[1].vy).toBeCloseTo(-balls[2].vy, 10);
    expect(balls[1].wz).toBeCloseTo(-balls[2].wz, 10);
    expect(balls.reduce((sum, b) => sum + b.vx, 0)).toBeCloseTo(2, 10);
    expect(balls.reduce((sum, b) => sum + b.vy, 0)).toBeCloseTo(0, 10);
    expect(energy(balls)).toBeLessThanOrEqual(before + 1e-10);
  });

  it('does not depend on contact order or ball array order', () => {
    const a = symmetricSplit(), b = structuredClone(a), c = [structuredClone(a[2]), structuredClone(a[0]), structuredClone(a[1])];
    resolveContacts(a, touchingContacts(a), defaultPhysics);
    resolveContacts(b, touchingContacts(b).reverse(), defaultPhysics);
    resolveContacts(c, touchingContacts(c), defaultPhysics);
    for (let i = 0; i < a.length; i++) for (let k = 0; k < 5; k++) {
      expect(velocity(a[i])[k]).toBeCloseTo(velocity(b[i])[k], 9);
      expect(velocity(a[i])[k]).toBeCloseTo(velocity(c[[1, 2, 0][i]])[k], 9);
    }
  });

  it('resolves a symmetric corner without giving either rail priority', () => {
    const ball = stationaryBall(TABLE_LENGTH - BALL_RADIUS, BALL_RADIUS);
    Object.assign(ball, { vx: 1, vy: -1, wx: 1 / BALL_RADIUS, wy: 1 / BALL_RADIUS });
    const before = kineticEnergy(ball), contacts = touchingContacts([ball]);
    const mirrored = structuredClone(ball);
    const result = resolveContacts([ball], contacts, defaultPhysics);
    resolveContacts([mirrored], [...contacts].reverse(), defaultPhysics);
    expect(result.converged).toBe(true); expect(result.active).toHaveLength(2);
    expect(ball.vx).toBeLessThan(0); expect(ball.vy).toBeGreaterThan(0);
    expect(ball.vx).toBeCloseTo(-ball.vy, 10); expect(ball.wz).toBeCloseTo(0, 10);
    velocity(ball).forEach((value, i) => expect(value).toBeCloseTo(velocity(mirrored)[i], 10));
    expect(kineticEnergy(ball)).toBeLessThan(before);
  });

  it('transmits an impulse through resting contacts to a supporting rail', () => {
    const balls = [stationaryBall(TABLE_LENGTH - 5 * BALL_RADIUS, .7), stationaryBall(TABLE_LENGTH - 3 * BALL_RADIUS, .7), stationaryBall(TABLE_LENGTH - BALL_RADIUS, .7)];
    balls[0].vx = 1;
    const result = resolveContacts(balls, touchingContacts(balls), defaultPhysics);
    expect(result.converged).toBe(true); expect(result.active).toHaveLength(3);
    expect(balls[0].vx).toBeLessThan(0);
    expect(balls[2].vx).toBeLessThanOrEqual(1e-11);
    expect(balls[1].vx - balls[2].vx).toBeLessThanOrEqual(1e-11);
    expect(energy(balls)).toBeLessThan(.105);
  });

  it('retains the analytic frictionless simultaneous restitution solution', () => {
    const balls = symmetricSplit(); balls[0].wy = 0;
    const nx = (balls[1].x - balls[0].x) / (2 * BALL_RADIUS), ny = (balls[1].y - balls[0].y) / (2 * BALL_RADIUS);
    const normalImpulsePerMass = 1.95 * 2 * nx / (2 + nx * nx - ny * ny);
    const result = resolveContacts(balls, touchingContacts(balls), { ...defaultPhysics, ballFrictionScale: 0 });
    expect(result.converged).toBe(true);
    expect(balls[1].vx).toBeCloseTo(normalImpulsePerMass * nx, 10);
    expect(balls[0].vx).toBeCloseTo(2 - 2 * normalImpulsePerMass * nx, 10);
  });

  it('keeps isolated ball and rail impacts identical to the upstream models', () => {
    const a = stationaryBall(.8, .7), b = stationaryBall(.8 + 2 * BALL_RADIUS, .7);
    Object.assign(a, { vx: 2, vy: .4, wx: 2, wy: 30, wz: 20 });
    const expected = structuredClone([a, b]);
    resolveBallCollision(expected[0], expected[1], defaultPhysics);
    resolveContacts([a, b], [{ kind: 'ball', i: 0, j: 1 }], defaultPhysics);
    expect([a, b]).toEqual(expected);
    const rail = stationaryBall(TABLE_LENGTH - BALL_RADIUS, .7); rail.vx = 2; rail.wz = 30;
    const expectedRail = structuredClone(rail); resolveCushion(expectedRail, 1, 0, defaultPhysics);
    resolveContacts([rail], touchingContacts([rail]), defaultPhysics);
    expect(rail).toEqual(expectedRail);
  });

  it('ignores separating contacts and resting networks without creating events', () => {
    const balls = symmetricSplit(); balls[0].vx = -2; balls[0].wy = 0;
    const before = structuredClone(balls);
    const result = resolveContacts(balls, touchingContacts(balls), defaultPhysics);
    expect(result).toEqual({ converged: true, active: [] }); expect(balls).toEqual(before);
    balls.forEach(b => Object.assign(b, { vx: 0, vy: 0 }));
    expect(resolveContacts(balls, touchingContacts(balls), defaultPhysics).active).toEqual([]);
  });

  it('does not merge nearby contacts outside the geometry tolerance', () => {
    const balls = symmetricSplit(); balls[2].x += 1e-6;
    expect(touchingContacts(balls)).toEqual([{ kind: 'ball', i: 0, j: 1 }] satisfies Contact[]);
  });

  it('remains dissipative across simultaneous cuts, draw and side spin', () => {
    for (const offset of [.55, 1.1, 1.7]) for (const speed of [.1, 1, 5]) for (const spin of [-120, 0, 120]) {
      const y = offset * BALL_RADIUS, x = Math.sqrt((2 * BALL_RADIUS) ** 2 - y * y);
      const balls = [stationaryBall(1, .7), stationaryBall(1 + x, .7 - y), stationaryBall(1 + x, .7 + y)];
      Object.assign(balls[0], { vx: speed, wy: -speed / BALL_RADIUS, wz: spin });
      const before = energy(balls), result = resolveContacts(balls, touchingContacts(balls), defaultPhysics);
      expect(result.converged).toBe(true);
      expect(energy(balls)).toBeLessThanOrEqual(before + 1e-10);
      for (const ball of balls) expect(velocity(ball).every(Number.isFinite)).toBe(true);
    }
  });
});
