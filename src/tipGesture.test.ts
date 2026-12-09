import { describe, expect, it } from 'vitest';
import { tipFromDrag } from './tipGesture';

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
