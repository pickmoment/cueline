/**
 * SI-unit planar rigid-sphere dynamics with three-axis angular velocity.
 * The cloth evolution, Han (2005) cushion equations, cue impulse/squirt and
 * Alciatore friction fit are adapted from pooltool (Apache-2.0), commit
 * 6004a1fdfe0261bb7e9310e2d5f5eff965f93626. This is a TypeScript adaptation:
 * planar positions, analytical friction transitions, separate CCD integrator.
 * See public/licenses/pooltool-Apache-2.0.txt and THIRD_PARTY_NOTICES.md.
 */
export type Quaternion = { w: number; x: number; y: number; z: number };
export type RigidBall = { x: number; y: number; vx: number; vy: number; wx: number; wy: number; wz: number; q: Quaternion };
export type PhysicsParams = {
  slidingFriction: number; rollingFriction: number; spinDeceleration: number;
  ballRestitution: number; ballFrictionScale: number; cushionRestitution: number;
  cushionFriction: number; cushionHeightRatio: number; cueMass: number; cueEndMass: number;
  solverHz: number;
};
export const TABLE_LENGTH = 2.84, TABLE_WIDTH = 1.42, BALL_RADIUS = .0615 / 2, BALL_MASS = .210, GRAVITY = 9.81;
export const defaultPhysics: PhysicsParams = {
  // Maintained, fast carom cloth; an explicit baseline, not a measured table.
  slidingFriction: .20, rollingFriction: .005, spinDeceleration: 10.9,
  ballRestitution: .95, ballFrictionScale: 1, cushionRestitution: .85,
  cushionFriction: .15, cushionHeightRatio: 1.27, cueMass: .54, cueEndMass: .006,
  solverHz: 360,
};
export function physicsParams(input?: Partial<PhysicsParams>): PhysicsParams {
  const ranges: Record<keyof PhysicsParams, [number, number]> = {
    slidingFriction: [.08, .4], rollingFriction: [.004, .035], spinDeceleration: [3, 25],
    ballRestitution: [.85, 1], ballFrictionScale: [0, 2], cushionRestitution: [.6, .95],
    cushionFriction: [0, .35], cushionHeightRatio: [1.1, 1.4], cueMass: [.4, .65], cueEndMass: [0, .02], solverHz: [360, 2880],
  };
  const result = { ...defaultPhysics };
  for (const key of Object.keys(result) as (keyof PhysicsParams)[]) {
    const value = input?.[key];
    if (typeof value === 'number' && Number.isFinite(value)) result[key] = Math.max(ranges[key][0], Math.min(ranges[key][1], value));
  }
  result.solverHz = Math.round(result.solverHz / 60) * 60;
  return result;
}
export function stationaryBall(x: number, y: number): RigidBall {
  return { x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, q: { w: 1, x: 0, y: 0, z: 0 } };
}
/** Spread usable stroke speeds through the middle range; blend into boost above 75%. */
export function cueSpeedForPower(power: number) {
  const fraction = Math.max(0, Math.min(100, power)) / 100;
  const strong = Math.max(0, (fraction - .75) / .25);
  return .25 + 6 * Math.pow(fraction, 1.5) + 3.75 * strong * strong * (3 - 2 * strong);
}
export function strikeBall(ball: RigidBall, dx: number, dy: number, tipX: number, tipY: number, power: number, params: PhysicsParams) {
  return strikeBallAtSpeed(ball, dx, dy, tipX, tipY, cueSpeedForPower(power), params);
}
/** Physical cue speed in m/s, independent of the user-facing power curve. */
export function strikeBallAtSpeed(ball: RigidBall, dx: number, dy: number, tipX: number, tipY: number, cueSpeed: number, params: PhysicsParams) {
  const norm = Math.hypot(tipX, tipY), scale = norm > .55 ? .55 / norm : 1;
  const a = tipX * scale, b = tipY * scale;
  const speed = 2 * cueSpeed / (1 + BALL_MASS / params.cueMass + 2.5 * (a * a + b * b));
  const squirt = params.cueEndMass === 0 ? 0 : Math.atan2(2.5 * a * Math.sqrt(1 - a * a), 1 + BALL_MASS / params.cueEndMass + 2.5 * (1 - a * a));
  const c = Math.cos(squirt), s = Math.sin(squirt);
  ball.vx = speed * (c * dx - s * dy); ball.vy = speed * (s * dx + c * dy);
  ball.wx = -2.5 * b * speed / BALL_RADIUS * dy;
  ball.wy = 2.5 * b * speed / BALL_RADIUS * dx;
  ball.wz = 2.5 * a * speed / BALL_RADIUS;
  return { cueSpeed, ballSpeed: speed, squirtDegrees: squirt * 180 / Math.PI };
}
export function contactSlip(ball: RigidBall) {
  return { x: ball.vx - BALL_RADIUS * ball.wy, y: ball.vy + BALL_RADIUS * ball.wx };
}
export function motionState(ball: RigidBall): 'sliding' | 'rolling' | 'spinning' | 'stationary' {
  const slip = contactSlip(ball);
  if (Math.hypot(slip.x, slip.y) > 1e-6) return 'sliding';
  if (Math.hypot(ball.vx, ball.vy) > 1e-6) return 'rolling';
  return Math.abs(ball.wz) > 1e-6 ? 'spinning' : 'stationary';
}
/** Exact velocity solution for Coulomb sliding → pure rolling → stationary. */
export function applyCloth(ball: RigidBall, dt: number, p: PhysicsParams) {
  const spinDrop = p.spinDeceleration * dt;
  ball.wz = Math.sign(ball.wz) * Math.max(0, Math.abs(ball.wz) - spinDrop);
  const slip = contactSlip(ball), slipSpeed = Math.hypot(slip.x, slip.y);
  let remaining = dt;
  if (slipSpeed > 1e-9) {
    const timeToRoll = 2 * slipSpeed / (7 * p.slidingFriction * GRAVITY);
    const elapsed = Math.min(remaining, timeToRoll);
    const delta = p.slidingFriction * GRAVITY * elapsed;
    const ux = slip.x / slipSpeed, uy = slip.y / slipSpeed;
    ball.vx -= delta * ux; ball.vy -= delta * uy;
    ball.wx -= 2.5 * delta / BALL_RADIUS * uy;
    ball.wy += 2.5 * delta / BALL_RADIUS * ux;
    remaining -= elapsed;
    if (elapsed >= timeToRoll - 1e-12) { ball.wx = -ball.vy / BALL_RADIUS; ball.wy = ball.vx / BALL_RADIUS; }
  }
  if (remaining > 0) {
    const speed = Math.hypot(ball.vx, ball.vy);
    const next = Math.max(0, speed - p.rollingFriction * GRAVITY * remaining);
    if (speed > 0) { ball.vx *= next / speed; ball.vy *= next / speed; }
    ball.wx = -ball.vy / BALL_RADIUS; ball.wy = ball.vx / BALL_RADIUS;
  }
}
export function driftBall(ball: RigidBall, dt: number) {
  ball.x += ball.vx * dt; ball.y += ball.vy * dt;
  const w = Math.hypot(ball.wx, ball.wy, ball.wz);
  if (w < 1e-12 || dt === 0) return;
  const half = w * dt / 2, factor = Math.sin(half) / w;
  const a = Math.cos(half), x = ball.wx * factor, y = ball.wy * factor, z = ball.wz * factor, q = ball.q;
  const result = { w: a * q.w - x * q.x - y * q.y - z * q.z, x: a * q.x + x * q.w + y * q.z - z * q.y, y: a * q.y - x * q.z + y * q.w + z * q.x, z: a * q.z + x * q.y - y * q.x + z * q.w };
  const norm = Math.hypot(result.w, result.x, result.y, result.z);
  ball.q = { w: result.w / norm, x: result.x / norm, y: result.y / norm, z: result.z / norm };
}
export function kineticEnergy(ball: RigidBall) {
  return .5 * BALL_MASS * (ball.vx ** 2 + ball.vy ** 2) + .2 * BALL_MASS * BALL_RADIUS ** 2 * (ball.wx ** 2 + ball.wy ** 2 + ball.wz ** 2);
}
/** Earliest contact during linear drift; no discrete overlap stepping/tunnelling. */
export function collisionTime(a: RigidBall, b: RigidBall, limit: number) {
  const x = b.x - a.x, y = b.y - a.y, vx = b.vx - a.vx, vy = b.vy - a.vy;
  const along = x * vx + y * vy;
  if (along >= -1e-12) return Infinity;
  const c = x * x + y * y - 4 * BALL_RADIUS ** 2;
  if (c <= 1e-12) return 0;
  const speed2 = vx * vx + vy * vy, disc = along * along - speed2 * c;
  if (disc < 0 || speed2 < 1e-15) return Infinity;
  const time = c / (-along + Math.sqrt(disc));
  return time >= -1e-10 && time <= limit + 1e-12 ? Math.max(0, time) : Infinity;
}
/** Coulomb tangential impulse, speed-dependent Alciatore friction, solid-sphere inertia. */
export function resolveBallCollision(a: RigidBall, b: RigidBall, p: PhysicsParams) {
  const dx = b.x - a.x, dy = b.y - a.y, distance = Math.hypot(dx, dy), nx = dx / distance, ny = dy / distance;
  const approaching = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (approaching <= 0) return;
  const tx = -ny, ty = nx;
  const slipT = (a.vx - b.vx) * tx + (a.vy - b.vy) * ty + BALL_RADIUS * (a.wz + b.wz);
  const slipZ = BALL_RADIUS * ((a.wx + b.wx) * ny - (a.wy + b.wy) * nx);
  const speed = Math.hypot(slipT, slipZ);
  const normalImpulse = (1 + p.ballRestitution) * approaching * BALL_MASS / 2;
  const mu = p.ballFrictionScale * (.009951 + .108 * Math.exp(-1.088 * speed));
  const tangentialImpulse = Math.min(mu * normalImpulse, speed * BALL_MASS / 7);
  const jt = speed > 0 ? tangentialImpulse * slipT / speed : 0, jz = speed > 0 ? tangentialImpulse * slipZ / speed : 0;
  const jx = normalImpulse * nx + jt * tx, jy = normalImpulse * ny + jt * ty;
  a.vx -= jx / BALL_MASS; a.vy -= jy / BALL_MASS; b.vx += jx / BALL_MASS; b.vy += jy / BALL_MASS;
  const rotational = 2.5 / (BALL_MASS * BALL_RADIUS);
  // Impulse on A is -J at +R*n, on B is +J at -R*n.
  const dwx = -rotational * ny * jz, dwy = rotational * nx * jz, dwz = -rotational * jt;
  a.wx += dwx; a.wy += dwy; a.wz += dwz; b.wx += dwx; b.wy += dwy; b.wz += dwz;
  // Vertical center motion is constrained by the cloth in this planar model.
}
/** Han (2005), eqs. 14–23. Outward horizontal normal (nx,ny); elevated cushion nose. */
export function resolveCushion(ball: RigidBall, nx: number, ny: number, p: PhysicsParams) {
  const tx = -ny, ty = nx;
  let vx = ball.vx * nx + ball.vy * ny, vy = ball.vx * tx + ball.vy * ty;
  let wx = ball.wx * nx + ball.wy * ny, wy = ball.wx * tx + ball.wy * ty, wz = ball.wz;
  if (vx <= 0) return;
  const sin = p.cushionHeightRatio - 1, cos = Math.sqrt(1 - sin * sin);
  const sx = vx * sin + BALL_RADIUS * wy;
  const sy = -vy - BALL_RADIUS * wz * cos + BALL_RADIUS * wx * sin;
  const normalImpulse = (1 + p.cushionRestitution) * vx * cos * BALL_MASS;
  const slip = Math.hypot(sx, sy), tangentImpulse = Math.min(slip * BALL_MASS / 3.5, p.cushionFriction * normalImpulse);
  const px = slip > 0 ? tangentImpulse * sx / slip : 0, py = slip > 0 ? tangentImpulse * sy / slip : 0;
  const PX = -px * sin - normalImpulse * cos, PY = py, PZ = px * cos - normalImpulse * sin;
  vx += PX / BALL_MASS; vy += PY / BALL_MASS;
  const rotational = 2.5 / (BALL_MASS * BALL_RADIUS);
  wx -= rotational * PY * sin; wy += rotational * (PX * sin - PZ * cos); wz += rotational * PY * cos;
  ball.vx = vx * nx + vy * tx; ball.vy = vx * ny + vy * ty;
  ball.wx = wx * nx + wy * tx; ball.wy = wx * ny + wy * ty; ball.wz = wz;
}
export function rotatedSpots(q: Quaternion) {
  return [{ x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 }].map(v => {
    const tx = 2 * (q.y * v.z - q.z * v.y), ty = 2 * (q.z * v.x - q.x * v.z), tz = 2 * (q.x * v.y - q.y * v.x);
    return { x: v.x + q.w * tx + q.y * tz - q.z * ty, y: v.y + q.w * ty + q.z * tx - q.x * tz, z: v.z + q.w * tz + q.x * ty - q.y * tx };
  }).filter(v => v.z > .05);
}

export type ClothMotion = { ax: number; ay: number; transition: number };
/** Acceleration is constant within a sliding or rolling phase. */
export function clothMotion(ball: RigidBall, p: PhysicsParams): ClothMotion {
  const slipX = ball.vx - BALL_RADIUS * ball.wy, slipY = ball.vy + BALL_RADIUS * ball.wx;
  const slip = Math.hypot(slipX, slipY);
  if (slip > 1e-9) {
    const deceleration = p.slidingFriction * GRAVITY;
    return { ax: -deceleration * slipX / slip, ay: -deceleration * slipY / slip, transition: slip / (3.5 * deceleration) };
  }
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 1e-12) {
    const deceleration = p.rollingFriction * GRAVITY;
    return { ax: -deceleration * ball.vx / speed, ay: -deceleration * ball.vy / speed, transition: speed / deceleration };
  }
  return { ax: 0, ay: 0, transition: Infinity };
}

/** Exact cloth displacement, including phase changes and the instant a ball stops. */
export function advanceClothBall(ball: RigidBall, dt: number, p: PhysicsParams) {
  let remaining = dt;
  while (remaining > 1e-12) {
    const motion = clothMotion(ball, p);
    const elapsed = Math.min(remaining, motion.transition);
    const x = ball.x + ball.vx * elapsed + .5 * motion.ax * elapsed * elapsed;
    const y = ball.y + ball.vy * elapsed + .5 * motion.ay * elapsed * elapsed;
    const wx = ball.wx, wy = ball.wy, wz = ball.wz;
    applyCloth(ball, elapsed, p);
    // Midpoint rotation avoids displaying the new angular speed over the whole interval.
    const nextWx = ball.wx, nextWy = ball.wy, nextWz = ball.wz;
    ball.wx = (wx + nextWx) / 2; ball.wy = (wy + nextWy) / 2; ball.wz = (wz + nextWz) / 2;
    driftBall(ball, elapsed);
    ball.x = x; ball.y = y;
    ball.wx = nextWx; ball.wy = nextWy; ball.wz = nextWz;
    remaining -= elapsed;
  }
}

/** Real roots on a bounded interval. Derivative roots split it into monotonic spans. */
function unitRoots(coefficients: number[]): number[] {
  const c = [...coefficients];
  while (c.length > 1 && Math.abs(c.at(-1)!) < 1e-20) c.pop();
  if (c.length < 2) return [];
  if (c.length === 2) {
    const root = -c[0] / c[1];
    return root >= 0 && root <= 1 ? [root] : [];
  }
  const evaluate = (x: number) => c.reduceRight((value, a) => value * x + a, 0);
  const critical = unitRoots(c.slice(1).map((a, i) => a * (i + 1)));
  const boundaries = [0, ...critical, 1], roots: number[] = [];
  for (let i = 1; i < boundaries.length; i++) {
    let lo = boundaries[i - 1], hi = boundaries[i], left = evaluate(lo);
    const right = evaluate(hi);
    if (Math.abs(left) < 1e-16) roots.push(lo);
    if (left * right >= 0) continue;
    for (let j = 0; j < 40; j++) {
      const mid = (lo + hi) / 2, value = evaluate(mid);
      if (value * left > 0) { lo = mid; left = value; } else { hi = mid; }
    }
    roots.push((lo + hi) / 2);
  }
  if (Math.abs(evaluate(1)) < 1e-16) roots.push(1);
  return roots;
}

/** Swept sphere contact on parabolic cloth trajectories, limited to one motion phase. */
export function clothCollisionTime(a: RigidBall, b: RigidBall, ma: ClothMotion, mb: ClothMotion, limit: number) {
  const x = b.x - a.x, y = b.y - a.y;
  const vx = b.vx - a.vx, vy = b.vy - a.vy;
  const ax = mb.ax - ma.ax, ay = mb.ay - ma.ay;
  const c = x * x + y * y - 4 * BALL_RADIUS ** 2;
  if (c <= 1e-12 && x * vx + y * vy < -1e-12) return 0;
  // A conservative broad phase avoids solving a quartic for separated balls.
  const speed2 = vx * vx + vy * vy;
  const closest = speed2 > 0 ? Math.max(0, Math.min(limit, -(x * vx + y * vy) / speed2)) : 0;
  const reach = 2 * BALL_RADIUS + .5 * Math.hypot(ax, ay) * limit * limit;
  if ((x + vx * closest) ** 2 + (y + vy * closest) ** 2 > reach * reach + 1e-14) return Infinity;
  if (ax === 0 && ay === 0) return collisionTime(a, b, limit);
  const ux = vx * limit, uy = vy * limit, qx = .5 * ax * limit * limit, qy = .5 * ay * limit * limit;
  const roots = unitRoots([c, 2 * (x * ux + y * uy), ux * ux + uy * uy + 2 * (x * qx + y * qy), 2 * (ux * qx + uy * qy), qx * qx + qy * qy]);
  for (const root of roots) {
    const t = root * limit;
    const dx = x + vx * t + .5 * ax * t * t, dy = y + vy * t + .5 * ay * t * t;
    if (dx * (vx + ax * t) + dy * (vy + ay * t) < -1e-12) return t;
  }
  return Infinity;
}

/** Exact rail arrival under constant acceleration within the current cloth phase. */
export function clothCushionTime(position: number, velocity: number, acceleration: number, boundary: number, normal: number, limit: number) {
  const distance = (boundary - position) * normal;
  if (velocity * normal <= 0 && acceleration * normal <= 0) return Infinity;
  if (distance > Math.abs(velocity) * limit + .5 * Math.abs(acceleration) * limit * limit + 1e-12) return Infinity;
  if (distance <= 1e-12 && velocity * normal > 1e-12) return 0;
  const roots = unitRoots([position - boundary, velocity * limit, .5 * acceleration * limit * limit]);
  const root = roots.find(t => (velocity + acceleration * t * limit) * normal > 1e-12);
  return root === undefined ? Infinity : root * limit;
}
