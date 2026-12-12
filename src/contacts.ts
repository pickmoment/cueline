import { BALL_MASS, BALL_RADIUS, TABLE_LENGTH, TABLE_WIDTH, kineticEnergy, resolveBallCollision, resolveCushion, type PhysicsParams, type RigidBall } from './physics';

export type Contact = { kind: 'ball'; i: number; j: number } | { kind: 'wall'; i: number; nx: number; ny: number };
const contactTolerance = 1e-9; // metres; geometry tolerance, not a time window for merging impacts.
const velocityKeys = ['vx', 'vy', 'wx', 'wy', 'wz'] as const;

/** Include resting contacts: an impact can transmit through a touching ball into a rail. */
export function touchingContacts(balls: RigidBall[]): Contact[] {
  const contacts: Contact[] = [];
  for (let i = 0; i < balls.length; i++) {
    const a = balls[i];
    if (a.x >= TABLE_LENGTH - BALL_RADIUS - contactTolerance) contacts.push({ kind: 'wall', i, nx: 1, ny: 0 });
    if (a.x <= BALL_RADIUS + contactTolerance) contacts.push({ kind: 'wall', i, nx: -1, ny: 0 });
    if (a.y >= TABLE_WIDTH - BALL_RADIUS - contactTolerance) contacts.push({ kind: 'wall', i, nx: 0, ny: 1 });
    if (a.y <= BALL_RADIUS + contactTolerance) contacts.push({ kind: 'wall', i, nx: 0, ny: -1 });
    for (let j = i + 1; j < balls.length; j++) {
      if (Math.hypot(balls[j].x - a.x, balls[j].y - a.y) <= 2 * BALL_RADIUS + contactTolerance) contacts.push({ kind: 'ball', i, j });
    }
  }
  return contacts;
}

/**
 * Keep the upstream single-contact models. Connected simultaneous contacts use
 * a coupled planar impulse solve (normal restitution + Coulomb friction cones).
 * Every Jacobi iteration reads the same velocities, so array order cannot pick
 * a winner. The elevated rail geometry is retained; vertical centre motion is
 * still constrained. This is a rigid-contact approximation, not rubber deformation.
 */
export function resolveContacts(balls: RigidBall[], contacts: Contact[], p: PhysicsParams): { active: number[]; converged: boolean } {
  const pending = new Set(contacts.map((_, index) => index)), active: number[] = [];
  let converged = true;
  while (pending.size) {
    const first = pending.values().next().value!;
    const group: number[] = [], members = new Set<number>([contacts[first].i]);
    if (contacts[first].kind === 'ball') members.add(contacts[first].j);
    let added = true;
    while (added) {
      added = false;
      for (const index of pending) {
        const c = contacts[index];
        if (!members.has(c.i) && !(c.kind === 'ball' && members.has(c.j))) continue;
        pending.delete(index); group.push(index); members.add(c.i);
        if (c.kind === 'ball') members.add(c.j);
        added = true;
      }
    }
    if (group.length === 1) {
      const index = group[0], c = contacts[index], a = balls[c.i];
      if (c.kind === 'ball') {
        const b = balls[c.j];
        if ((a.vx - b.vx) * (b.x - a.x) + (a.vy - b.vy) * (b.y - a.y) <= 1e-12) continue;
        resolveBallCollision(a, b, p);
      } else {
        if (a.vx * c.nx + a.vy * c.ny <= 1e-12) continue;
        resolveCushion(a, c.nx, c.ny, p);
      }
      active.push(index);
      continue;
    }
    const result = solveCoupled(balls, group.map(index => contacts[index]), p);
    active.push(...result.active.map(index => group[index]));
    converged &&= result.converged;
  }
  return { active: active.sort((a, b) => a - b), converged };
}

/** Zero-restitution impulses approximate the forces maintaining resting contacts. */
export function constrainRestingContacts(balls: RigidBall[], contacts: Contact[], p: PhysicsParams) {
  return solveCoupled(balls, contacts, p, true);
}

export function contactApproach(balls: RigidBall[], contact: Contact) {
  const a = balls[contact.i];
  if (contact.kind === 'wall') return a.vx * contact.nx + a.vy * contact.ny;
  const b = balls[contact.j], distance = Math.hypot(b.x - a.x, b.y - a.y);
  return ((a.vx - b.vx) * (b.x - a.x) + (a.vy - b.vy) * (b.y - a.y)) / distance;
}

function solveCoupled(balls: RigidBall[], contacts: Contact[], p: PhysicsParams, inelastic = false) {
  const size = balls.length * 5;
  const inverseMass = Array.from({ length: size }, (_, i) => i % 5 < 2 ? 1 / BALL_MASS : 2.5 / (BALL_MASS * BALL_RADIUS ** 2));
  const velocity = balls.flatMap(ball => velocityKeys.map(key => ball[key]));
  const rows: number[][] = [], targets: number[] = [], friction: number[] = [];
  const dot = (a: number[], b: number[]) => a.reduce((sum, value, i) => sum + value * b[i], 0);
  for (const contact of contacts) {
    const normal = Array<number>(size).fill(0), tangent = [...normal], vertical = [...normal];
    const a = balls[contact.i], offset = contact.i * 5;
    let restitution: number, mu: number;
    if (contact.kind === 'ball') {
      const b = balls[contact.j], distance = Math.hypot(b.x - a.x, b.y - a.y);
      const nx = (b.x - a.x) / distance, ny = (b.y - a.y) / distance, other = contact.j * 5;
      normal[offset] = nx; normal[offset + 1] = ny;
      normal[other] = -nx; normal[other + 1] = -ny;
      tangent[offset] = -ny; tangent[offset + 1] = nx; tangent[offset + 4] = BALL_RADIUS;
      tangent[other] = ny; tangent[other + 1] = -nx; tangent[other + 4] = BALL_RADIUS;
      for (const base of [offset, other]) { vertical[base + 2] = BALL_RADIUS * ny; vertical[base + 3] = -BALL_RADIUS * nx; }
      restitution = p.ballRestitution;
      mu = p.ballFrictionScale * (.009951 + .108 * Math.exp(-1.088 * Math.hypot(dot(tangent, velocity), dot(vertical, velocity))));
    } else {
      const { nx, ny } = contact, sin = p.cushionHeightRatio - 1, cos = Math.sqrt(1 - sin * sin);
      normal[offset] = cos * nx; normal[offset + 1] = cos * ny;
      tangent[offset] = sin * nx; tangent[offset + 1] = sin * ny;
      tangent[offset + 2] = -BALL_RADIUS * ny; tangent[offset + 3] = BALL_RADIUS * nx;
      vertical[offset] = ny; vertical[offset + 1] = -nx;
      vertical[offset + 2] = BALL_RADIUS * sin * nx; vertical[offset + 3] = BALL_RADIUS * sin * ny; vertical[offset + 4] = -BALL_RADIUS * cos;
      // Han's normal impulse with vertical translation constrained to the cloth.
      restitution = (1 + p.cushionRestitution) * cos * cos - 1;
      mu = p.cushionFriction;
    }
    rows.push(normal, tangent, vertical);
    targets.push(inelastic ? 0 : -restitution * Math.max(0, dot(normal, velocity)), 0, 0);
    friction.push(mu);
  }
  const initial = rows.map(row => dot(row, velocity));
  const matrix = rows.map(a => rows.map(b => a.reduce((sum, value, i) => sum + value * inverseMass[i] * b[i], 0)));
  const diagonal = matrix.map((row, i) => {
    const base = i - i % 3;
    return i % 3 === 0 ? row[i] : Math.max(matrix[base + 1][base + 1], matrix[base + 2][base + 2]);
  });
  // Use one tangential scale per friction disk so its projection stays isotropic.
  // Bound the Jacobi step using the absolute row sums of D^-1 K.
  const relaxation = .9 / Math.max(...matrix.map((row, i) => row.reduce((sum, value) => sum + Math.abs(value), 0) / diagonal[i]));
  let impulse = rows.map(() => 0), converged = false;
  const project = (current: number[], step: number) => {
    const next = current.map((value, i) => value + step * (initial[i] - dot(matrix[i], current) - targets[i]) / diagonal[i]);
    for (let c = 0; c < contacts.length; c++) {
      const i = c * 3;
      next[i] = Math.max(0, next[i]);
      const limit = friction[c] * next[i], magnitude = Math.hypot(next[i + 1], next[i + 2]);
      if (magnitude > limit) { next[i + 1] *= limit / magnitude; next[i + 2] *= limit / magnitude; }
    }
    return next;
  };
  for (let iteration = 0; iteration < 2048; iteration++) {
    const next = project(impulse, relaxation);
    impulse = next;
    // An unrelaxed projected residual tests the constraints, not just small steps.
    if (iteration % 8 === 7) {
      const check = project(impulse, 1);
      if (check.every((value, i) => Math.abs(value - impulse[i]) * diagonal[i] < 1e-12)) { converged = true; break; }
    }
  }
  const beforeEnergy = balls.reduce((sum, ball) => sum + kineticEnergy(ball), 0);
  for (let i = 0; i < size; i++) {
    balls[Math.floor(i / 5)][velocityKeys[i % 5]] = velocity[i] - inverseMass[i] * rows.reduce((sum, row, j) => sum + row[i] * impulse[j], 0);
  }
  const afterEnergy = balls.reduce((sum, ball) => sum + kineticEnergy(ball), 0);
  // Mixed restitution/friction in a rigid contact network can be inconsistent.
  // Surface this through the existing incomplete-shot path, never count it as valid.
  converged &&= afterEnergy <= beforeEnergy + 1e-9;
  return { active: contacts.flatMap((_, i) => impulse[i * 3] > 1e-12 ? [i] : []), converged };
}
