import { describe, expect, it } from 'vitest';
import example from './fixtures/physics-validation-example.json';
import { evaluatePhysicsDataset } from './physicsValidation';

describe('physics measurement validation', () => {
  it('matches independent analytic positions and rail arrival in SI units', () => {
    const report = evaluatePhysicsDataset(example);
    expect(report.passed).toBe(true);
    expect(report.source.kind).toBe('synthetic');
    expect(report.results[0].position!.count).toBe(2);
    expect(report.results[0].position!.maxM).toBeLessThan(1e-10);
    expect(report.results[0].eventTime!.maxS).toBeLessThan(1e-9);
  });

  it('reports position errors in metres and rejects a threshold violation', () => {
    const data = structuredClone(example);
    data.cases[0].positions[0].x += .01;
    const report = evaluatePhysicsDataset(data), result = report.results[0];
    expect(report.passed).toBe(false);
    expect(result.position!.maxM).toBeCloseTo(.01, 9);
    expect(result.position!.rmseM).toBeCloseTo(.01 / Math.sqrt(2), 9);
  });

  it('reports contact timing errors and checks repeated contact occurrences', () => {
    const data = structuredClone(example);
    data.cases[0].events[0].time += .05;
    let report = evaluatePhysicsDataset(data);
    expect(report.passed).toBe(false);
    expect(report.results[0].eventTime!.maxS).toBeCloseTo(.05, 9);
    data.cases[0].events[0].occurrence = 100;
    report = evaluatePhysicsDataset(data);
    expect(report.results[0].missingEvents).toEqual(['cushion:right#100']);
    expect(report.passed).toBe(false);
  });

  it('interpolates between frames and keeps the final stopped position after shot end', () => {
    const data = structuredClone(example);
    const observations = data.cases[0].positions;
    // Independent SI initial speed for the example's calibrated power-50 shot.
    const speed = 3.414701294725886;
    observations[0] = { time: .123, ballId: 'cue', x: .8 + speed * .123 - .981 * .123 ** 2, y: .71 };
    // Linear frame interpolation has a bounded sub-millimetre error under acceleration.
    expect(evaluatePhysicsDataset(data).results[0].position!.maxM).toBeLessThan(.0001);
    observations[0] = { time: 59, ballId: 'red', x: .5, y: 1.2 };
    expect(evaluatePhysicsDataset(data).results[0].position!.maxM).toBeLessThan(1e-10);
  });

  it('does not pass a requested metric with no measurements', () => {
    const data = structuredClone(example); data.cases[0].positions = [];
    expect(evaluatePhysicsDataset(data).passed).toBe(false);
    data.cases[0].positions = structuredClone(example.cases[0].positions); data.cases[0].events = [];
    expect(evaluatePhysicsDataset(data).passed).toBe(false);
  });

  it('rejects missing provenance and empty or duplicate cases', () => {
    expect(() => evaluatePhysicsDataset({ ...example, source: undefined })).toThrow('source');
    expect(() => evaluatePhysicsDataset({ ...example, cases: [] })).toThrow('nonempty');
    expect(() => evaluatePhysicsDataset({ ...example, cases: [example.cases[0], example.cases[0]] })).toThrow('unique');
  });

  it('rejects invalid observations and inputs that would otherwise be silently clamped', () => {
    const data = structuredClone(example);
    data.cases[0].positions[0].ballId = 'missing';
    expect(() => evaluatePhysicsDataset(data)).toThrow('unknown observed ball');
    data.cases[0].positions[0].ballId = 'cue'; data.cases[0].positions[0].time = NaN;
    expect(() => evaluatePhysicsDataset(data)).toThrow('finite');
    expect(() => evaluatePhysicsDataset({ ...example, cases: [{ ...example.cases[0], shot: { ...example.cases[0].shot, physics: { solverHz: 361 } } }] })).toThrow('solverHz');
    expect(() => evaluatePhysicsDataset({ ...example, cases: [{ ...example.cases[0], shot: { ...example.cases[0].shot, tipX: .5, tipY: .5 } }] })).toThrow('offset');
    expect(() => evaluatePhysicsDataset({ ...example, cases: [{ ...example.cases[0], shot: { ...example.cases[0].shot, cueElevation: 10 } }] })).toThrow('unsupported field');
    expect(() => evaluatePhysicsDataset({ ...example, limits: { positionMaxMm: 10 } })).toThrow('unsupported field');
  });
});
