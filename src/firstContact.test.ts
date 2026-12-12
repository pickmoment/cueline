import { describe, expect, it } from 'vitest';
import { presets } from './engine';
import { simulateFirstContact } from './firstContact';
import { defaultShot, simulateShot, type ShotSettings } from './simulation';

const profiles: Partial<ShotSettings>[] = [
  { power: 5, tipX: 0, tipY: 0 },
  { power: 50, tipX: .5, tipY: -.2 },
  { power: 90, tipX: -.4, tipY: .3 },
  { aimMode: 'free', cueAngle: 47, power: 80, tipX: .3, tipY: -.4 },
  { aimMode: 'cushion', cushionWall: 'bottom', cushionPosition: 40, power: 65, tipX: -.3, tipY: .3 },
];
describe('first-contact live prediction', () => {
  for (const mode of ['3', '4'] as const) for (const [index, preset] of presets[mode].entries()) {
    it(`matches full physics before first contact for ${mode}-ball preset ${index + 1}`, () => {
      for (const profile of profiles) {
        const settings = { ...defaultShot, ...profile };
        const preview = simulateFirstContact(preset.balls, mode, settings);
        const full = simulateShot(preset.balls, mode, settings);
        expect(preview.events.length).toBe(full.events.length ? 1 : 0);
        const a = preview.events[0], b = full.events[0];
        if (!a || !b) continue;
        expect(a.kind).toBe(b.kind); expect(a.label).toBe(b.label); expect(a.ballId).toBe(b.ballId);
        expect(a.time).toBeCloseTo(b.time, 7);
        if (a.impact && b.impact) {
          expect(a.impact.thickness).toBeCloseTo(b.impact.thickness, 7);
          expect(a.impact.side).toBe(b.impact.side);
        }
        if (a.railPosition && b.railPosition) {
          expect(a.railPosition.x).toBeCloseTo(b.railPosition.x, 6);
          expect(a.railPosition.y).toBeCloseTo(b.railPosition.y, 6);
        }
      }
    });
  }
  it('keeps side-spin deflection in the live overlap prediction', () => {
    const settings = { ...defaultShot, tipX: .5, tipY: 0, thickness: .5, power: 65 };
    const preview = simulateFirstContact(presets['3'][0].balls, '3', settings);
    expect(preview.events[0].kind).toBe('ball');
    expect(Math.abs(preview.events[0].impact!.thickness - .5)).toBeGreaterThan(.05);
  });
  it('does not invent contact when the cue ball stops short', () => {
    const balls = presets['3'][0].balls.map(b => ({ ...b }));
    Object.assign(balls[0], { x: 100, y: 250 }); Object.assign(balls[1], { x: 900, y: 250 }); Object.assign(balls[2], { x: 500, y: 400 });
    const settings = { ...defaultShot, power: 5, tipX: 0, tipY: 0, thickness: 1 };
    const result = simulateFirstContact(balls, '3', settings);
    expect(result.events).toEqual([]);
    const full = simulateShot(balls, '3', settings);
    // Full playback rounds its duration up to a solver tick; preview solves the stop time directly.
    expect(Math.abs(result.duration - full.duration)).toBeLessThanOrEqual(1 / full.diagnostics.solverHz + 1e-9);
  });
});
