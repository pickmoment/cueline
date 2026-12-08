import { H, W, validBalls, type Ball, type Mode } from './engine';
import { advanceClothBall, BALL_RADIUS, clothCollisionTime, clothCushionTime, clothMotion, motionState, physicsParams, stationaryBall, strikeBall, TABLE_LENGTH, TABLE_WIDTH } from './physics';
import { shotDirection, type ShotEvent, type ShotSettings } from './simulation';

export type FirstContactPreview = { events: ShotEvent[]; duration: number };

/** Before first contact only the cue ball moves; solve its cloth phases directly. */
export function simulateFirstContact(balls: Ball[], mode: Mode, settings: ShotSettings): FirstContactPreview {
  if (!validBalls(balls, mode)) throw new Error('Invalid ball positions');
  const { dir } = shotDirection(balls, settings), params = physicsParams(settings.physics);
  const scale = TABLE_LENGTH / W;
  const bodies = balls.map(ball => stationaryBall(ball.x * scale, (H - ball.y) * scale));
  const cue = bodies[0];
  strikeBall(cue, dir.x, -dir.y, settings.tipX, settings.tipY, settings.power, params);
  let elapsed = 0;
  // Sliding and rolling each have constant acceleration. No frame/trace allocation is needed.
  for (let phase = 0; phase < 8 && elapsed < 60; phase++) {
    const state = motionState(cue);
    if (state === 'stationary' || state === 'spinning') break;
    const motion = clothMotion(cue, params), limit = Math.min(motion.transition, 60 - elapsed);
    let time = Infinity;
    let contact: { kind: 'ball'; index: number } | { kind: 'wall'; wall: ShotSettings['cushionWall']; label: string } | null = null;
    const wall = (position: number, velocity: number, acceleration: number, boundary: number, normal: number, name: ShotSettings['cushionWall'], label: string) => {
      const at = clothCushionTime(position, velocity, acceleration, boundary, normal, limit);
      if (at < time) { time = at; contact = { kind: 'wall', wall: name, label }; }
    };
    wall(cue.x, cue.vx, motion.ax, TABLE_LENGTH - BALL_RADIUS, 1, 'right', '오른쪽');
    wall(cue.x, cue.vx, motion.ax, BALL_RADIUS, -1, 'left', '왼쪽');
    wall(cue.y, cue.vy, motion.ay, TABLE_WIDTH - BALL_RADIUS, 1, 'top', '위');
    wall(cue.y, cue.vy, motion.ay, BALL_RADIUS, -1, 'bottom', '아래');
    for (let i = 1; i < bodies.length; i++) {
      const at = clothCollisionTime(cue, bodies[i], motion, { ax: 0, ay: 0, transition: Infinity }, limit);
      if (at < time) { time = at; contact = { kind: 'ball', index: i }; }
    }
    if (!contact || time > limit) {
      advanceClothBall(cue, limit, params); elapsed += limit;
      continue;
    }
    advanceClothBall(cue, time, params); elapsed += time;
    const hit = contact as { kind: 'ball'; index: number } | { kind: 'wall'; wall: ShotSettings['cushionWall']; label: string };
    if (hit.kind === 'ball') {
      const other = bodies[hit.index], speed = Math.hypot(cue.vx, cue.vy);
      const offset = speed > 1e-12 ? (cue.vx * (other.y - cue.y) - cue.vy * (other.x - cue.x)) / (speed * 2 * BALL_RADIUS) : 0;
      return { duration: elapsed, events: [{ time: elapsed, kind: 'ball', label: balls[hit.index].label, ballId: balls[hit.index].id, impact: { thickness: Math.max(0, Math.min(1, 1 - Math.abs(offset))), side: offset < 0 ? -1 : 1 } }] };
    }
    const position = { x: cue.x / scale, y: H - cue.y / scale }, vx = cue.vx / scale, vy = -cue.vy / scale;
    const extension = hit.wall === 'top' ? (-30 - position.y) / vy : hit.wall === 'bottom' ? (H + 30 - position.y) / vy : hit.wall === 'left' ? (-30 - position.x) / vx : (W + 30 - position.x) / vx;
    return { duration: elapsed, events: [{ time: elapsed, kind: 'cushion', label: hit.label, position, railPosition: { x: position.x + vx * extension, y: position.y + vy * extension } }] };
  }
  return { duration: elapsed, events: [] };
}
