import { describe, expect, it } from 'vitest';
import { presets } from './engine';
import { defaultShot } from './simulation';
import { cueLayout } from './cueLayout';
import { cueAssistHeading } from './cueControls';

describe('cue geometry and control gestures', () => {
  it('keeps the cue inside available room in all four corners', () => {
    for (const [x, y, cueAngle] of [[15, 15, 45], [985, 15, 135], [15, 485, -45], [985, 485, -135]]) {
      const balls = presets['3'][0].balls.map((ball, i) => i ? ball : { ...ball, x, y });
      const geometry = cueLayout(balls, { ...defaultShot, aimMode: 'free', cueAngle });
      expect(geometry.butt).toBeLessThanOrEqual(geometry.maxBack);
      expect(geometry.maxBack).toBeLessThan(100);
    }
  });
  it('adjusts heading from relative screen motion, including wrap and fine dragging', () => {
    expect(cueAssistHeading(45, 100, 160)).toBe(75);
    expect(cueAssistHeading(45, 100, 100)).toBe(45);
    expect(cueAssistHeading(175, 100, 130)).toBe(-170);
    expect(cueAssistHeading(45, 100, 160, true)).toBe(51);
  });
});
