import { describe, expect, it } from 'vitest';
import { cueControlAnchor, tableControlPosition } from './tableControlPosition';

describe('on-table control placement', () => {
  it('keeps the shoot button and stroke presets inside portrait and landscape stages', () => {
    for (const [width, height] of [[300, 180], [370, 450], [556, 300], [1400, 580]]) {
      for (const preferred of [{ x: -100, y: -100 }, { x: width + 100, y: height + 100 }, { x: width / 2, y: height / 2 }]) {
        const position = tableControlPosition(width, height, preferred, []);
        expect(position.x).toBeGreaterThanOrEqual(6);
        expect(position.y).toBeGreaterThanOrEqual(6);
        expect(position.x + 208).toBeLessThanOrEqual(width - 6);
        expect(position.y + 70).toBeLessThanOrEqual(height - 6);
      }
    }
  });
  it('keeps the vertical stroke column and shoot button inside a rotated phone table', () => {
    for (const preferred of [{ x: -100, y: 20 }, { x: 370, y: 600 }]) {
      const position = tableControlPosition(370, 450, preferred, [], { width: 64, height: 220 });
      expect(position.x).toBeGreaterThanOrEqual(6);
      expect(position.y).toBeGreaterThanOrEqual(6);
      expect(position.x + 64).toBeLessThanOrEqual(364);
      expect(position.y + 220).toBeLessThanOrEqual(444);
    }
  });
  it('moves away from a cue ball or handle at the preferred location', () => {
    const preferred = { x: 500, y: 250 };
    const position = tableControlPosition(1000, 500, preferred, [preferred]);
    const dx = Math.max(position.x - preferred.x, 0, preferred.x - position.x - 208);
    const dy = Math.max(position.y - preferred.y, 0, preferred.y - position.y - 70);
    expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual(30);
  });
});

describe('persistent shot panel placement', () => {
  it('keeps the full shot panel inside portrait and landscape stages', () => {
    for (const [width, height, panelHeight] of [[370, 420, 152], [556, 300, 152], [300, 168, 152]]) {
      for (const preferred of [{ x: 0, y: 0 }, { x: width, y: height }]) {
        const position = tableControlPosition(width, height, preferred, [], { width: 248, height: panelHeight });
        expect(position.x).toBeGreaterThanOrEqual(6); expect(position.y).toBeGreaterThanOrEqual(6);
        expect(position.x + 248).toBeLessThanOrEqual(width - 6);
        expect(position.y + panelHeight).toBeLessThanOrEqual(height - 6);
      }
    }
  });
});

describe('cue-side shoot button', () => {
  it('stays beside the cue in horizontal, vertical and rotated views', () => {
    const cue = { x: 200, y: 200 };
    for (const butt of [{ x: 100, y: 200 }, { x: 300, y: 200 }, { x: 200, y: 100 }, { x: 200, y: 300 }]) {
      const anchor = cueControlAnchor(cue, butt);
      const midpoint = { x: (cue.x + butt.x) / 2, y: (cue.y + butt.y) / 2 };
      expect(Math.hypot(anchor.x - midpoint.x, anchor.y - midpoint.y)).toBeCloseTo(66);
      expect((anchor.x - midpoint.x) * (butt.x - cue.x) + (anchor.y - midpoint.y) * (butt.y - cue.y)).toBeCloseTo(0);
      const position = tableControlPosition(400, 400, anchor, [cue, butt], { width: 52, height: 52 });
      expect(position.x + 26).toBeCloseTo(anchor.x);
      expect(position.y + 26).toBeCloseTo(anchor.y);
    }
  });
  it('keeps the compact button reachable at table edges', () => {
    for (const cue of [{ x: 0, y: 0 }, { x: 308, y: 552 }]) {
      const butt = { x: cue.x - 50, y: cue.y - 50 };
      const position = tableControlPosition(308, 552, cueControlAnchor(cue, butt), [cue, butt], { width: 52, height: 52 });
      expect(position.x).toBeGreaterThanOrEqual(6);
      expect(position.y).toBeGreaterThanOrEqual(6);
      expect(position.x + 52).toBeLessThanOrEqual(302);
      expect(position.y + 52).toBeLessThanOrEqual(546);
    }
  });
});
