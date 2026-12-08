import type { ShotSettings } from './simulation';
import { BALL_MASS, TABLE_LENGTH, cueSpeedForPower, physicsParams, stationaryBall, strikeBall } from './physics';
import { W } from './engine';
export type StrokeProfile = {
  bias: number; cueSpeed: number; readyGap: number; backswing: number; backSeconds: number;
  exponent: number; forwardSeconds: number; impactAt: number; postSpeed: number;
  followDistance: number; brakeExponent: number; brakeSeconds: number; holdSeconds: number; fadeSeconds: number; duration: number;
};
export type StrokeMotion = { profile: StrokeProfile; elapsed: number };
export type StrokeSample = { phase: 'backswing' | 'forward' | 'follow-through' | 'settle' | 'complete'; offset: number; speed: number; acceleration: number; opacity: number };
export const strokeBias = (settings: ShotSettings) => Number.isFinite(settings.strokeBias) ? Math.max(-100, Math.min(100, settings.strokeBias!)) : 0;
export function setStrokeBias(settings: ShotSettings, value: number): ShotSettings {
  return { ...settings, strokeBias: Number.isFinite(value) ? Math.max(-100, Math.min(100, Math.round(value))) : 0 };
}
export function strokeLabel(settings: ShotSettings) {
  const value = strokeBias(settings);
  return value < 0 ? `끊어 ${Math.abs(value)}` : value > 0 ? `밀어 ${value}` : '중립';
}
export const strokeSummary = (settings: ShotSettings) => `${strokeLabel(settings)} · 임팩트 ${cueSpeedForPower(settings.power).toFixed(2)} m/s · 당점·힘은 독립`;
/** Cue delivery is separate from the ball impulse. Strip it from physics/cache identities. */
export function physicalShotSettings(settings: ShotSettings): ShotSettings {
  const { strokeBias: _bias, ...physical } = settings;
  return physical;
}
/** Illustrative horizontal cue kinematics in SI units, with the solver's exact incident cue speed. */
export function createStrokeProfile(settings: ShotSettings): StrokeProfile {
  const bias = strokeBias(settings), mix = (bias + 100) / 200;
  const cueSpeed = cueSpeedForPower(settings.power), readyGap = 5 * TABLE_LENGTH / W;
  const backswing = .055 + .135 * mix, backSeconds = .14 + .22 * mix;
  const exponent = 4 - 2 * mix, forwardSeconds = backswing * exponent / cueSpeed;
  const params = physicsParams(settings.physics);
  const impact = strikeBall(stationaryBall(0, 0), 1, 0, settings.tipX, settings.tipY, settings.power, params);
  const postSpeed = Math.max(.001, cueSpeed - BALL_MASS / params.cueMass * impact.ballSpeed * Math.cos(impact.squirtDegrees * Math.PI / 180));
  const followDistance = .008 + .102 * mix, brakeExponent = 2 - mix;
  const brakeSeconds = followDistance * (brakeExponent + 1) / postSpeed;
  const impactAt = backSeconds + forwardSeconds, holdSeconds = .16, fadeSeconds = .12;
  return { bias, cueSpeed, readyGap, backswing, backSeconds, exponent, forwardSeconds, impactAt, postSpeed, followDistance, brakeExponent, brakeSeconds, holdSeconds, fadeSeconds, duration: impactAt + brakeSeconds + holdSeconds + fadeSeconds };
}
export function sampleStroke(profile: StrokeProfile, seconds: number): StrokeSample {
  const t = Math.max(0, seconds), p = profile;
  if (t < p.backSeconds) {
    const s = t / p.backSeconds, distance = p.readyGap - p.backswing;
    return { phase: 'backswing', offset: distance * (6 * s ** 5 - 15 * s ** 4 + 10 * s ** 3), speed: distance / p.backSeconds * (30 * s ** 4 - 60 * s ** 3 + 30 * s ** 2), acceleration: distance / p.backSeconds ** 2 * (120 * s ** 3 - 180 * s ** 2 + 60 * s), opacity: 1 };
  }
  if (t < p.impactAt) {
    const s = (t - p.backSeconds) / p.forwardSeconds;
    return { phase: 'forward', offset: p.readyGap - p.backswing + p.backswing * s ** p.exponent, speed: p.cueSpeed * s ** (p.exponent - 1), acceleration: p.cueSpeed * (p.exponent - 1) / p.forwardSeconds * s ** (p.exponent - 2), opacity: 1 };
  }
  if (t < p.impactAt + p.brakeSeconds) {
    const s = (t - p.impactAt) / p.brakeSeconds;
    return { phase: 'follow-through', offset: p.readyGap + p.followDistance * (1 - (1 - s) ** (p.brakeExponent + 1)), speed: p.postSpeed * (1 - s) ** p.brakeExponent, acceleration: -p.postSpeed * p.brakeExponent / p.brakeSeconds * (1 - s) ** (p.brakeExponent - 1), opacity: 1 };
  }
  const fadeStart = p.impactAt + p.brakeSeconds + p.holdSeconds;
  return { phase: t >= p.duration ? 'complete' : 'settle', offset: p.readyGap + p.followDistance, speed: 0, acceleration: 0, opacity: Math.max(0, 1 - Math.max(0, t - fadeStart) / p.fadeSeconds) };
}
