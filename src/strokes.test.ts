import { describe, expect, it } from 'vitest';
import { createStrokeProfile, physicalShotSettings, sampleStroke, setStrokeBias, strokeBias } from './strokes';
import { defaultShot, simulateShot } from './simulation';
import { presets } from './engine';
import { cueSpeedForPower } from './physics';
describe('independent stroke bias', () => {
  it('changes cue style without changing any impact inputs', () => {
    for (const bias of [-100, 0, 100]) {
      const next = setStrokeBias(defaultShot, bias);
      expect(strokeBias(next)).toBe(bias);
      expect(physicalShotSettings(next)).toEqual(physicalShotSettings(defaultShot));
    }
    expect(strokeBias(setStrokeBias(defaultShot, 200))).toBe(100);
    expect(strokeBias(setStrokeBias(defaultShot, NaN))).toBe(0);
  });
  it('concentrates acceleration late in a short punch and extends a smooth pushing stroke', () => {
    const punch = createStrokeProfile(setStrokeBias(defaultShot, -100));
    const push = createStrokeProfile(setStrokeBias(defaultShot, 100));
    expect(push.backswing).toBeGreaterThan(punch.backswing);
    expect(push.followDistance).toBeGreaterThan(punch.followDistance);
    expect(push.impactAt).toBeGreaterThan(punch.impactAt);
    expect(sampleStroke(punch, punch.impactAt - 1e-7).acceleration).toBeGreaterThan(sampleStroke(push, push.impactAt - 1e-7).acceleration);
    expect(punch.brakeSeconds).toBeLessThan(push.brakeSeconds);
  });
  it('reaches the exact solver cue speed at impact for every bias and power', () => {
    for (const bias of [-100, -40, 0, 40, 100]) for (const power of [5, 50, 100]) {
      const profile = createStrokeProfile({ ...setStrokeBias(defaultShot, bias), power });
      const before = sampleStroke(profile, profile.impactAt - profile.forwardSeconds * 1e-9);
      expect(before.speed).toBeCloseTo(cueSpeedForPower(power), 5);
      expect(before.offset).toBeCloseTo(profile.readyGap, 6);
      expect(sampleStroke(profile, profile.impactAt).offset).toBeCloseTo(profile.readyGap, 8);
      expect(sampleStroke(profile, profile.impactAt).speed).toBeLessThan(before.speed);
    }
  });
  it('has continuous positions and comes to rest after a finite follow-through', () => {
    for (const bias of [-100, 0, 100]) {
      const profile = createStrokeProfile(setStrokeBias(defaultShot, bias));
      for (const boundary of [profile.backSeconds, profile.impactAt, profile.impactAt + profile.brakeSeconds]) {
        expect(sampleStroke(profile, boundary - 1e-8).offset).toBeCloseTo(sampleStroke(profile, boundary + 1e-8).offset, 6);
      }
      const stopped = sampleStroke(profile, profile.duration);
      expect(stopped.speed).toBe(0);
      expect(stopped.opacity).toBeCloseTo(0, 12);
      expect(stopped.offset).toBeCloseTo(profile.readyGap + profile.followDistance, 9);
    }
  });
  it('changes neither ball trajectory nor physical cache identity for equal impact conditions', () => {
    const balls = presets['3'][0].balls;
    const punchSettings = setStrokeBias(defaultShot, -100), pushSettings = setStrokeBias(defaultShot, 100);
    expect(JSON.stringify(physicalShotSettings(punchSettings))).toBe(JSON.stringify(physicalShotSettings(pushSettings)));
    const punch = simulateShot(balls, '3', punchSettings), push = simulateShot(balls, '3', pushSettings);
    expect(punch.diagnostics).toEqual(push.diagnostics);
    expect(punch.events).toEqual(push.events);
    expect(punch.frames.at(-1)).toEqual(push.frames.at(-1));
  });
});
