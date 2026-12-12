import type { Point } from './engine';

export type PanelRect = Point & { width: number; height: number };
export type CueSegment = { start: Point; end: Point };
export type FloatingPanel = { size: { width: number; height: number }; preferred: Point; current: Point };

export function panelsOverlap(a: PanelRect, b: PanelRect, gap = 8) {
  return a.x < b.x + b.width + gap && a.x + a.width + gap > b.x && a.y < b.y + b.height + gap && a.y + a.height + gap > b.y;
}

/** Exact segment/expanded-rectangle intersection also protects the cue's handles. */
export function panelCoversCue(rect: PanelRect, segment: CueSegment, clearance = 24) {
  let near = 0, far = 1;
  for (const axis of ['x', 'y'] as const) {
    const delta = segment.end[axis] - segment.start[axis];
    const low = rect[axis] - clearance;
    const high = rect[axis] + (axis === 'x' ? rect.width : rect.height) + clearance;
    if (Math.abs(delta) < 1e-8) {
      if (segment.start[axis] < low || segment.start[axis] > high) return false;
    } else {
      const a = (low - segment.start[axis]) / delta, b = (high - segment.start[axis]) / delta;
      near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b));
      if (near > far) return false;
    }
  }
  return true;
}

/** Keep panels at the edges, with hard exclusion for cue, balls and other UI. */
export function placeFloatingPanels(width: number, height: number, panels: FloatingPanel[], cue: CueSegment | null, balls: Point[], blocked: PanelRect[]): (PanelRect | null)[] {
  const options = panels.map(panel => {
    const { size, preferred, current } = panel;
    const maxX = width - size.width - 8, maxY = height - size.height - 8;
    if (maxX < 8 || maxY < 8) return [];
    const points: Point[] = [current, preferred];
    for (let x = 8; x <= maxX; x += 24) points.push({ x, y: 8 }, { x, y: maxY });
    for (let y = 8; y <= maxY; y += 24) points.push({ x: 8, y }, { x: maxX, y });
    points.push({ x: maxX, y: 8 }, { x: maxX, y: maxY });
    const seen = new Set<string>();
    return points.map(point => ({ ...point, ...size })).filter(rect => {
      const key = `${rect.x},${rect.y}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return rect.x >= 8 && rect.y >= 8 && rect.x <= maxX && rect.y <= maxY
        && (!cue || !panelCoversCue(rect, cue))
        && !blocked.some(obstacle => panelsOverlap(rect, obstacle))
        && !balls.some(ball => panelCoversCue(rect, { start: ball, end: ball }, 18));
    }).map(rect => ({
      rect,
      cost: Math.hypot(rect.x - preferred.x, rect.y - preferred.y)
        + (rect.x === current.x && rect.y === current.y ? 0 : 48),
    })).sort((a, b) => a.cost - b.cost);
  });
  let best: (PanelRect | null)[] = [], bestCost = Infinity;
  const search = (index: number, placed: (PanelRect | null)[], cost: number) => {
    if (cost >= bestCost) return;
    if (index === panels.length) { best = [...placed]; bestCost = cost; return; }
    for (const option of options[index]) {
      if (placed.some(rect => rect && panelsOverlap(rect, option.rect))) continue;
      search(index + 1, [...placed, option.rect], cost + option.cost);
    }
    // On exceptionally small screens, temporarily hide rather than cover the cue.
    search(index + 1, [...placed, null], cost + 1e6);
  };
  search(0, [], 0);
  return best;
}
