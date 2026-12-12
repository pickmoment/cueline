import { constrainRestingContacts, contactApproach, touchingContacts } from './contacts';
import { applyCloth, driftBall, type ClothMotion, type PhysicsParams, type RigidBall } from './physics';

const velocityKeys = ['vx', 'vy', 'wx', 'wy', 'wz'] as const;
export type SupportedClothStep = { motions: ClothMotion[]; rates: number[][]; converged: boolean };

/**
 * Cloth torque can press a resting ball into a rail after impact. Approximate
 * the sustained reaction with a zero-restitution contact impulse over this
 * solver interval, then use its mean acceleration for swept collision checks.
 * Unlike free cloth travel this constrained force step is time-discretised.
 */
export function supportedClothStep(balls: RigidBall[], motions: ClothMotion[], dt: number, p: PhysicsParams): SupportedClothStep | null {
  const contacts = touchingContacts(balls).filter(contact => Math.abs(contactApproach(balls, contact)) < 1e-10);
  if (!contacts.length) return null;
  const predicted = balls.map(ball => ({ ...ball }));
  predicted.forEach(ball => applyCloth(ball, dt, p));
  if (!contacts.some(contact => contactApproach(predicted, contact) > 1e-12)) return null;
  const result = constrainRestingContacts(predicted, contacts, p);
  const rates = predicted.map((ball, i) => velocityKeys.map(key => (ball[key] - balls[i][key]) / dt));
  return { rates, motions: motions.map((motion, i) => ({ ...motion, ax: rates[i][0], ay: rates[i][1] })), converged: result.converged };
}

export function advanceSupportedBall(ball: RigidBall, rates: number[], dt: number) {
  const x = ball.x + ball.vx * dt + .5 * rates[0] * dt * dt;
  const y = ball.y + ball.vy * dt + .5 * rates[1] * dt * dt;
  const next = velocityKeys.map((key, i) => ball[key] + rates[i] * dt);
  velocityKeys.forEach((key, i) => { ball[key] = (ball[key] + next[i]) / 2; });
  driftBall(ball, dt);
  ball.x = x; ball.y = y;
  velocityKeys.forEach((key, i) => { ball[key] = next[i]; });
}
