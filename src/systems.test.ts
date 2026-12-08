import { describe, expect, it } from 'vitest';
import { fiveAndHalf, mirrorBounce } from './systems';

describe('system lessons', () => {
  it('subtracts the third-cushion arrival number from departure', () => {
    expect(fiveAndHalf(50, 30)).toBe(20);
    expect(fiveAndHalf(50, 20)).toBe(30);
    expect(fiveAndHalf(60, 25)).toBe(35);
    expect(fiveAndHalf(30, 50)).toBe(-20);
  });
  it('reflects equal-height source and target at their midpoint', () => {
    const point = mirrorBounce({ x: .2, y: .4 }, { x: .8, y: .4 });
    expect(point.x).toBeCloseTo(.5);
    expect(point.mirrorY).toBeCloseTo(1.6);
  });
  it('keeps incidence and reflection slopes equal for unequal heights', () => {
    const source = { x: .25, y: .3 }, target = { x: .75, y: .4 };
    const point = mirrorBounce(source, target);
    expect((point.x - source.x) / (1 - source.y)).toBeCloseTo((target.x - point.x) / (1 - target.y));
    expect(point.x).toBeCloseTo(.519230769);
  });
  it('keeps the bounce between source and target throughout the interactive range', () => {
    for (const x of [.2, .5, .85]) for (const y of [.2, .5, .8]) {
      const bounce = mirrorBounce({ x: .25, y: .3 }, { x, y });
      expect(bounce.x).toBeGreaterThanOrEqual(Math.min(.25, x));
      expect(bounce.x).toBeLessThanOrEqual(Math.max(.25, x));
    }
  });
});

import { localAimCorrection, systemTableLayout } from './systems';
describe('table classroom', () => {
  it('places the reference 50 − 20 = 30 on the appropriate rails', () => {
    const layout = systemTableLayout(50, 20);
    expect(layout.aim).toBe(30);
    expect(layout.aimPoint).toEqual({ x: 625, y: 530 });
    expect(layout.points[1].y).toBe(500);
    expect(layout.points[2].x).toBe(1000);
    expect(layout.points[3]).toEqual({ x: 750, y: 0 });
    const a = layout.departurePoint, b = layout.aimPoint, p = layout.points[1];
    expect((p.x - a.x) / (b.x - a.x)).toBeCloseTo((p.y - a.y) / (b.y - a.y));
  });
  it('mirrors numbering and the complete track horizontally', () => {
    const a = systemTableLayout(60, 20), b = systemTableLayout(60, 20, true);
    a.points.forEach((p, i) => { expect(b.points[i].x).toBeCloseTo(1000 - p.x); expect(b.points[i].y).toBe(p.y); });
  });
  it('rejects examples outside the displayed aiming range', () => {
    expect(systemTableLayout(30, 50).valid).toBe(false);
    expect(systemTableLayout(70, 10).valid).toBe(true);
  });
  it('corrects the aim toward larger numbers when the measured arrival number is too large', () => {
    expect(localAimCorrection(50, 20, 25)).toBe(35);
    expect(localAimCorrection(50, 20, 15)).toBe(25);
    expect(localAimCorrection(50, 20, 20)).toBe(30);
  });
});
