import { describe, expect, it } from 'vitest';
import reference from './fixtures/pooltool-reference.json';
import { advanceClothBall, clothCollisionTime, clothCushionTime, clothMotion, applyCloth, BALL_MASS, BALL_RADIUS, collisionTime, contactSlip, cueSpeedForPower, defaultPhysics, driftBall, GRAVITY, kineticEnergy, motionState, resolveBallCollision, resolveCushion, stationaryBall, strikeBall, strikeBallAtSpeed } from './physics';
const setBody = (v: number[], w: number[]) => Object.assign(stationaryBall(1, .6), { vx: v[0], vy: v[1], wx: w[0], wy: w[1], wz: w[2] });
const compare = (actual: number[], expected: number[]) => actual.forEach((value, i) => expect(value).toBeCloseTo(expected[i], 10));

describe('numerical parity against upstream pooltool equations', () => {
  for (const [i, test] of reference.cushion.entries()) it(`matches Han-2005 reference ${i + 1}`, () => {
    const body = setBody(test.v, test.w);
    resolveCushion(body, test.normal[0], test.normal[1], defaultPhysics);
    compare([body.vx, body.vy, 0], test.expectedV); compare([body.wx, body.wy, body.wz], test.expectedW);
  });
  for (const [i, test] of reference.cloth.entries()) it(`matches analytical sliding reference ${i + 1}`, () => {
    const body = setBody(test.v, test.w); applyCloth(body, test.duration, defaultPhysics);
    compare([body.vx, body.vy, 0], test.expectedV); compare([body.wx, body.wy, body.wz], test.expectedW);
  });
  for (const [i, test] of reference.cue.entries()) it(`matches point cue impulse and squirt reference ${i + 1}`, () => {
    const body = stationaryBall(1, .6); strikeBallAtSpeed(body, Math.cos(test.phi), Math.sin(test.phi), test.x, test.y, test.cueSpeed, defaultPhysics);
    compare([body.vx, body.vy, 0], test.expectedV); compare([body.wx, body.wy, body.wz], test.expectedW);
  });
  for (const [i, test] of reference.ballCollision.entries()) it(`matches frictional sphere impulse reference ${i + 1}`, () => {
    const a = setBody(test.v1, test.w1), b = setBody(test.v2, test.w2); b.x += 2 * BALL_RADIUS;
    resolveBallCollision(a, b, defaultPhysics);
    [[a.vx, a.vy, 0], [a.wx, a.wy, a.wz], [b.vx, b.vy, 0], [b.wx, b.wy, b.wz]].forEach((values, j) => compare(values, test.expected[j]));
  });
});

describe('physical invariants and analytic solutions', () => {
  it('reaches rolling at the analytic time with 5/7 of a center-struck ball speed', () => {
    const ball = stationaryBall(1, .6); ball.vx = 2;
    const time = 2 * ball.vx / (7 * defaultPhysics.slidingFriction * GRAVITY);
    applyCloth(ball, time, defaultPhysics);
    expect(ball.vx).toBeCloseTo(2 * 5 / 7, 10);
    expect(contactSlip(ball).x).toBeCloseTo(0, 10);
    expect(motionState(ball)).toBe('rolling');
  });
  it('stops pure rolling without reversing direction', () => {
    const ball = stationaryBall(1, .6); ball.vx = 1; ball.wy = 1 / BALL_RADIUS;
    applyCloth(ball, 2 / (defaultPhysics.rollingFriction * GRAVITY), defaultPhysics);
    expect(ball.vx).toBe(0); expect(ball.wy).toBe(0); expect(motionState(ball)).toBe('stationary');
  });
  it('preserves planar momentum and energy in a frictionless elastic cut collision', () => {
    const a = stationaryBall(0, 0), b = stationaryBall(2 * BALL_RADIUS * Math.cos(.4), 2 * BALL_RADIUS * Math.sin(.4)); a.vx = 2;
    const energy = kineticEnergy(a) + kineticEnergy(b);
    resolveBallCollision(a, b, { ...defaultPhysics, ballRestitution: 1, ballFrictionScale: 0 });
    expect(a.vx + b.vx).toBeCloseTo(2, 10); expect(a.vy + b.vy).toBeCloseTo(0, 10);
    expect(kineticEnergy(a) + kineticEnergy(b)).toBeCloseTo(energy, 10);
    expect(a.vx * b.vx + a.vy * b.vy).toBeCloseTo(0, 10);
  });
  it('does not create energy in frictional collisions or cloth drag', () => {
    for (let i = 0; i < 40; i++) {
      const a = setBody([1 + i / 10, Math.sin(i), 0], [i - 20, 40 - i, i * 2 - 40]);
      const b = setBody([-.1, Math.cos(i), 0], [3, -4, i]); b.x += 2 * BALL_RADIUS;
      const initial = kineticEnergy(a) + kineticEnergy(b);
      resolveBallCollision(a, b, defaultPhysics);
      expect(kineticEnergy(a) + kineticEnergy(b)).toBeLessThanOrEqual(initial + 1e-10);
      const before = kineticEnergy(a); applyCloth(a, .01, defaultPhysics);
      expect(kineticEnergy(a)).toBeLessThanOrEqual(before + 1e-10);
    }
  });
  it('does not create energy in Han cushion collisions over representative spins', () => {
    for (const vx of [.2, 1, 3]) for (const vy of [-1, 0, 1]) for (const wz of [-60, 0, 60]) {
      const b = setBody([vx, vy, 0], [-vy / BALL_RADIUS, vx / BALL_RADIUS, wz]);
      const initial = kineticEnergy(b); resolveCushion(b, 1, 0, defaultPhysics);
      expect(kineticEnergy(b)).toBeLessThanOrEqual(initial + 1e-10);
      expect(b.vx).toBeLessThan(0);
    }
  });
  it('finds swept impact even when a fast ball would pass through another within a frame', () => {
    const a = stationaryBall(0, .5), b = stationaryBall(.12, .5); a.vx = 8;
    const t = collisionTime(a, b, 1 / 60);
    expect(t).toBeCloseTo((.12 - 2 * BALL_RADIUS) / 8, 12);
    driftBall(a, t); expect(b.x - a.x).toBeCloseTo(2 * BALL_RADIUS, 12);
  });
  it('keeps orientation normalized during rapid combined spin', () => {
    const b = stationaryBall(1, .6); b.wx = 100; b.wy = -120; b.wz = 200;
    for (let i = 0; i < 1440; i++) driftBall(b, 1 / 1440);
    expect(Math.hypot(b.q.w, b.q.x, b.q.y, b.q.z)).toBeCloseTo(1, 12);
  });
  it('uses regulation carom dimensions and solid-sphere inertia', () => {
    expect(BALL_RADIUS * 2000).toBe(61.5); expect(BALL_MASS).toBe(.210);
  });
});

describe('phase-aware cloth travel and accelerated contact', () => {
  it('uses the fast-cloth baseline for a longer, physically decelerating roll', () => {
    const fast = stationaryBall(0, 0), previous = stationaryBall(0, 0);
    for (const ball of [fast, previous]) { ball.vx = .5; ball.wy = .5 / BALL_RADIUS; }
    advanceClothBall(fast, 20, defaultPhysics);
    advanceClothBall(previous, 20, { ...defaultPhysics, rollingFriction: .008 });
    expect(fast.x).toBeCloseTo(2.54842, 5);
    expect(previous.x).toBeCloseTo(1.59276, 5);
    expect(fast.x / previous.x).toBeCloseTo(1.6, 10);
    expect(motionState(fast)).toBe('stationary');
    expect(kineticEnergy(fast)).toBe(0);
  });
  it('stops at the analytical rolling distance even across a long time interval', () => {
    const ball = stationaryBall(.2, .4);
    ball.vx = .5; ball.wy = .5 / BALL_RADIUS;
    const stopTime = .5 / (defaultPhysics.rollingFriction * GRAVITY);
    advanceClothBall(ball, stopTime * 2, defaultPhysics);
    expect(ball.x).toBeCloseTo(.2 + .5 ** 2 / (2 * defaultPhysics.rollingFriction * GRAVITY), 12);
    expect(ball.vx).toBe(0);
    expect(ball.y).toBe(.4);
  });
  it('integrates sliding → rolling → stopping identically with coarse and fine steps', () => {
    const a = stationaryBall(.2, .4), b = stationaryBall(.2, .4);
    Object.assign(a, { vx: 1.8, vy: .3, wx: 5, wy: -20, wz: 40 }); Object.assign(b, a, { q: { ...a.q } });
    advanceClothBall(a, 40, defaultPhysics);
    for (let i = 0; i < 4000; i++) advanceClothBall(b, .01, defaultPhysics);
    expect(a.x).toBeCloseTo(b.x, 9); expect(a.y).toBeCloseTo(b.y, 9);
    expect(motionState(a)).toBe('stationary'); expect(motionState(b)).toBe('stationary');
  });
  it('finds a decelerating ball collision at contact, later than a ballistic estimate', () => {
    const a = stationaryBall(0, .5), b = stationaryBall(.16, .5); a.vx = 1; a.wy = 1 / BALL_RADIUS;
    const ma = clothMotion(a, defaultPhysics), mb = clothMotion(b, defaultPhysics);
    const t = clothCollisionTime(a, b, ma, mb, .2);
    expect(t).toBeGreaterThan(collisionTime(a, b, .2));
    advanceClothBall(a, t, defaultPhysics);
    expect(b.x - a.x).toBeCloseTo(2 * BALL_RADIUS, 11);
  });
  it('does not report an impact past the rolling stopping distance', () => {
    const a = stationaryBall(0, .5), b = stationaryBall(.2, .5); a.vx = .1; a.wy = .1 / BALL_RADIUS;
    const ma = clothMotion(a, defaultPhysics), mb = clothMotion(b, defaultPhysics);
    expect(clothCollisionTime(a, b, ma, mb, ma.transition)).toBe(Infinity);
    expect(clothCushionTime(a.x, a.vx, ma.ax, .2, 1, ma.transition)).toBe(Infinity);
  });
  it('finds a rail arrival on the accelerated trajectory', () => {
    const ball = stationaryBall(2.7, .5); ball.vx = 2;
    const m = clothMotion(ball, defaultPhysics);
    const t = clothCushionTime(ball.x, ball.vx, m.ax, 2.84 - BALL_RADIUS, 1, .1);
    advanceClothBall(ball, t, defaultPhysics);
    expect(ball.x).toBeCloseTo(2.84 - BALL_RADIUS, 11);
  });
});


describe('power range calibration', () => {
  it('keeps delicate low-power shots and the maximum stroke within their established range', () => {
    expect(cueSpeedForPower(5)).toBeGreaterThan(.3);
    expect(cueSpeedForPower(5)).toBeLessThan(.34);
    expect(cueSpeedForPower(10)).toBeCloseTo(.44, 2);
    expect(cueSpeedForPower(100)).toBe(10);
    expect(cueSpeedForPower(150)).toBe(10);
    expect(cueSpeedForPower(-10)).toBe(.25);
  });
  it('makes five-point changes distinct throughout the middle range before boost', () => {
    for (const power of [30, 35, 40, 45, 50, 55, 60, 65, 70]) {
      const increase = cueSpeedForPower(power + 5) - cueSpeedForPower(power);
      expect(increase).toBeGreaterThan(.25);
      expect(increase).toBeLessThan(.4);
    }
  });
  it('remains strictly increasing and smoothly joins boost at 75', () => {
    for (let power = 1; power <= 100; power++) expect(cueSpeedForPower(power)).toBeGreaterThan(cueSpeedForPower(power - 1));
    const h = .0001;
    const leftSlope = (cueSpeedForPower(75) - cueSpeedForPower(75 - h)) / h;
    const rightSlope = (cueSpeedForPower(75 + h) - cueSpeedForPower(75)) / h;
    expect(Math.abs(leftSlope - rightSlope)).toBeLessThan(.0001);
    expect(cueSpeedForPower(100) - cueSpeedForPower(99.999)).toBeLessThan(.0001);
  });
  it('produces distinctly different free-cloth travel for ten-point middle-range steps', () => {
    const distances = [40, 50, 60, 70].map(power => {
      const ball = stationaryBall(0, 0);
      strikeBall(ball, 1, 0, 0, 0, power, defaultPhysics);
      advanceClothBall(ball, 1000, defaultPhysics);
      expect(motionState(ball)).toBe('stationary');
      return ball.x;
    });
    expect(distances[1] / distances[0]).toBeGreaterThan(1.7);
    expect(distances[2] / distances[1]).toBeGreaterThan(1.6);
    expect(distances[3] / distances[2]).toBeGreaterThan(1.5);
  });
});
