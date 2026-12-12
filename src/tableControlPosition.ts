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
