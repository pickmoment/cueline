import { distance, H, R, W, type Ball, type Point } from './engine';

/** Preserve ball roles/colors while generating a bounded, separated table layout. */
export function randomBallLayout(balls: Ball[], random = Math.random): Ball[] {
  const margin = R + 16, clearance = 2 * R + 16;
  const placed: Ball[] = [];
  const free = (point: Point) => placed.every(ball => distance(ball, point) >= clearance);
  for (const ball of balls) {
    let position: Point | undefined;
    for (let attempt = 0; attempt < 64; attempt++) {
      const point = { x: margin + random() * (W - 2 * margin), y: margin + random() * (H - 2 * margin) };
      if (free(point)) { position = point; break; }
    }
    // Deterministic fallback prevents retry loops, even with a constant RNG.
    if (!position) {
      for (let row = 0; row < 3 && !position; row++) for (let column = 0; column < 6 && !position; column++) {
        const point = { x: margin + (column + .5) * (W - 2 * margin) / 6, y: margin + (row + .5) * (H - 2 * margin) / 3 };
        if (free(point)) position = point;
      }
    }
    if (!position) throw new Error('Unable to place billiard balls.');
    placed.push({ ...ball, ...position });
  }
  return placed;
}
