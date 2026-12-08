import { describe, expect, it } from 'vitest';
import { presets, validBalls } from './engine';
import { defaultShot, shotDirection, simulateShot } from './simulation';
import { prepareNextShot } from './nextShot';
describe('shooting from the visible position', () => {
  it('continues from a completed physical shot without carrying previous motion into the next strike', () => {
    const original = presets['3'][0].balls, first = simulateShot(original, '3', defaultShot);
    const originalCopy = original.map(b => ({ ...b }));
    const visible = first.frames.at(-1)!.balls;
    const next = prepareNextShot(original, visible, '3', defaultShot)!;
    expect(next).not.toBeNull();
    expect(validBalls(next.balls, '3')).toBe(true);
    expect(next.balls.map(b => [b.x, b.y])).toEqual(visible.map(b => [b.x, b.y]));
    expect(next.balls[0]).not.toHaveProperty('rotation');
    expect(shotDirection(next.balls, next.settings).dir.x).toBeCloseTo(shotDirection(original, defaultShot).dir.x, 9);
    const second = simulateShot(next.balls, '3', next.settings);
    expect(second.frames[0].balls.slice(1).every(b => b.speed === 0)).toBe(true);
    expect(original).toEqual(originalCopy);
  });
  it('does not start a new shot from overlapping interpolated balls', () => {
    const original = presets['3'][0].balls;
    const overlap = original.map(b => ({ ...b })); overlap[1].x = overlap[0].x; overlap[1].y = overlap[0].y;
    expect(prepareNextShot(original, overlap, '3', defaultShot)).toBeNull();
  });
});
