import { describe, it, expect } from 'vitest';
import { findRoutes, presets, validBalls, W, H, R } from './engine';
import type { Mode } from './engine';
describe('billiard teaching routes', () => {
  for (const mode of ['3', '4'] as Mode[]) for (const preset of presets[mode]) {
    it(`finds valid ${mode}-ball routes for ${preset.name}`, () => {
      const routes = findRoutes(preset.balls, mode);
      expect(routes.length).toBeGreaterThan(0);
      for (const route of routes) {
        if (mode === '3') expect(route.cushions.length).toBeGreaterThanOrEqual(3);
        expect(route.points.length).toBe(route.cushions.length + 3);
        expect(route.thickness).toBeGreaterThan(0);
        for (const point of route.points) {
          expect(point.x).toBeGreaterThanOrEqual(R - .001);
          expect(point.x).toBeLessThanOrEqual(W - R + .001);
          expect(point.y).toBeGreaterThanOrEqual(R - .001);
          expect(point.y).toBeLessThanOrEqual(H - R + .001);
        }
        const last = route.points.at(-1)!;
        const target = preset.balls.find(b => b.id !== 'cue' && b.id !== route.first && (mode === '3' || b.id.startsWith('red')))!;
        expect(Math.hypot(last.x - target.x, last.y - target.y)).toBeCloseTo(2 * R, 4);
      }
    });
  }
  it('rejects malformed, overlapping and out-of-bounds shared positions', () => {
    expect(validBalls(null, '3')).toBe(false);
    expect(validBalls(presets['3'][0].balls.map(b => ({ ...b, x: -1 })), '3')).toBe(false);
    expect(findRoutes(presets['3'][0].balls.map(b => ({ ...b, x: 100, y: 100 })), '3')).toEqual([]);
  });
});

describe('four-ball obstacle clearance', () => {
  it('never recommends a cue path through the opponent white ball', () => {
    for (const preset of presets['4']) {
      const white = preset.balls.find(b => b.id === 'white')!;
      for (const route of findRoutes(preset.balls, '4')) {
        for (let i = 1; i < route.points.length; i++) {
          const a = route.points[i - 1], b = route.points[i];
          const dx = b.x - a.x, dy = b.y - a.y;
          const t = Math.max(0, Math.min(1, ((white.x - a.x) * dx + (white.y - a.y) * dy) / (dx * dx + dy * dy)));
          expect(Math.hypot(a.x + t * dx - white.x, a.y + t * dy - white.y)).toBeGreaterThanOrEqual(2 * R - .001);
        }
      }
    }
  });
});

describe('opening ball layouts', () => {
  it('places the three-cushion object balls on the head and foot spots', () => {
    const balls = presets['3'][0].balls;
    expect(validBalls(balls, '3')).toBe(true);
    expect(balls[0]).toMatchObject({ color: '#fffdf0', x: W / 4 });
    expect((balls[0].y - H / 2) * 2.84 / W).toBeCloseTo(.1825, 10);
    expect(balls[1]).toMatchObject({ x: W * .75, y: H / 2 });
    expect(balls[2]).toMatchObject({ x: W / 4, y: H / 2 });
  });
  it('starts four-ball with two reds on their spots and the opponent behind the foot spot', () => {
    const balls = presets['4'][0].balls;
    expect(validBalls(balls, '4')).toBe(true);
    expect(balls[0]).toMatchObject({ color: '#fffdf0', x: W / 4 });
    expect(balls[1]).toMatchObject({ x: W / 4, y: H / 2 });
    expect(balls[2]).toMatchObject({ x: W * .75, y: H / 2 });
    expect(balls[3]).toMatchObject({ color: '#f2c950', x: W * .875, y: H / 2 });
  });
});
