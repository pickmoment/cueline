import { describe, expect, it } from 'vitest';
import { cueControlAnchor, shotButtonPosition, tableControlPosition } from './tableControlPosition';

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


describe('shoot button drag clearance', () => {
  it('keeps the button and its labels clear of all four cushions in either orientation', () => {
    for (const [width, height, felt] of [
      [1000, 600, { left: 60, top: 70, right: 940, bottom: 510 }],
      [360, 650, { left: 40, top: 45, right: 320, bottom: 605 }],
    ] as const) {
      for (const cue of [{ x: felt.left, y: felt.top }, { x: felt.right, y: felt.bottom }, { x: felt.right, y: felt.top }, { x: felt.left, y: felt.bottom }]) {
        const butt = { x: cue.x - 120, y: cue.y - 80 }, aim = { x: cue.x + 70, y: cue.y + 60 };
        const position = shotButtonPosition(width, height, cue, butt, aim, [cue], felt);
        expect(position.x).toBeGreaterThanOrEqual(felt.left + 18);
        expect(position.x + 52).toBeLessThanOrEqual(felt.right - 18);
        expect(position.y).toBeGreaterThanOrEqual(felt.top + 18);
        expect(position.y + 84).toBeLessThanOrEqual(felt.bottom - 18);
      }
    }
  });
  it('prioritises cushion clearance over the drag reserve on a shallow table', () => {
    const felt = { left: 40, top: 60, right: 460, bottom: 160 };
    const position = shotButtonPosition(500, 220, { x: 80, y: 80 }, { x: -20, y: 80 }, { x: 180, y: 80 }, [], felt);
    expect(position.y).toBeGreaterThanOrEqual(felt.top + 18);
    expect(position.y + 52).toBeLessThanOrEqual(felt.bottom - 18);
    expect(position.y + 84).toBeLessThanOrEqual(214);
  });
  it('retains a visible gap when a tiny stage cannot fit the normal cushion margin', () => {
    const felt = { left: 10, top: 20.5, right: 170, bottom: 99.5 };
    const position = shotButtonPosition(180, 120, { x: 15, y: 25 }, { x: -70, y: 25 }, { x: 100, y: 25 }, [], felt);
    expect(position.x).toBeGreaterThanOrEqual(felt.left + 6);
    expect(position.y).toBeGreaterThanOrEqual(felt.top + 6);
    expect(position.x + 52).toBeLessThanOrEqual(felt.right - 6);
    expect(position.y + 52).toBeLessThanOrEqual(felt.bottom - 6);
    expect(position.y + 84).toBeLessThanOrEqual(114);
  });
  it('reserves room to drag in every direction at all screen edges and corners', () => {
    for (const [width, height] of [[308, 552], [556, 250], [1280, 580]]) {
      for (const cue of [
        { x: 0, y: 0 }, { x: width, y: 0 }, { x: 0, y: height }, { x: width, y: height },
        { x: width / 2, y: 0 }, { x: width / 2, y: height }, { x: 0, y: height / 2 }, { x: width, y: height / 2 },
      ]) {
        const direction = { x: width / 2 - cue.x, y: height / 2 - cue.y };
        const length = Math.hypot(direction.x, direction.y);
        const butt = { x: cue.x - direction.x / length * 100, y: cue.y - direction.y / length * 100 };
        const aim = { x: cue.x + direction.x / length * 90, y: cue.y + direction.y / length * 90 };
        const position = shotButtonPosition(width, height, cue, butt, aim, [cue]);
        expect(position.x).toBeGreaterThanOrEqual(48);
        expect(position.y).toBeGreaterThanOrEqual(48);
        expect(position.x + 52).toBeLessThanOrEqual(width - 48);
        expect(position.y + 84).toBeLessThanOrEqual(height - 48);
      }
    }
  });
  it('avoids a long cue shaft even when neither handle is near the preferred button', () => {
    const cue = { x: 350, y: 250 }, butt = { x: 100, y: 250 }, aim = { x: 450, y: 250 };
    const preferred = cueControlAnchor(cue, butt);
    // Another ball blocks the normal anchor and would previously push the button onto the cue.
    const position = shotButtonPosition(600, 500, cue, butt, aim, [cue, preferred]);
    const overlapsShaft = position.x < 450 && position.x + 52 > 100 && position.y < 250 && position.y + 84 > 250;
    expect(overlapsShaft).toBe(false);
    const dx = Math.max(position.x - preferred.x, 0, preferred.x - position.x - 52);
    const dy = Math.max(position.y - preferred.y, 0, preferred.y - position.y - 68);
    expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual(30);
  });
  it('reduces the drag reserve on a very short stage while keeping the whole control visible', () => {
    const position = shotButtonPosition(180, 120, { x: 0, y: 0 }, { x: -100, y: 0 }, { x: 90, y: 0 }, []);
    expect(position.x).toBeGreaterThanOrEqual(6);
    expect(position.y).toBeGreaterThanOrEqual(6);
    expect(position.x + 52).toBeLessThanOrEqual(174);
    expect(position.y + 84).toBeLessThanOrEqual(114);
  });
});
