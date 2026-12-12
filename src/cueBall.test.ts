import { describe, expect, it } from 'vitest';
import { presets, validBalls, type Mode } from './engine';
import { selectedCueColor, selectCueBall } from './cueBall';
import { defaultShot, simulateShot } from './simulation';
const positionsByColor = (balls: typeof presets['3'][0]['balls']) => balls.map(b => `${b.color}:${b.x},${b.y}`).sort();
describe('cue ball selection', () => {
  it('switches white and yellow without moving physical balls and survives serialization in both games', () => {
    for (const mode of ['3', '4'] as Mode[]) {
      const original = presets[mode][0].balls, copy = structuredClone(original);
      for (const color of ['white', 'yellow'] as const) {
        const next = selectCueBall(original, mode, color);
        expect(selectedCueColor(next)).toBe(color);
        expect(validBalls(next, mode)).toBe(true);
        expect(positionsByColor(next)).toEqual(positionsByColor(original));
        expect(selectedCueColor(JSON.parse(JSON.stringify(next)))).toBe(color);
      }
      expect(original).toEqual(copy);
    }
  });
  it('strikes the selected yellow ball at its own position and allows white contact in three cushion', () => {
    const balls = selectCueBall(presets['3'][0].balls, '3', 'yellow');
    const result = simulateShot(balls, '3', { ...defaultShot, targetId: 'yellow', thickness: 1, tipX: 0, tipY: 0 });
    expect(balls[0].color).toBe('#f2c950');
    expect(result.frames[0].balls[0].x).toBeCloseTo(balls[0].x, 8);
    expect(result.frames[1].balls[0].y).toBeGreaterThan(balls[0].y);
    expect(result.events[0].ballId).toBe('yellow');
    expect(result.foul).toBe(false);
  });
  it('keeps four-ball opponent contact a foul when the chosen shooter is white', () => {
    const balls = selectCueBall(presets['4'][0].balls, '4', 'white');
    Object.assign(balls[0], { x: 150, y: 250 });
    Object.assign(balls[1], { x: 750, y: 80 });
    Object.assign(balls[2], { x: 800, y: 400 });
    Object.assign(balls[3], { x: 450, y: 250 });
    const result = simulateShot(balls, '4', { ...defaultShot, aimMode: 'free', cueAngle: 0, tipX: 0, tipY: 0 });
    expect(balls[0].color).toBe('#fffdf0');
    expect(balls[3].color).toBe('#f2c950');
    expect(result.events[0].ballId).toBe('white');
    expect(result.foul).toBe(true);
  });
});
