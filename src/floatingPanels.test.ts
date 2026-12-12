import { describe, expect, it } from 'vitest';
import { panelCoversCue, panelsOverlap, placeFloatingPanels } from './floatingPanels';

const cue = { start: { x: 0, y: 100 }, end: { x: 300, y: 100 } };
describe('floating table panels', () => {
  it('protects the entire shaft and handles, including diagonal and vertical cues', () => {
    const box = { x: 100, y: 80, width: 100, height: 80 };
    expect(panelCoversCue(box, cue)).toBe(true);
    expect(panelCoversCue(box, { start: { x: 150, y: 0 }, end: { x: 150, y: 300 } })).toBe(true);
    expect(panelCoversCue(box, { start: { x: 0, y: 0 }, end: { x: 300, y: 300 } })).toBe(true);
    expect(panelCoversCue(box, { start: { x: 0, y: 40 }, end: { x: 300, y: 40 } })).toBe(false);
    expect(panelCoversCue(box, { start: { x: 0, y: 60 }, end: { x: 300, y: 60 } })).toBe(true);
  });
  it('fits both panels without covering cue, balls, toolbar or one another', () => {
    for (const [width, height] of [[320, 568], [390, 844], [844, 390], [1200, 800]]) {
      for (const y of [60, height / 2, height - 60]) {
        const cue = { start: { x: 40, y }, end: { x: width - 40, y } };
        const toolbar = { x: width - 192, y: 8, width: 184, height: 44 };
        const panels = [{ width: 280, height: 122 }, { width: 300, height: 118 }].map((size, i) => ({
          size, preferred: { x: 8, y: i ? 60 : height - size.height - 8 }, current: { x: 8, y: i ? 60 : height - size.height - 8 },
        }));
        const placed = placeFloatingPanels(width, height, panels, cue, [{ x: width / 2, y: height / 2 }], [toolbar]);
        expect(placed.every(Boolean)).toBe(true);
        for (const rect of placed) {
          expect(rect).not.toBeNull();
          if (!rect) continue;
          expect(panelCoversCue(rect, cue)).toBe(false);
          expect(panelsOverlap(rect, toolbar)).toBe(false);
          expect(rect.x).toBeGreaterThanOrEqual(8);
          expect(rect.y).toBeGreaterThanOrEqual(8);
          expect(rect.x + rect.width).toBeLessThanOrEqual(width - 8);
          expect(rect.y + rect.height).toBeLessThanOrEqual(height - 8);
        }
        expect(panelsOverlap(placed[0]!, placed[1]!)).toBe(false);
      }
    }
  });
  it('keeps a safe current position stable and hides instead of covering the cue if no space exists', () => {
    const panel = { size: { width: 280, height: 122 }, preferred: { x: 8, y: 8 }, current: { x: 8, y: 8 } };
    expect(placeFloatingPanels(400, 600, [panel], null, [], [])[0]).toMatchObject({ x: 8, y: 8 });
    expect(placeFloatingPanels(300, 150, [panel], cue, [], [])).toEqual([null]);
  });
});
