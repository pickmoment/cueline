import { distance, findRoutes, R, type Ball, type Mode, type Point } from './engine';
import { classifyKisses, kissRank, type KissSummary } from './kisses';
import { simulateShot, type ShotSettings, type ShotSimulation } from './simulation';
export type RecommendedShot = { kiss: KissSummary; id: string; settings: ShotSettings; points: Point[]; contacts: { point: Point; label: string; railPoint?: Point; kind: 'ball' | 'cushion' }[]; firstLabel: string; secondLabel: string; actualThickness: number; cushionCount: number; score: number };
export type SearchProgress = { checked: number; shots: RecommendedShot[] };
type Candidate = { settings: ShotSettings; loss: number };
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
function normalize(settings: ShotSettings): ShotSettings {
  let { tipX, tipY } = settings; const r = Math.hypot(tipX, tipY);
  if (r > .55) { tipX *= .55 / r; tipY *= .55 / r; }
  tipX = Math.round(tipX * 1000) / 1000; tipY = Math.round(tipY * 1000) / 1000;
  const roundedRadius = Math.hypot(tipX, tipY);
  if (roundedRadius > .55) { tipX *= .55 / roundedRadius; tipY *= .55 / roundedRadius; }
  return { ...settings, strokeBias: 0, aimMode: 'object', thickness: clamp(settings.thickness, .03, 1), power: clamp(Math.round(settings.power), 20, 90), tipX, tipY };
}
/** Distance to the unhit object after the required cushions, using the full physical trajectory. */
function missLoss(result: ShotSimulation, mode: Mode): number {
  if (result.foul) return 10000;
  const first = result.events.find(e => e.kind === 'ball' && result.objectHits.includes(e.ballId!));
  if (!first) return 8000;
  const other = result.frames[0].balls.find(b => b.id !== first.ballId && b.id !== 'cue' && (mode === '3' || b.id.startsWith('red')))!;
  const second = result.events.find(e => e.kind === 'ball' && e.ballId === other.id);
  let best = 7000, eventIndex = 0, cushions = 0;
  for (const frame of result.frames) {
    if (frame.time < first.time || (second && frame.time > second.time + 1e-8)) continue;
    while (eventIndex < result.events.length && result.events[eventIndex].time <= frame.time + 1e-8) {
      if (result.events[eventIndex].kind === 'cushion') cushions++;
      eventIndex++;
    }
    const target = frame.balls.find(b => b.id === other.id)!;
    const deficit = mode === '3' ? Math.max(0, 3 - cushions) : 0;
    best = Math.min(best, Math.max(0, distance(frame.balls[0], target) - 2 * R) + deficit * 200);
  }
  return best;
}
function recommendation(result: ShotSimulation, settings: ShotSettings, id: string): RecommendedShot {
  const firstId = result.objectHits[0], secondId = result.objectHits[1];
  const first = result.events.find(e => e.kind === 'ball' && e.ballId === firstId)!;
  const second = result.events.find(e => e.kind === 'ball' && e.ballId === secondId)!;
  const events = result.events.filter(e => e.time <= second.time + 1e-8);
  const frames = result.frames.filter(f => f.time <= second.time + 1e-8);
  const contacts = events.map(event => ({ point: event.position ?? result.frames.find(f => f.time >= event.time - 1e-8)!.balls[0], label: event.label, railPoint: event.railPosition, kind: event.kind }));
  const score = result.cushionCount * (result.cushionCount >= 3 ? 6 : 10) + settings.power * .12 + Math.hypot(settings.tipX, settings.tipY) * 25 + (1 - settings.thickness) * 12 + second.time;
  const kiss = classifyKisses(result.ballCollisions, result.frames[0].balls, second.time);
  return { kiss, id, settings, points: frames.filter((f, i) => f.collision || i % 3 === 0 || i === frames.length - 1).map(f => ({ x: f.balls[0].x, y: f.balls[0].y })), contacts, firstLabel: first.label, secondLabel: second.label, actualThickness: first.impact?.thickness ?? settings.thickness, cushionCount: result.cushionCount, score };
}
function distinct(a: RecommendedShot, b: RecommendedShot) {
  return a.kiss.kind !== b.kiss.kind || a.firstLabel !== b.firstLabel || a.contacts.filter(c => c.kind === 'cushion').map(c => c.label).join() !== b.contacts.filter(c => c.kind === 'cushion').map(c => c.label).join() || Math.abs(a.settings.thickness - b.settings.thickness) > .18 || Math.hypot(a.settings.tipX - b.settings.tipX, a.settings.tipY - b.settings.tipY) > .35;
}
/** Bounded deterministic search. Only shots that pass the same full solver as playback are returned. */
export function findRecommendedShots(balls: Ball[], mode: Mode, base: ShotSettings, options: { maxChecks?: number; onProgress?: (progress: SearchProgress) => void } = {}): SearchProgress {
  const maxChecks = options.maxChecks ?? 1600, seen = new Map<string, Candidate>();
  let checked = 0, shots: RecommendedShot[] = [], leaders: Candidate[] = [];
  function check(input: ShotSettings) {
    if (checked >= maxChecks) return;
    const settings = normalize(input);
    const key = [settings.targetId, settings.cutSide, settings.thickness.toFixed(5), settings.power, settings.tipX.toFixed(3), settings.tipY.toFixed(3)].join(':');
    if (seen.has(key)) return seen.get(key);
    checked++;
    const result = simulateShot(balls, mode, settings);
    const loss = result.success && !result.foul ? -100 : missLoss(result, mode);
    const candidate = { settings, loss }; seen.set(key, candidate);
    leaders.push(candidate); leaders.sort((a, b) => a.loss - b.loss); leaders = leaders.slice(0, 24);
    if (result.success && !result.foul && !result.truncated && !result.diagnostics.iterationLimits) {
      const next = recommendation(result, settings, `recommendation-${checked}`);
      const similar = shots.findIndex(old => !distinct(old, next));
      if (similar < 0) shots.push(next); else if (next.score < shots[similar].score) shots[similar] = next;
      shots.sort((a, b) => kissRank(a.kiss.kind) - kissRank(b.kiss.kind) || a.score - b.score); shots = shots.slice(0, 3);
    }
    if (checked % 24 === 0) options.onProgress?.({ checked, shots });
    return candidate;
  }
  const seeds = findRoutes(balls, mode);
  for (const route of seeds) for (const d of [0, -.05, .05, -.1, .1]) for (const power of [50, 65, 80]) {
    check({ ...base, aimMode: 'object', targetId: route.first, thickness: route.thickness + d, cutSide: route.cutSide < 0 ? -1 : 1, tipX: Math.sign(route.spin) * .35, tipY: Math.sign(route.follow) * .3, power });
  }
  const targets = balls.filter(b => mode === '3' ? b.id !== 'cue' : b.id.startsWith('red'));
  const tips = [[0, 0], [0, .35], [0, -.35], [-.35, .2], [.35, .2], [-.35, -.2], [.35, -.2]];
  for (const power of [50, 70, 85]) for (const thickness of [.2, .4, .6, .8, .95]) for (const target of targets) for (const cutSide of [-1, 1] as const) for (const [tipX, tipY] of tips) {
    check({ ...base, targetId: target.id, thickness, cutSide, tipX, tipY, power });
  }
  for (const scale of [1, .5, .25]) {
    const starts = leaders.slice(0, 12);
    for (const start of starts) {
      let best = start;
      for (let round = 0; round < 3; round++) {
        const before = best;
        for (const [field, step] of [['thickness', .04 * scale], ['power', 10 * scale], ['tipX', .12 * scale], ['tipY', .12 * scale]] as const) {
          for (const sign of [-1, 1]) { const trial = check({ ...best.settings, [field]: best.settings[field] + sign * step }); if (trial && trial.loss < best.loss) best = trial; }
        }
        if (best === before || checked >= maxChecks) break;
      }
    }
    if (checked >= maxChecks) break;
  }
  options.onProgress?.({ checked, shots });
  return { checked, shots };
}
