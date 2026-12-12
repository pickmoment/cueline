import { describe, expect, it } from 'vitest';
import { shotButtonDrag } from './shotButtonGesture';

const start = { x: 100, y: 100, power: 50, angle: 175 };
describe('shoot button drag controls', () => {
  it('ignores tap jitter without changing the shot', () => {
    expect(shotButtonDrag(start, { x: 103, y: 104 }, null)).toEqual({ axis: null, change: null });
  });
  it('maps upward movement to more power and downward movement to less power', () => {
    expect(shotButtonDrag(start, { x: 100, y: 60 }, null)).toEqual({ axis: 'power', change: { power: 54 } });
    expect(shotButtonDrag(start, { x: 100, y: 140 }, null).change).toEqual({ power: 46 });
    expect(shotButtonDrag(start, { x: 100, y: -500 }, 'power').change).toEqual({ power: 100 });
    expect(shotButtonDrag(start, { x: 100, y: 500 }, 'power').change).toEqual({ power: 5 });
  });
  it('changes only heading on a horizontal drag and wraps across 180 degrees', () => {
    expect(shotButtonDrag(start, { x: 120, y: 102 }, null)).toEqual({ axis: 'aim', change: { aimMode: 'free', cueAngle: 176.4 } });
    expect(shotButtonDrag(start, { x: 80, y: 100 }, null).change).toEqual({ aimMode: 'free', cueAngle: 173.6 });
    expect(shotButtonDrag(start, { x: 206, y: 100 }, 'aim').change).toEqual({ aimMode: 'free', cueAngle: -175 });
  });
  it('starts fine adjustments without a jump at the tap threshold', () => {
    expect(shotButtonDrag(start, { x: 106, y: 100 }, null).change).toEqual({ aimMode: 'free', cueAngle: 175 });
    expect(shotButtonDrag(start, { x: 107, y: 100 }, 'aim').change).toEqual({ aimMode: 'free', cueAngle: 175.1 });
    expect(shotButtonDrag(start, { x: 100, y: 86 }, 'power').change).toEqual({ power: 51 });
  });
  it('keeps the first axis despite diagonal drift and returning to the start', () => {
    expect(shotButtonDrag(start, { x: 110, y: 0 }, 'aim').change).toEqual({ aimMode: 'free', cueAngle: 175.4 });
    expect(shotButtonDrag(start, { x: 0, y: 90 }, 'power').change).toEqual({ power: 51 });
    expect(shotButtonDrag(start, start, 'aim')).toEqual({ axis: 'aim', change: { aimMode: 'free', cueAngle: 175 } });
  });
});
