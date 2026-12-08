import { describe, expect, it } from 'vitest';
import { presets } from './engine';
import { defaultShot, simulateShot } from './simulation';
import { createStrokeProfile } from './strokes';
import { rollingLevel, shotAudioCues } from './shotAudio';
import type { ShotPlayback } from './shotPlayback';
const base = simulateShot(presets['3'][0].balls, '3', defaultShot);
const result = { ...base, duration: 1, soundEvents: [{ time: .1, kind: 'ball' as const, speed: 2 }, { time: .2, kind: 'cushion' as const, speed: 1 }, { time: .21, kind: 'ball' as const, speed: .001 }] };
const clock = (progress: number): ShotPlayback => ({ hasShot: true, progress, motion: null });
describe('synchronized billiard sounds', () => {
  it('plays only collisions crossed by the current playback frame', () => {
    expect(shotAudioCues(clock(.05), clock(.15), result, 1).map(cue => cue.kind)).toEqual(['ball']);
    expect(shotAudioCues(clock(.15), clock(.25), result, 1).map(cue => cue.kind)).toEqual(['cushion']);
  });
  it('does not duplicate a contact at a frame boundary, when paused or while seeking backward', () => {
    expect(shotAudioCues(clock(0), clock(.1), result, 1)).toHaveLength(1);
    expect(shotAudioCues(clock(.1), clock(.1), result, 1)).toHaveLength(0);
    expect(shotAudioCues(clock(.1), clock(.15), result, 1)).toHaveLength(0);
    expect(shotAudioCues(clock(.8), clock(.2), result, 1)).toHaveLength(0);
  });
  it('keeps fast replay events synchronized while suppressing an accumulated late burst', () => {
    expect(shotAudioCues(clock(0), clock(.25), result, 4).map(cue => cue.kind)).toEqual(['ball', 'cushion']);
    expect(shotAudioCues(clock(0), clock(1), result, 1)).toHaveLength(0);
  });
  it('plays stroke movement before contact and a cue strike only when contact begins', () => {
    const profile = createStrokeProfile(defaultShot);
    const before: ShotPlayback = { hasShot: false, progress: 0, motion: { profile, elapsed: profile.backSeconds - .01 } };
    const forward = { ...before, motion: { profile, elapsed: profile.backSeconds + .01 } };
    expect(shotAudioCues(before, forward, result, 1).map(cue => cue.kind)).toEqual(['stroke']);
    const impact = { ...before, motion: { profile, elapsed: profile.impactAt - .001 } };
    expect(shotAudioCues(impact, clock(.001), result, 1).map(cue => cue.kind)).toEqual(['cue']);
    expect(shotAudioCues(clock(.001), clock(.002), result, 1)).toHaveLength(0);
  });
  it('records every physical ball and cushion collision independently of scoring events', () => {
    expect(base.soundEvents).toHaveLength(base.diagnostics.collisionCount);
    for (const [i, event] of base.soundEvents.entries()) {
      expect(Number.isFinite(event.speed)).toBe(true); expect(event.speed).toBeGreaterThanOrEqual(0);
      expect(event.time).toBeGreaterThanOrEqual(i ? base.soundEvents[i - 1].time : 0);
    }
  });
  it('reduces rolling noise to silence after all balls stop', () => {
    expect(rollingLevel(base, 0)).toBeGreaterThan(0);
    expect(rollingLevel(base, 1)).toBeLessThan(.00001);
  });
});
