import { describe, expect, it } from 'vitest';
import { tipFromDrag, tipKeyChange } from './tipGesture';

describe('on-table tip dragging', () => {
  it('preserves the selected tip when the hold activates', () => {
    expect(tipFromDrag({ x: -.3, y: .25 }, { x: 0, y: 0 })).toEqual({ x: -.3, y: .25 });
  });
  it('maps screen right and screen up to right spin and topspin', () => {
    expect(tipFromDrag({ x: 0, y: 0 }, { x: 18, y: -18 })).toEqual({ x: .25, y: .25 });
  });
  it('clamps diagonal movements radially to the same .55 limit as the dock', () => {
    const tip = tipFromDrag({ x: .2, y: .2 }, { x: 300, y: -300 });
    expect(Math.hypot(tip.x, tip.y)).toBeCloseTo(.55, 10);
    expect(tip.x).toBeCloseTo(tip.y, 10);
  });
});

describe('fine tip adjustment', () => {
  it('moves one hundredth of a radius and returns exactly after opposite nudges', () => {
    const right = tipKeyChange(.1, .2, 'ArrowRight')!;
    expect(right).toEqual({ x: .11, y: .2 });
    expect(tipKeyChange(right.x, right.y, 'ArrowLeft')).toEqual({ x: .1, y: .2 });
    expect(tipKeyChange(.1, .2, 'ArrowUp')).toEqual({ x: .1, y: .21 });
  });
  it('halves the step for Shift and supports a centre reset', () => {
    expect(tipKeyChange(0, 0, 'ArrowDown', true)).toEqual({ x: 0, y: -.005 });
    expect(tipKeyChange(.3, -.4, 'Home')).toEqual({ x: 0, y: 0 });
    expect(tipKeyChange(.3, -.4, 'Enter')).toBeNull();
  });
  it('keeps diagonal nudges inside the same safe tip range', () => {
    const tip = tipKeyChange(.33, .44, 'ArrowUp')!;
    expect(Math.hypot(tip.x, tip.y)).toBeCloseTo(.55, 12);
    expect(tip.y).toBeGreaterThan(.44);
    expect(tipKeyChange(.55, 0, 'ArrowRight')).toEqual({ x: .55, y: 0 });
  });
});
