import { describe, expect, it } from 'vitest';
import { advanceShotPlayback, type ShotPlayback } from './shotPlayback';
import { createStrokeProfile, setStrokeBias } from './strokes';
import { defaultShot } from './simulation';
const start = (bias: number): ShotPlayback => ({ hasShot: false, progress: 0, motion: { profile: createStrokeProfile(setStrokeBias(defaultShot, bias)), elapsed: 0 } });
describe('cue-to-ball playback synchronization', () => {
  it('keeps every ball stationary before the cue reaches the contact point', () => {
    const state = start(100), impactAt = state.motion!.profile.impactAt;
    const before = advanceShotPlayback(state, impactAt - .001, 10, 4);
    expect(before.hasShot).toBe(false);
    expect(before.progress).toBe(0);
    const contact = advanceShotPlayback(before, .001, 10, 4);
    expect(contact.hasShot).toBe(true);
    expect(contact.progress).toBeCloseTo(0, 8);
  });
  it('uses the remaining frame time for ball and follow-through at the same replay speed', () => {
    const state = start(100), profile = state.motion!.profile;
    const after = advanceShotPlayback(state, profile.impactAt + .01, 10, 4);
    expect(after.hasShot).toBe(true);
    expect(after.progress).toBeCloseTo(.004, 8);
    expect(after.motion!.elapsed).toBeCloseTo(profile.impactAt + .04, 8);
  });
  it('produces the same contact timing for coarse and fine frame schedules', () => {
    const a = start(-100), total = a.motion!.profile.impactAt + .04;
    let fine = start(-100);
    for (let i = 0; i < 120; i++) fine = advanceShotPlayback(fine, total / 120, 20, 2);
    const coarse = advanceShotPlayback(a, total, 20, 2);
    expect(fine.hasShot).toBe(coarse.hasShot);
    expect(fine.progress).toBeCloseTo(coarse.progress, 8);
    expect(fine.motion?.elapsed).toBeCloseTo(coarse.motion!.elapsed, 8);
  });
  it('finishes cue motion and ordinary replay without requiring a second impulse', () => {
    let state = start(0);
    state = advanceShotPlayback(state, state.motion!.profile.duration + 10, 5, 1);
    expect(state.motion).toBeNull();
    expect(state.hasShot).toBe(true);
    expect(state.progress).toBe(1);
    const resumed = advanceShotPlayback({ hasShot: true, progress: .5, motion: null }, 1, 10, 2);
    expect(resumed.progress).toBeCloseTo(.7);
    expect(resumed.motion).toBeNull();
  });
});
