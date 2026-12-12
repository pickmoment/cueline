import { H, W, validBalls, type Ball, type Mode } from './engine';
import { TABLE_LENGTH, TABLE_WIDTH, physicsParams, type PhysicsParams } from './physics';
import { defaultShot, simulateShot, type ShotSettings, type ShotSimulation } from './simulation';

type PositionObservation = { time: number; ballId: string; x: number; y: number };
type EventObservation = { time: number; kind: 'ball' | 'cushion'; label: string; occurrence: number };
type ValidationCase = { id: string; mode: Mode; balls: Ball[]; shot: ShotSettings; positions: PositionObservation[]; events: EventObservation[] };
type Source = { kind: 'measured' | 'synthetic'; description: string };
type Limits = { positionMaxM?: number; eventTimeMaxS?: number };
export type PhysicsValidationResult = {
  id: string; passed: boolean; complete: boolean;
  position: { count: number; rmseM: number; maxM: number } | null;
  eventTime: { count: number; rmseS: number; maxS: number } | null;
  missingEvents: string[];
};

function record(value: unknown, name: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${name}: expected an object`);
  return value as Record<string, unknown>;
}
function numeric(value: unknown, name: string, min = 0, max = Infinity): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw new Error(`${name}: expected a finite number in [${min}, ${max}]`);
  return value;
}
function string(value: unknown, name: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${name}: expected a nonempty string`);
  return value;
}
function array(value: unknown, name: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${name}: expected an array`);
  return value;
}
function supportedFields(value: Record<string, unknown>, keys: string[], name: string) {
  for (const key of Object.keys(value)) if (!keys.includes(key)) throw new Error(`${name}.${key}: unsupported field`);
}
function parseCase(value: unknown): ValidationCase {
  const c = record(value, 'case'), id = string(c.id, 'case.id');
  if (c.mode !== '3' && c.mode !== '4') throw new Error(`${id}.mode: expected 3 or 4 as a string`);
  const mode: Mode = c.mode, scale = W / TABLE_LENGTH;
  const ids = mode === '3' ? ['cue', 'red', 'yellow'] : ['cue', 'red', 'red2', 'white'];
  const initial = array(c.initial, `${id}.initial`).map(value => record(value, `${id}.initial ball`));
  if (initial.length !== ids.length || new Set(initial.map(ball => ball.id)).size !== ids.length) throw new Error(`${id}: unexpected or duplicate initial balls`);
  const balls = ids.map(ballId => {
    const b = initial.find(ball => ball.id === ballId);
    if (!b) throw new Error(`${id}: missing initial ball ${ballId}`);
    return { id: ballId, label: ballId, color: '#fff', x: numeric(b.x, `${id}.${ballId}.x`, 0, TABLE_LENGTH) * scale, y: H - numeric(b.y, `${id}.${ballId}.y`, 0, TABLE_WIDTH) * scale };
  });
  if (!validBalls(balls, mode)) throw new Error(`${id}: initial balls overlap or cross a cushion`);
  const shot = record(c.shot, `${id}.shot`);
  supportedFields(shot, ['cueAngle', 'power', 'tipX', 'tipY', 'physics'], `${id}.shot`);
  const tipX = numeric(shot.tipX, `${id}.shot.tipX`, -.55, .55), tipY = numeric(shot.tipY, `${id}.shot.tipY`, -.55, .55);
  if (Math.hypot(tipX, tipY) > .55 + 1e-12) throw new Error(`${id}: tip offset exceeds 0.55 radii`);
  const suppliedPhysics = shot.physics === undefined ? {} : record(shot.physics, `${id}.shot.physics`);
  const physics = physicsParams(suppliedPhysics as Partial<PhysicsParams>);
  for (const [key, value] of Object.entries(suppliedPhysics)) {
    if (!(key in physics) || physics[key as keyof PhysicsParams] !== value) throw new Error(`${id}.shot.physics.${key}: unsupported or out-of-range value`);
  }
  const positions = array(c.positions ?? [], `${id}.positions`).map(value => {
    const observation = record(value, `${id}.position`), ballId = string(observation.ballId, `${id}.position.ballId`);
    if (!ids.includes(ballId)) throw new Error(`${id}: unknown observed ball ${ballId}`);
    return { ballId, time: numeric(observation.time, `${id}.position.time`, 0, 60), x: numeric(observation.x, `${id}.position.x`, 0, TABLE_LENGTH), y: numeric(observation.y, `${id}.position.y`, 0, TABLE_WIDTH) };
  });
  const events: EventObservation[] = array(c.events ?? [], `${id}.events`).map(value => {
    const e = record(value, `${id}.event`);
    if (e.kind !== 'ball' && e.kind !== 'cushion') throw new Error(`${id}: unknown event kind`);
    const label = string(e.label, `${id}.event.label`);
    if (e.kind === 'ball' ? !ids.slice(1).includes(label) : !['left', 'right', 'top', 'bottom'].includes(label)) throw new Error(`${id}: unknown event label ${label}`);
    const occurrence = numeric(e.occurrence ?? 1, `${id}.event.occurrence`, 1);
    if (!Number.isInteger(occurrence)) throw new Error(`${id}: event occurrence must be an integer`);
    return { kind: e.kind, label, occurrence, time: numeric(e.time, `${id}.event.time`, 0, 60) };
  });
  if (!positions.length && !events.length) throw new Error(`${id}: at least one observation is required`);
  return { id, mode, balls, positions, events, shot: { ...defaultShot, aimMode: 'free', cueAngle: numeric(shot.cueAngle, `${id}.shot.cueAngle`, -360, 360), power: numeric(shot.power, `${id}.shot.power`, 0, 100), tipX, tipY, physics } };
}

/** Observations use metres from the bottom-left cushion nose; t=0 is tip impact. */
export function evaluatePhysicsDataset(input: unknown): { source: Source; limits: Limits; passed: boolean; results: PhysicsValidationResult[] } {
  const data = record(input, 'dataset');
  if (data.version !== 1) throw new Error('dataset.version: expected 1');
  const source = record(data.source, 'dataset.source');
  if (source.kind !== 'measured' && source.kind !== 'synthetic') throw new Error('dataset.source.kind: expected measured or synthetic');
  const description = string(source.description, 'dataset.source.description');
  const suppliedLimits = record(data.limits ?? {}, 'dataset.limits');
  supportedFields(suppliedLimits, ['positionMaxM', 'eventTimeMaxS'], 'dataset.limits');
  const limits: Limits = {};
  if (suppliedLimits.positionMaxM !== undefined) limits.positionMaxM = numeric(suppliedLimits.positionMaxM, 'limits.positionMaxM');
  if (suppliedLimits.eventTimeMaxS !== undefined) limits.eventTimeMaxS = numeric(suppliedLimits.eventTimeMaxS, 'limits.eventTimeMaxS');
  const cases = array(data.cases, 'dataset.cases').map(parseCase);
  if (!cases.length || new Set(cases.map(c => c.id)).size !== cases.length) throw new Error('dataset.cases: expected nonempty cases with unique ids');
  const results = cases.map(c => compareCase(c, simulateShot(c.balls, c.mode, c.shot), limits));
  return { source: { kind: source.kind, description }, limits, passed: results.every(result => result.passed), results };
}

function compareCase(c: ValidationCase, simulation: ShotSimulation, limits: Limits): PhysicsValidationResult {
  const scale = TABLE_LENGTH / W;
  const errors = c.positions.map(observation => {
    // Binary search keeps large video tracking datasets inexpensive. After a
    // complete shot ends, the last stationary position remains valid.
    const frames = simulation.frames;
    let lo = 0, hi = frames.length - 1;
    while (lo < hi) { const mid = (lo + hi) >>> 1; if (frames[mid].time < observation.time) lo = mid + 1; else hi = mid; }
    const after = frames[lo], before = frames[Math.max(0, lo - 1)];
    const fraction = after.time > before.time ? Math.max(0, Math.min(1, (observation.time - before.time) / (after.time - before.time))) : 0;
    const a = before.balls.find(ball => ball.id === observation.ballId)!, b = after.balls.find(ball => ball.id === observation.ballId)!;
    const x = (a.x + (b.x - a.x) * fraction) * scale, y = TABLE_WIDTH - (a.y + (b.y - a.y) * fraction) * scale;
    return Math.hypot(x - observation.x, y - observation.y);
  });
  const missingEvents: string[] = [], eventErrors: number[] = [];
  const wallLabels: Record<string, string> = { left: '왼쪽', right: '오른쪽', top: '위', bottom: '아래' };
  for (const observation of c.events) {
    const candidates = simulation.events.filter(event => event.kind === observation.kind && (event.kind === 'ball' ? event.ballId === observation.label : event.label === wallLabels[observation.label]));
    const actual = candidates[observation.occurrence - 1];
    if (!actual) missingEvents.push(`${observation.kind}:${observation.label}#${observation.occurrence}`);
    else eventErrors.push(Math.abs(actual.time - observation.time));
  }
  const rmse = (values: number[]) => Math.sqrt(values.reduce((sum, value) => sum + value * value, 0) / values.length);
  const maximum = (values: number[]) => values.reduce((max, value) => Math.max(max, value), 0);
  const position = errors.length ? { count: errors.length, rmseM: rmse(errors), maxM: maximum(errors) } : null;
  const eventTime = eventErrors.length ? { count: eventErrors.length, rmseS: rmse(eventErrors), maxS: maximum(eventErrors) } : null;
  const complete = !simulation.truncated && simulation.diagnostics.iterationLimits === 0;
  // A limit without observations cannot certify that metric.
  const passed = complete && missingEvents.length === 0
    && (limits.positionMaxM === undefined || position !== null && position.maxM <= limits.positionMaxM)
    && (limits.eventTimeMaxS === undefined || eventTime !== null && eventTime.maxS <= limits.eventTimeMaxS);
  return { id: c.id, passed, complete, position, eventTime, missingEvents };
}
