import { resolveContacts, touchingContacts } from './contacts';
import { advanceSupportedBall, supportedClothStep } from './supportedCloth';
import { H, R, W, validBalls, type Ball, type Mode, type Point } from './engine';
import { TABLE_LENGTH, TABLE_WIDTH, BALL_RADIUS, advanceClothBall, clothCollisionTime, clothCushionTime, clothMotion, defaultPhysics, motionState, physicsParams, stationaryBall, strikeBall, type PhysicsParams, type Quaternion } from './physics';

export type ShotSettings = { strokeBias?: number; aimMode: 'object' | 'cushion' | 'free'; cueAngle?: number; cushionWall: 'top' | 'bottom' | 'left' | 'right'; cushionPosition: number; targetId: string; thickness: number; cutSide: -1 | 1; tipX: number; tipY: number; power: number; physics?: PhysicsParams };
export type ShotEvent = { time: number; kind: 'cushion' | 'ball'; label: string; ballId?: string; position?: Point; railPosition?: Point; impact?: { thickness: number; side: -1 | 1 } };
export type BallCollision = { time: number; ballIds: [string, string]; position: Point };
export type ShotSoundEvent = { time: number; kind: 'ball' | 'cushion'; speed: number };
export type MotionBall = Ball & { rotation?: Quaternion; motion?: ReturnType<typeof motionState>; speed?: number };
export type ShotFrame = { time: number; balls: MotionBall[]; collision?: boolean };
export type AimFeedback = { status: 'hit' | 'miss' | 'blocked' | 'short'; thickness: number | null; side: -1 | 1; firstBallLabel?: string };
export type ShotSimulation = { aimFeedback: AimFeedback | null; frames: ShotFrame[]; events: ShotEvent[]; ballCollisions: BallCollision[]; soundEvents: ShotSoundEvent[]; traces: { id: string; color: string; points: Point[] }[]; duration: number; aim: Point; cushionCount: number; objectHits: string[]; success: boolean; foul: boolean; truncated: boolean; diagnostics: { solverHz: number; collisionCount: number; iterationLimits: number; initialBallSpeed: number; initialCueSpeed: number; squirtDegrees: number } };
export const defaultShot: ShotSettings = { strokeBias: 0, aimMode: 'object', cushionWall: 'bottom', cushionPosition: 60, targetId: 'red', thickness: .5, cutSide: 1, tipX: 0, tipY: 0, power: 50, physics: defaultPhysics };

export function shotDirection(balls: Ball[], settings: ShotSettings) {
  const cue = balls[0];
  if (settings.aimMode === 'free') {
    const angle = (settings.cueAngle ?? 0) * Math.PI / 180;
    const dir = { x: Math.cos(angle), y: Math.sin(angle) };
    const tx = dir.x > 1e-9 ? (W - R - cue.x) / dir.x : dir.x < -1e-9 ? (R - cue.x) / dir.x : Infinity;
    const ty = dir.y > 1e-9 ? (H - R - cue.y) / dir.y : dir.y < -1e-9 ? (R - cue.y) / dir.y : Infinity;
    let travel = Math.max(0, Math.min(tx, ty));
    for (const ball of balls.slice(1)) {
      const x = ball.x - cue.x, y = ball.y - cue.y, along = x * dir.x + y * dir.y;
      const perpendicular2 = x * x + y * y - along * along;
      if (along > 0 && perpendicular2 <= 4 * R * R) {
        const near = along - Math.sqrt(Math.max(0, 4 * R * R - perpendicular2));
        if (near >= 0 && near < travel) travel = near;
      }
    }
    return { dir, aim: { x: cue.x + dir.x * travel, y: cue.y + dir.y * travel } };
  }
  if (settings.aimMode === 'cushion') {
    const t = Math.max(.02, Math.min(.98, settings.cushionPosition / 100));
    const aim = settings.cushionWall === 'top' ? { x: W * t, y: R } : settings.cushionWall === 'bottom' ? { x: W * t, y: H - R } : settings.cushionWall === 'left' ? { x: R, y: H * t } : { x: W - R, y: H * t };
    const d = Math.hypot(aim.x - cue.x, aim.y - cue.y) || 1;
    return { aim, dir: { x: (aim.x - cue.x) / d, y: (aim.y - cue.y) / d } };
  }
  const target = balls.find(b => b.id === settings.targetId) || balls[1];
  const distance = Math.hypot(target.x - cue.x, target.y - cue.y);
  const offset = Math.min(.98, Math.max(0, 1 - settings.thickness)) * settings.cutSide;
  const angle = Math.atan2(target.y - cue.y, target.x - cue.x) + Math.asin(Math.min(.999, 2 * R * offset / distance));
  const dir = { x: Math.cos(angle), y: Math.sin(angle) };
  const along = (target.x - cue.x) * dir.x + (target.y - cue.y) * dir.y;
  const contact = Math.max(0, along - Math.sqrt(Math.max(0, 4 * R * R - (distance * distance - along * along))));
  return { dir, aim: { x: cue.x + dir.x * contact, y: cue.y + dir.y * contact } };
}


/** Orthographic overlap of the selected target along the current cue axis, before squirt. */
export function aimedThickness(balls: Ball[], settings: ShotSettings) {
  const { dir } = shotDirection(balls, settings), cue = balls[0];
  const target = balls.find(ball => ball.id === settings.targetId) || balls[1];
  const x = target.x - cue.x, y = target.y - cue.y;
  const offset = (dir.y * x - dir.x * y) / (2 * R);
  return { thickness: x * dir.x + y * dir.y > 0 ? Math.max(0, 1 - Math.abs(offset)) : 0, side: (offset < 0 ? -1 : 1) as -1 | 1 };
}

/** Preview describes actual first contact, not the uncorrected geometric aiming line. */
export function describeAim(balls: Ball[], settings: ShotSettings, frames: ShotFrame[], events: ShotEvent[]): AimFeedback | null {
  if (settings.aimMode === 'cushion') return null;
  const first = events[0];
  if (first?.kind === 'ball') {
    if (first.ballId === settings.targetId && first.impact) return { status: 'hit', thickness: first.impact.thickness, side: first.impact.side };
    return { status: 'blocked', thickness: null, side: settings.cutSide, firstBallLabel: first.label };
  }
  if (!first) return { status: 'short', thickness: null, side: settings.cutSide };
  const target = balls.find(ball => ball.id === settings.targetId) || balls[1];
  let closest = Infinity, side = settings.cutSide;
  for (let i = 1; i < frames.length && frames[i].time <= first.time + 1e-9; i++) {
    const a = frames[i - 1].balls[0], b = frames[i].balls[0];
    const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy);
    if (length < 1e-9) continue;
    const t = Math.max(0, Math.min(1, ((target.x - a.x) * dx + (target.y - a.y) * dy) / (length * length)));
    const x = target.x - a.x - t * dx, y = target.y - a.y - t * dy, distance = Math.hypot(x, y);
    if (distance < closest) { closest = distance; side = dy * x - dx * y < 0 ? -1 : 1; }
  }
  return { status: 'miss', thickness: 0, side };
}

/** SI rigid spheres: analytical free travel, constrained support steps and swept contacts. */
export function simulateShot(balls: Ball[], mode: Mode, settings: ShotSettings): ShotSimulation {
  if (!validBalls(balls, mode)) throw new Error('Invalid ball positions');
  const { dir, aim } = shotDirection(balls, settings), params = physicsParams(settings.physics);
  const scale = TABLE_LENGTH / W;
  const state = balls.map(ball => stationaryBall(ball.x * scale, (H - ball.y) * scale));
  const initial = strikeBall(state[0], dir.x, -dir.y, settings.tipX, settings.tipY, settings.power, params);
  const snapshot = (): MotionBall[] => state.map((body, i) => ({ ...balls[i], x: Math.max(R, Math.min(W - R, body.x / scale)), y: Math.max(R, Math.min(H - R, H - body.y / scale)), rotation: { ...body.q }, motion: motionState(body), speed: Math.hypot(body.vx, body.vy) }));
  const frames: ShotFrame[] = [{ time: 0, balls: snapshot() }], events: ShotEvent[] = [], ballCollisions: BallCollision[] = [], soundEvents: ShotSoundEvent[] = [], objectHits: string[] = [];
  let cushions = 0, cushionCount = 0, foul = false, success = false, time = 0, collisionCount = 0, iterationLimits = 0;
  const dt = 1 / params.solverHz, maxTime = 60, maxSteps = params.solverHz * maxTime;
  const recordFrame = (at: number, collision = false) => {
    const last = frames.at(-1)!;
    if (Math.abs(last.time - at) < 1e-10 && at > 0) { last.balls = snapshot(); last.collision ||= collision; }
    else frames.push({ time: at, balls: snapshot(), collision });
  };
  for (let step = 0; step < maxSteps; step++) {
    let remaining = dt, used = 0, iterations = 0;
    while (remaining > 1e-12) {
      let motions = state.map(body => clothMotion(body, params));
      const interval = Math.min(remaining, ...motions.map(motion => motion.transition));
      const supported = supportedClothStep(state, motions, interval, params);
      if (supported) {
        motions = supported.motions;
        if (!supported.converged) iterationLimits++;
      }
      const advance = (elapsed: number) => state.forEach((body, i) => {
        if (supported) advanceSupportedBall(body, supported.rates[i], elapsed);
        else advanceClothBall(body, elapsed, params);
      });
      let nextTime = interval + 1;
      let collision: { kind: 'ball' | 'wall'; i: number; j: number; nx: number; ny: number; label: string } | null = null;
      for (let i = 0; i < state.length; i++) {
        const a = state[i];
        const considerWall = (t: number, nx: number, ny: number, label: string) => {
          if (t >= -1e-10 && t <= interval + 1e-12 && Math.max(0, t) < nextTime) { nextTime = Math.max(0, t); collision = { kind: 'wall', i, j: -1, nx, ny, label }; }
        };
        const m = motions[i];
        considerWall(clothCushionTime(a.x, a.vx, m.ax, TABLE_LENGTH - BALL_RADIUS, 1, interval), 1, 0, '오른쪽');
        considerWall(clothCushionTime(a.x, a.vx, m.ax, BALL_RADIUS, -1, interval), -1, 0, '왼쪽');
        considerWall(clothCushionTime(a.y, a.vy, m.ay, TABLE_WIDTH - BALL_RADIUS, 1, interval), 0, 1, '위');
        considerWall(clothCushionTime(a.y, a.vy, m.ay, BALL_RADIUS, -1, interval), 0, -1, '아래');
        for (let j = i + 1; j < state.length; j++) {
          const t = clothCollisionTime(a, state[j], motions[i], motions[j], interval);
          if (t < nextTime) { nextTime = t; collision = { kind: 'ball', i, j, nx: 0, ny: 0, label: balls[j].label }; }
        }
      }
      if (!collision || nextTime > interval) {
        advance(interval);
        used += interval; remaining = Math.max(0, remaining - interval);
        continue;
      }
      advance(nextTime);
      used += nextTime; remaining = Math.max(0, remaining - nextTime);
      const at = step * dt + used;
      const contacts = touchingContacts(state);
      const incoming = state.map(body => ({ ...body }));
      const resolved = resolveContacts(state, contacts, params);
      if (!resolved.converged) iterationLimits++;
      // Record every simultaneous impact from the same pre-impact state.
      // At a shared timestamp rail contacts precede ball contacts for cushion counting.
      const ordered = resolved.active.map(index => contacts[index]).sort((a, b) => Number(b.kind === 'wall') - Number(a.kind === 'wall'));
      for (const simultaneous of ordered) {
        const contact = simultaneous.kind === 'wall'
          ? { ...simultaneous, label: simultaneous.nx > 0 ? '오른쪽' : simultaneous.nx < 0 ? '왼쪽' : simultaneous.ny > 0 ? '위' : '아래' }
          : simultaneous;
        const a = incoming[contact.i];
        collisionCount++;
        if (contact.kind === 'wall') {
          const incomingVx = a.vx, incomingVy = a.vy;
          soundEvents.push({ time: at, kind: 'cushion', speed: Math.max(0, a.vx * contact.nx + a.vy * contact.ny) });
          // Keep round-off at exact boundaries from generating a duplicate event.
          state[contact.i].x = a.x = Math.max(BALL_RADIUS, Math.min(TABLE_LENGTH - BALL_RADIUS, a.x));
          state[contact.i].y = a.y = Math.max(BALL_RADIUS, Math.min(TABLE_WIDTH - BALL_RADIUS, a.y));
          if (contact.i === 0) {
            cushions++;
            const position = { x: a.x / scale, y: H - a.y / scale };
            const vx = incomingVx / scale, vy = -incomingVy / scale;
            // A resting rail support can carry impulse without an incoming ray.
            let railPosition: Point | undefined;
            if (incomingVx * contact.nx + incomingVy * contact.ny > 1e-12) {
              const extension = contact.label === '위' ? (-30 - position.y) / vy : contact.label === '아래' ? (H + 30 - position.y) / vy : contact.label === '왼쪽' ? (-30 - position.x) / vx : (W + 30 - position.x) / vx;
              railPosition = { x: position.x + vx * extension, y: position.y + vy * extension };
            }
            events.push({ time: at, kind: 'cushion', label: contact.label, position, railPosition });
          }
        } else {
          const b = incoming[contact.j];
          ballCollisions.push({ time: at, ballIds: [balls[contact.i].id, balls[contact.j].id], position: { x: (a.x + b.x) / (2 * scale), y: H - (a.y + b.y) / (2 * scale) } });
          const incomingX = a.vx - b.vx, incomingY = a.vy - b.vy;
          const speed = Math.hypot(incomingX, incomingY);
          soundEvents.push({ time: at, kind: 'ball', speed: Math.max(0, (incomingX * (b.x - a.x) + incomingY * (b.y - a.y)) / (2 * BALL_RADIUS)) });
          const signedOffset = speed > 1e-12 ? (incomingX * (b.y - a.y) - incomingY * (b.x - a.x)) / (speed * 2 * BALL_RADIUS) : 0;
          const impact = { thickness: Math.max(0, Math.min(1, 1 - Math.abs(signedOffset))), side: (signedOffset < 0 ? -1 : 1) as -1 | 1 };
          if (contact.i === 0) {
            const id = balls[contact.j].id;
            events.push({ time: at, kind: 'ball', label: balls[contact.j].label, ballId: id, impact });
            if (id === 'white') foul = true;
            const isTarget = mode === '3' ? id !== 'white' : id.startsWith('red');
            if (isTarget && !objectHits.includes(id)) {
              objectHits.push(id);
              if (objectHits.length === 2) { cushionCount = cushions; success = mode === '4' || cushions >= 3; }
            }
          }
        }
      }
      recordFrame(at, true);
      if (++iterations >= 24) { iterationLimits++; for (const body of state) advanceClothBall(body, remaining, params); used += remaining; remaining = 0; }
    }
    for (const body of state) {
      body.x = Math.max(BALL_RADIUS, Math.min(TABLE_LENGTH - BALL_RADIUS, body.x));
      body.y = Math.max(BALL_RADIUS, Math.min(TABLE_WIDTH - BALL_RADIUS, body.y));
    }
    time = (step + 1) * dt;
    const moving = state.some(body => motionState(body) !== 'stationary');
    if ((step + 1) % (params.solverHz / 60) === 0 || !moving || step + 1 === maxSteps) recordFrame(time);
    if (!moving) break;
  }
  const traces = balls.map((ball, i) => ({ id: ball.id, color: ball.color, points: frames.filter((frame, index) => frame.collision || index % 3 === 0 || index === frames.length - 1).map(frame => ({ x: frame.balls[i].x, y: frame.balls[i].y })) }));
  return { aimFeedback: describeAim(balls, settings, frames, events), frames, events, ballCollisions, soundEvents, traces, duration: time, aim, cushionCount: objectHits.length === 2 ? cushionCount : cushions, objectHits, success: success && !foul, foul, truncated: time >= maxTime, diagnostics: { solverHz: params.solverHz, collisionCount, iterationLimits, initialBallSpeed: initial.ballSpeed, initialCueSpeed: initial.cueSpeed, squirtDegrees: initial.squirtDegrees } };
}
