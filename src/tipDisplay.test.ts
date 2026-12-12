import { describe, expect, it } from 'vitest';
import { describeTip } from './tipDisplay';

describe('tip offset display', () => {
  it('distinguishes exact centre from a small real offset', () => {
    expect(describeTip(0, 0)).toMatchObject({ label: '중앙', percent: 0, millimetres: 0, level: 'center' });
    expect(describeTip(.02, 0)).toMatchObject({ label: '오른쪽 · 약', percent: 4, level: 'weak' });
  });
  it('expresses percentage of the selectable range and physical millimetres', () => {
    const tip = describeTip(.1, 0);
    expect(tip.percent).toBe(18);
    expect(tip.millimetres).toBeCloseTo(3.075, 10);
    expect(describeTip(.275, 0).percent).toBe(50);
    expect(describeTip(.3, 0)).toMatchObject({ strength: '중간', percent: 55 });
    expect(describeTip(.5, 0)).toMatchObject({ strength: '강', percent: 91 });
  });
  it('uses the combined diagonal offset instead of adding per-axis percentages', () => {
    const tip = describeTip(.33, .44);
    expect(tip.percent).toBe(100);
    expect(tip.label).toBe('오른쪽 위 · 강');
    expect(tip.millimetres).toBeCloseTo(16.9125, 10);
  });
  it('keeps the displayed diagram and percentage within the physics tip limit', () => {
    const tip = describeTip(1, -1);
    expect(tip.percent).toBe(100);
    expect(Math.hypot(tip.x, tip.y)).toBeCloseTo(.55, 12);
    expect(tip.label).toBe('오른쪽 아래 · 강');
  });
  it('does not describe a vertical offset as central or label numerical noise as diagonal', () => {
    expect(describeTip(0, -.2).direction).toBe('아래');
    expect(describeTip(.2, 1e-12).direction).toBe('오른쪽');
    expect(describeTip(-.2, .2).direction).toBe('왼쪽 위');
  });
});
