import type { Point } from './engine';

/** A screen-space anchor beside the rear half of the cue, clear of its drag handles. */
export function cueControlAnchor(cue: Point, butt: Point): Point {
  const dx = butt.x - cue.x, dy = butt.y - cue.y;
  const length = Math.hypot(dx, dy) || 1;
  let nx = -dy / length, ny = dx / length;
  if (!dx && !dy) ny = 1;
  if (ny < 0 || (ny === 0 && nx < 0)) { nx = -nx; ny = -ny; }
  return { x: (cue.x + butt.x) / 2 + nx * 66, y: (cue.y + butt.y) / 2 + ny * 66 };
}

/** Place screen-space controls near the cue without covering balls or cue handles. */
export function tableControlPosition(width: number, height: number, preferred: Point, obstacles: Point[], size = { width: 208, height: 70 }) {
  const controlWidth = Math.min(size.width, Math.max(0, width - 12)), controlHeight = size.height;
  const fit = (x: number, y: number) => ({
    x: Math.max(6, Math.min(Math.max(6, width - controlWidth - 6), x - controlWidth / 2)),
    y: Math.max(6, Math.min(Math.max(6, height - controlHeight - 6), y - controlHeight / 2)),
  });
  const candidates = [preferred];
  for (const radius of [70, 120, 180]) for (let i = 0; i < 12; i++) {
    candidates.push({ x: preferred.x + Math.cos(i * Math.PI / 6) * radius, y: preferred.y + Math.sin(i * Math.PI / 6) * radius });
  }
  candidates.push({ x: controlWidth / 2 + 6, y: controlHeight / 2 + 6 }, { x: width - controlWidth / 2 - 6, y: controlHeight / 2 + 6 }, { x: controlWidth / 2 + 6, y: height - controlHeight / 2 - 6 }, { x: width - controlWidth / 2 - 6, y: height - controlHeight / 2 - 6 });
  const score = ({ x, y }: Point) => {
    const distance = (x + controlWidth / 2 - preferred.x) ** 2 + (y + controlHeight / 2 - preferred.y) ** 2;
    return distance + obstacles.reduce((sum, p) => {
      const dx = Math.max(x - p.x, 0, p.x - x - controlWidth);
      const dy = Math.max(y - p.y, 0, p.y - y - controlHeight);
      return sum + Math.max(0, 30 - Math.hypot(dx, dy)) ** 2 * 10000;
    }, 0);
  };
  return candidates.map(p => fit(p.x, p.y)).reduce((best, p) => score(p) < score(best) ? p : best);
}

/** Reserve finger travel around the shoot button, even when the cue is off-screen. */
export type FeltBounds = { left: number; top: number; right: number; bottom: number };
export function shotButtonPosition(width: number, height: number, cue: Point, butt: Point, aim: Point, obstacles: Point[], felt?: FeltBounds): Point {
  const size = { width: 52, height: 84 }; // Includes power and stroke labels below the button.
  // The generic placer already reserves 6px. Add enough room for a drag on each side.
  const insetX = Math.min(42, Math.max(0, (width - size.width - 12) / 2));
  const insetY = Math.min(42, Math.max(0, (height - size.height - 12) / 2));
  let minX = insetX + 6, maxX = width - insetX - size.width - 6;
  let minY = insetY + 6, maxY = height - insetY - size.height - 6;
  if (felt) {
    // Keep the circular button 18 screen pixels inside the cushion. Include the
    // labels in the felt clearance where space permits; on shallow tables only
    // the labels may extend beyond the felt. Rail clearance outranks drag reserve.
    for (const gap of [18, 10, 6]) {
      const left = Math.max(6, felt.left + gap), right = Math.min(width - size.width - 6, felt.right - gap - size.width);
      const top = Math.max(6, felt.top + gap), bottom = Math.min(height - size.height - 6, felt.bottom - gap - 52);
      if (left > right || top > bottom) continue;
      const fullBottom = Math.min(bottom, felt.bottom - gap - size.height);
      const labelBottom = fullBottom >= top ? fullBottom : bottom;
      const safeLeft = Math.max(minX, left), safeRight = Math.min(maxX, right);
      const safeTop = Math.max(minY, top), safeBottom = Math.min(maxY, labelBottom);
      [minX, maxX] = safeLeft <= safeRight ? [safeLeft, safeRight] : [left, right];
      [minY, maxY] = safeTop <= safeBottom ? [safeTop, safeBottom] : [top, labelBottom];
      break;
    }
  }
  const origin = { x: minX - 6, y: minY - 6 };
  const safeWidth = maxX - minX + size.width + 12, safeHeight = maxY - minY + size.height + 12;
  const local = (point: Point) => ({ x: point.x - origin.x, y: point.y - origin.y });
  const preferred = local(cueControlAnchor(cue, butt));
  // Search around the nearest reachable anchor instead of an off-screen cue butt.
  preferred.x = Math.max(6 + size.width / 2, Math.min(safeWidth - 6 - size.width / 2, preferred.x));
  preferred.y = Math.max(6 + size.height / 2, Math.min(safeHeight - 6 - size.height / 2, preferred.y));
  const blocked = obstacles.map(local);
  // Protect the shaft between its handles as well as the handles themselves.
  const steps = Math.max(1, Math.ceil(Math.hypot(aim.x - butt.x, aim.y - butt.y) / 16));
  for (let i = 0; i <= steps; i++) {
    blocked.push(local({ x: butt.x + (aim.x - butt.x) * i / steps, y: butt.y + (aim.y - butt.y) * i / steps }));
  }
  const position = tableControlPosition(safeWidth, safeHeight, preferred, blocked, size);
  return { x: position.x + origin.x, y: position.y + origin.y };
}
