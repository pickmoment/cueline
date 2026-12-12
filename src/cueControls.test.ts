import { describe, expect, it } from 'vitest';
import { cueAngleFromPoint, cueDragHeading, cuePullPower, cueStrokeBias, cueRoom, normalizeCueAngle } from './cueControls';
import { aimedThickness, defaultShot, shotDirection } from './simulation';
import { presets } from './engine';
describe('cue gestures', () => {
  it('rotates through the angle boundary and maps screen coordinates', () => {
    expect(normalizeCueAngle(181)).toBe(-179);
    expect(normalizeCueAngle(-181)).toBe(179);
    expect(cueAngleFromPoint({ x: 10, y: 10 }, { x: 10, y: 20 })).toBe(90);
    expect(cueAngleFromPoint({ x: 10, y: 10 }, { x: 0, y: 10 })).toBe(-180);
  });
  it('keeps the heading when a handle is grabbed off its centerline', () => {
    expect(cueDragHeading(12, 18, 18)).toBeCloseTo(12, 9);
    expect(cueDragHeading(12, 18, 19)).toBeCloseTo(13, 9);
  });
  it('rotates the same way from a front handle or the rear shaft', () => {
    expect(cueDragHeading(10, 15, 35)).toBeCloseTo(30, 9);
    expect(cueDragHeading(10, -165, -145)).toBeCloseTo(30, 9);
  });
  it('crosses the pointer angle boundary without reversing or taking a full turn', () => {
    expect(cueDragHeading(170, 178, -179)).toBeCloseTo(173, 9);
    expect(cueDragHeading(-170, -178, 179)).toBeCloseTo(-173, 9);
  });
  it('increases power on pulling back, reduces it on pushing in, and clamps endpoints', () => {
    expect(cuePullPower(50, 60, 84)).toBe(70);
    expect(cuePullPower(50, 60, 36)).toBe(30);
    expect(cuePullPower(50, 60, 400)).toBe(100);
    expect(cuePullPower(50, 60, -100)).toBe(5);
  });
  it('keeps the cue handle within the outer table bounds near a cushion', () => {
    const room = cueRoom({ x: 12, y: 100 }, { x: -1, y: 0 });
    expect(room).toBeGreaterThan(20);
    expect(12 - room).toBeGreaterThan(-43);
  });
  it('measures selected object overlap along the actual cue axis on either side', () => {
    for (const cutSide of [-1, 1] as const) {
      const balls = presets['3'][0].balls, settings = { ...defaultShot, thickness: .25, cutSide };
      const { dir } = shotDirection(balls, settings);
      const geometry = aimedThickness(balls, { ...settings, aimMode: 'free', cueAngle: Math.atan2(dir.y, dir.x) * 180 / Math.PI });
      expect(geometry.thickness).toBeCloseTo(.25, 6);
      expect(geometry.side).toBe(cutSide);
    }
  });
});


describe('cue handle stroke adjustment', () => {
  it('uses upward travel for follow and downward travel for cut', () => {
    expect(cueStrokeBias(0, 200, 165)).toBe(35);
    expect(cueStrokeBias(0, 200, 235)).toBe(-35);
    expect(cueStrokeBias(-30, 200, 245)).toBe(-75);
    expect(cueStrokeBias(40, 200, 200)).toBe(40);
  });
  it('clamps at both stroke limits and allows reversing direction from the starting bias', () => {
    expect(cueStrokeBias(90, 200, 160)).toBe(100);
    expect(cueStrokeBias(-90, 200, 240)).toBe(-100);
    expect(cueStrokeBias(90, 200, 220)).toBe(70);
  });
});
