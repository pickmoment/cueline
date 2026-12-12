import { describe, expect, it } from 'vitest';
import { defaultShot, shotDirection, simulateShot } from './simulation';
import { H, R, W, presets, type Ball, type Mode } from './engine';
const straight: Ball[] = [
  { id: 'cue', x: 200, y: 250, color: '#fffdf0', label: '내 공' },
  { id: 'red', x: 500, y: 250, color: '#ee6558', label: '빨간 공' },
  { id: 'yellow', x: 850, y: 400, color: '#f2c950', label: '노란 공' },
];
const baseline = { ...defaultShot, thickness: 1, tipX: 0, tipY: 0, power: 50 };
const pathLength = (points: { x: number; y: number }[]) => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0);

describe('hands-on shot simulation', () => {
  it('starts with a centered tip and neutral stroke', () => {
    expect(defaultShot).toMatchObject({ tipX: 0, tipY: 0, strokeBias: 0 });
  });
  it('aims the cue center two radii away from the selected target', () => {
    const { aim } = shotDirection(straight, { ...baseline, thickness: .5 });
    expect(Math.hypot(aim.x - straight[1].x, aim.y - straight[1].y)).toBeCloseTo(2 * R);
    const mirrored = shotDirection(straight, { ...baseline, thickness: .5, cutSide: -1 });
    expect(aim.y - 250).toBeCloseTo(250 - mirrored.aim.y);
  });
  it('moves the target ball after a head-on collision', () => {
    const result = simulateShot(straight, '3', baseline);
    expect(result.objectHits[0]).toBe('red');
    const after = result.frames.find(f => f.time > result.events[0].time + .15)!;
    expect(after.balls[1].x).toBeGreaterThan(500);
    // A center tip is not automatically a stop shot: cloth friction develops forward roll before impact.
    expect(after.balls[0].x).toBeGreaterThan(500 - 2 * R);
    expect(result.frames[0].balls[0].x).toBe(200);
    expect(straight[0].x).toBe(200);
  });
  it('changes cue travel after first impact for follow and draw', () => {
    const follow = simulateShot(straight, '3', { ...baseline, tipY: .7 });
    const draw = simulateShot(straight, '3', { ...baseline, tipY: -.7 });
    const sampleTime = follow.events[0].time + .3;
    const followX = follow.frames.find(f => f.time >= sampleTime)!.balls[0].x;
    const drawX = draw.frames.find(f => f.time >= sampleTime)!.balls[0].x;
    expect(followX).toBeGreaterThan(476);
    expect(drawX).toBeLessThan(476);
    expect(followX - drawX).toBeGreaterThan(30);
  });
  it('changes post-cushion paths when side spin changes', () => {
    const left = simulateShot(presets['3'][0].balls, '3', { ...defaultShot, tipX: -.7 });
    const right = simulateShot(presets['3'][0].balls, '3', { ...defaultShot, tipX: .7 });
    expect(left.events.some(e => e.kind === 'cushion')).toBe(true);
    const a = left.frames.at(-1)!.balls[0], b = right.frames.at(-1)!.balls[0];
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(10);
  });
  it('travels farther with more power under identical settings', () => {
    const weak = simulateShot(presets['3'][0].balls, '3', { ...defaultShot, power: 20 });
    const strong = simulateShot(presets['3'][0].balls, '3', { ...defaultShot, power: 80 });
    expect(pathLength(strong.traces[0].points)).toBeGreaterThan(pathLength(weak.traces[0].points) * 1.5);
  });
  it('records an obstructing white ball as a four-ball foul', () => {
    const balls = presets['4'][0].balls.map(b => ({ ...b }));
    Object.assign(balls[0], { x: 100, y: 250 });
    Object.assign(balls[1], { x: 700, y: 250 });
    Object.assign(balls[2], { x: 800, y: 400 });
    Object.assign(balls[3], { x: 400, y: 250 });
    const result = simulateShot(balls, '4', baseline);
    expect(result.events[0].ballId).toBe('white');
    expect(result.foul).toBe(true);
    expect(result.success).toBe(false);
  });
  it('keeps all balls finite and inside the table for every preset', () => {
    for (const mode of ['3', '4'] as Mode[]) for (const preset of presets[mode]) {
      const result = simulateShot(preset.balls, mode, { ...defaultShot, power: 100 });
      expect(result.duration).toBeLessThanOrEqual(60);
      expect(result.diagnostics.iterationLimits).toBe(0);
      expect(result.frames.length).toBeGreaterThan(1);
      for (const frame of result.frames) for (const ball of frame.balls) {
        expect(Number.isFinite(ball.x) && Number.isFinite(ball.y)).toBe(true);
        expect(ball.x).toBeGreaterThanOrEqual(R);
        expect(ball.x).toBeLessThanOrEqual(W - R);
        expect(ball.y).toBeGreaterThanOrEqual(R);
        expect(ball.y).toBeLessThanOrEqual(H - R);
      }
    }
  });
});

describe('precision and cushion targeting', () => {
  it('records the selected cushion and an incoming rail extension before any object ball', () => {
    const result = simulateShot(presets['3'][0].balls, '3', { ...defaultShot, aimMode: 'cushion', cushionWall: 'bottom', cushionPosition: 35, tipX: 0, tipY: .4, power: 50 });
    expect(result.events[0].kind).toBe('cushion');
    expect(result.events[0].label).toBe('아래');
    expect(result.events[0].position!.y).toBeCloseTo(H - R, 7);
    expect(result.events[0].railPosition!.y).toBeCloseTo(H + 30, 7);
    expect(result.diagnostics.iterationLimits).toBe(0);
  });
  it('converges as the integration interval halves', () => {
    const settings = { ...defaultShot, aimMode: 'cushion' as const, cushionWall: 'bottom' as const, cushionPosition: 60, power: 65, tipX: -.35, tipY: .35 };
    const regular = simulateShot(presets['3'][0].balls, '3', { ...settings, physics: { ...defaultShot.physics!, solverHz: 720 } });
    const precise = simulateShot(presets['3'][0].balls, '3', { ...settings, physics: { ...defaultShot.physics!, solverHz: 1440 } });
    expect(regular.events.map(e => `${e.kind}:${e.label}`)).toEqual(precise.events.map(e => `${e.kind}:${e.label}`));
    const a = regular.frames.at(-1)!.balls, b = precise.frames.at(-1)!.balls;
    for (let i = 0; i < a.length; i++) expect(Math.hypot(a[i].x - b[i].x, a[i].y - b[i].y) * 2.84 / 1000).toBeLessThan(.003);
  });
});

describe('predicted contact versus geometric aiming thickness', () => {
  it('reports the actual first-impact thickness after side-spin deflection', () => {
    const result = simulateShot(presets['3'][0].balls, '3', { ...defaultShot, tipX: .5, tipY: 0, thickness: .5, power: 65 });
    expect(result.aimFeedback?.status).toBe('hit');
    expect(result.aimFeedback?.thickness).toBeCloseTo(result.events[0].impact!.thickness, 10);
    expect(Math.abs(result.aimFeedback!.thickness! - .5)).toBeGreaterThan(.05);
  });
  it('shows zero overlap when deflection misses an apparently overlapping target', () => {
    const result = simulateShot(presets['3'][0].balls, '3', { ...defaultShot, tipX: -.55, tipY: 0, thickness: .25, power: 65 });
    expect(result.events[0].kind).toBe('cushion');
    expect(result.aimFeedback?.status).toBe('miss');
    expect(result.aimFeedback?.thickness).toBe(0);
  });
  it('matches geometric thickness when no side spin changes the incoming line', () => {
    const result = simulateShot(presets['3'][0].balls, '3', { ...defaultShot, tipX: 0, tipY: 0, thickness: .5, power: 65 });
    expect(result.aimFeedback?.status).toBe('hit');
    expect(result.aimFeedback?.thickness).toBeCloseTo(.5, 5);
    expect(result.aimFeedback?.side).toBe(1);
    const left = simulateShot(presets['3'][0].balls, '3', { ...defaultShot, tipX: 0, tipY: 0, thickness: .5, cutSide: -1, power: 65 });
    expect(left.aimFeedback?.side).toBe(-1);
    expect(left.aimFeedback?.thickness).toBeCloseTo(.5, 5);
  });
  it('distinguishes stopping short from an angular miss', () => {
    const balls = presets['3'][0].balls.map(b => ({ ...b }));
    Object.assign(balls[0], { x: 100, y: 250 }); Object.assign(balls[1], { x: 900, y: 250 }); Object.assign(balls[2], { x: 500, y: 400 });
    const result = simulateShot(balls, '3', { ...defaultShot, tipX: 0, tipY: 0, thickness: 1, power: 5 });
    expect(result.aimFeedback?.status).toBe('short');
    expect(result.aimFeedback?.thickness).toBeNull();
  });
  it('distinguishes an obstructing ball from the selected target', () => {
    const balls = presets['4'][0].balls.map(b => ({ ...b }));
    Object.assign(balls[0], { x: 100, y: 250 }); Object.assign(balls[1], { x: 700, y: 250 }); Object.assign(balls[3], { x: 400, y: 250 });
    const result = simulateShot(balls, '4', { ...baseline });
    expect(result.aimFeedback?.status).toBe('blocked');
    expect(result.aimFeedback?.firstBallLabel).toBe('상대 공');
  });
});

describe('direct cue aiming', () => {
  it('uses the free cue heading for actual physical first contact', () => {
    const forward = simulateShot(straight, '3', { ...baseline, aimMode: 'free', cueAngle: 0 });
    const upward = simulateShot(straight, '3', { ...baseline, aimMode: 'free', cueAngle: -90 });
    expect(forward.events[0].ballId).toBe('red');
    expect(forward.aimFeedback?.status).toBe('hit');
    expect(forward.aimFeedback?.thickness).toBeCloseTo(1, 3);
    expect(upward.events[0].kind).toBe('cushion');
    expect(upward.aimFeedback?.status).toBe('miss');
    expect(upward.frames[1].balls[0].y).toBeLessThan(250);
    expect(upward.frames[1].balls[0].x).toBeCloseTo(200, 6);
  });
  it('preserves squirt and predicted contact when changing from thickness to free cue heading', () => {
    const object = { ...baseline, tipX: -.3, thickness: .5 };
    const { dir } = shotDirection(straight, object);
    const free = { ...object, aimMode: 'free' as const, cueAngle: Math.atan2(dir.y, dir.x) * 180 / Math.PI };
    const a = simulateShot(straight, '3', object), b = simulateShot(straight, '3', free);
    expect(b.aimFeedback?.status).toBe(a.aimFeedback?.status);
    expect(b.aimFeedback?.side).toBe(a.aimFeedback?.side);
    expect(b.aimFeedback!.thickness!).toBeCloseTo(a.aimFeedback!.thickness!, 12);
    expect(b.events[0].time).toBeCloseTo(a.events[0].time, 6);
    expect(b.diagnostics.squirtDegrees).not.toBe(0);
  });
});

describe('analytical flight precision at the mobile solver rate', () => {
  it('preserves contacts and final positions against 2880 Hz across both games', () => {
    for (const mode of ['3', '4'] as const) for (const preset of presets[mode]) {
      const settings = { ...defaultShot, power: 85, tipX: .35, tipY: -.3 };
      const mobile = simulateShot(preset.balls, mode, { ...settings, physics: { ...defaultShot.physics!, solverHz: 360 } });
      const reference = simulateShot(preset.balls, mode, { ...settings, physics: { ...defaultShot.physics!, solverHz: 2880 } });
      expect(mobile.events.map(e => [e.kind, e.label])).toEqual(reference.events.map(e => [e.kind, e.label]));
      expect(mobile.diagnostics.iterationLimits).toBe(0);
      expect(mobile.truncated).toBe(false);
      mobile.events.forEach((event, i) => expect(event.time).toBeCloseTo(reference.events[i].time, 7));
      mobile.frames.at(-1)!.balls.forEach((ball, i) => {
        const other = reference.frames.at(-1)!.balls[i];
        expect(Math.hypot(ball.x - other.x, ball.y - other.y) * 2.84 / 1000).toBeLessThan(.00001);
      });
    }
  });
});


describe('fast-cloth default shot travel', () => {
  it('extends actual cue-ball travel with the same shot impulse and cushion response', () => {
    const balls: Ball[] = [
      { id: 'cue', x: 100, y: 150, color: '#fffdf0', label: '내 공' },
      { id: 'red', x: 500, y: 400, color: '#ee6558', label: '빨간 공' },
      { id: 'yellow', x: 850, y: 400, color: '#f2c950', label: '노란 공' },
    ];
    const settings = { ...defaultShot, aimMode: 'free' as const, cueAngle: 0 };
    const fast = simulateShot(balls, '3', settings);
    const previous = simulateShot(balls, '3', { ...settings, physics: { ...defaultShot.physics!, rollingFriction: .008 } });
    expect(fast.diagnostics.initialBallSpeed).toBe(previous.diagnostics.initialBallSpeed);
    expect(pathLength(fast.traces[0].points)).toBeGreaterThan(pathLength(previous.traces[0].points));
    expect(fast.duration).toBeGreaterThan(previous.duration);
    expect(fast.truncated).toBe(false);
    expect(fast.diagnostics.iterationLimits).toBe(0);
  });
});


describe('full-power three-circuit calibration', () => {
  const balls: Ball[] = [
    { id: 'cue', x: 500, y: 250, color: '#fffdf0', label: '내 공' },
    { id: 'red', x: 40, y: 480, color: '#ee6558', label: '빨간 공' },
    { id: 'yellow', x: 960, y: 480, color: '#f2c950', label: '노란 공' },
  ];
  const settings = { ...defaultShot, aimMode: 'free' as const, cueAngle: 18, power: 100, tipX: 0, tipY: 0 };
  it('separates middle-range travel clearly before entering boost', () => {
    const distances = [40, 50, 60].map(power => {
      const result = simulateShot(balls, '3', { ...settings, power });
      expect(result.objectHits).toEqual([]);
      expect(result.diagnostics.iterationLimits).toBe(0);
      expect(result.truncated).toBe(false);
      return pathLength(result.traces[0].points) * 2.84 / 1000;
    });
    expect(distances[1] - distances[0]).toBeGreaterThan(1);
    expect(distances[2] - distances[1]).toBeGreaterThan(1.5);
  });
  it('circulates all four rails three times when object balls take no energy', () => {
    const result = simulateShot(balls, '3', settings);
    expect(result.objectHits).toEqual([]);
    const rails = result.events.filter(event => event.kind === 'cushion').map(event => event.label);
    expect(rails).toEqual(Array.from({ length: 3 }, () => ['오른쪽', '아래', '왼쪽', '위']).flat());
    const metres = pathLength(result.traces[0].points) * 2.84 / 1000;
    expect(metres).toBeGreaterThan(17);
    expect(metres).toBeLessThan(18);
    expect(result.truncated).toBe(false);
    expect(result.diagnostics.iterationLimits).toBe(0);
  });
  it('still loses cue-ball travel when a full contact transfers energy to the object ball', () => {
    const radians = settings.cueAngle * Math.PI / 180;
    const obstructed = balls.map(ball => ball.id === 'red' ? { ...ball, x: 500 + 150 * Math.cos(radians), y: 250 + 150 * Math.sin(radians) } : ball);
    const clear = simulateShot(balls, '3', settings);
    const hit = simulateShot(obstructed, '3', settings);
    expect(hit.events[0]).toMatchObject({ kind: 'ball', ballId: 'red' });
    expect(hit.events[0].impact!.thickness).toBeCloseTo(1, 8);
    expect(pathLength(hit.traces[0].points)).toBeLessThan(pathLength(clear.traces[0].points) * .75);
    expect(hit.truncated).toBe(false);
  });
});


describe('all-ball collision records for kiss detection', () => {
  it('records object-object impacts as well as the cue contacts used for scoring', () => {
    const balls: Ball[] = [
      { id: 'cue', x: 100, y: 250, color: '#fff', label: '내 공' },
      { id: 'red', x: 400, y: 250, color: '#f00', label: '빨간 공' },
      { id: 'yellow', x: 650, y: 250, color: '#ff0', label: '노란 공' },
    ];
    const result = simulateShot(balls, '3', { ...defaultShot, aimMode: 'free', cueAngle: 0 });
    expect(result.ballCollisions.length).toBe(result.soundEvents.filter(event => event.kind === 'ball').length);
    expect(result.ballCollisions.some(event => event.ballIds.includes('red') && event.ballIds.includes('yellow'))).toBe(true);
    expect(result.ballCollisions.filter(event => event.ballIds.includes('cue')).length).toBe(result.events.filter(event => event.kind === 'ball').length);
    for (const collision of result.ballCollisions) {
      expect(Number.isFinite(collision.position.x) && Number.isFinite(collision.position.y)).toBe(true);
    }
  });
});

describe('simultaneous impact integration', () => {
  const split: Ball[] = [
    { id: 'cue', x: 200, y: 250, color: '#fff', label: '내 공' },
    { id: 'red', x: 500, y: 250 - 1.1 * R, color: '#f00', label: '빨간 공' },
    { id: 'yellow', x: 500, y: 250 + 1.1 * R, color: '#ff0', label: '노란 공' },
  ];
  const shot = { ...defaultShot, aimMode: 'free' as const, cueAngle: 0, power: 50 };

  it('keeps a simultaneous split symmetric and describes both incoming thicknesses correctly', () => {
    const result = simulateShot(split, '3', shot);
    const [first, second] = result.events;
    expect(first.time).toBeCloseTo(second.time, 10);
    expect(first.impact!.thickness).toBeCloseTo(.45, 10);
    expect(second.impact!.thickness).toBeCloseTo(.45, 10);
    expect(first.impact!.side).toBe(-second.impact!.side);
    const after = result.frames.find(frame => frame.time >= first.time + .035)!;
    expect(after.balls[0].y).toBeCloseTo(250, 9);
    expect(after.balls[1].speed).toBeCloseTo(after.balls[2].speed!, 9);
    expect(after.balls[1].x).toBeCloseTo(after.balls[2].x, 9);
    expect(after.balls[1].y + after.balls[2].y).toBeCloseTo(H, 9);
    expect(result.diagnostics.iterationLimits).toBe(0);
    expect(result.truncated).toBe(false);
  });

  it('keeps the split result when targets are exchanged and the solver frequency changes', () => {
    const a = simulateShot(split, '3', shot);
    const exchanged = split.map(ball => ball.id === 'cue' ? ball : { ...ball, y: H - ball.y });
    const b = simulateShot(exchanged, '3', { ...shot, physics: { ...defaultShot.physics!, solverHz: 1440 } });
    expect(b.diagnostics.iterationLimits).toBe(0);
    const finalA = a.frames.at(-1)!.balls, finalB = b.frames.at(-1)!.balls;
    for (let i = 0; i < finalA.length; i++) {
      expect(finalA[i].x).toBeCloseTo(finalB[i].x, 6);
      expect(finalA[i].y).toBeCloseTo(H - finalB[i].y, 6);
    }
  });

  it('maintains a loaded rail contact without a burst of zero-time cushion impacts', () => {
    const balls: Ball[] = [
      { id: 'cue', x: W - R, y: 250, color: '#fff', label: '내 공' },
      { id: 'red', x: 100, y: 100, color: '#f00', label: '빨간 공' },
      { id: 'yellow', x: 200, y: 100, color: '#ff0', label: '노란 공' },
    ];
    const settings = { ...shot, cueAngle: 90, tipX: -.4, physics: { ...defaultShot.physics!, cueEndMass: 0 } };
    const result = simulateShot(balls, '3', settings);
    const precise = simulateShot(balls, '3', { ...settings, physics: { ...settings.physics, solverHz: 1440 } });
    expect(result.diagnostics.iterationLimits).toBe(0);
    expect(precise.diagnostics.iterationLimits).toBe(0);
    expect(result.truncated).toBe(false);
    expect(result.events.length).toBeLessThan(10);
    expect(result.events[0].railPosition).toBeUndefined(); // Supporting right rail has no incoming ray.
    for (const event of result.events) {
      for (const point of [event.position, event.railPosition]) if (point) expect(Number.isFinite(point.x) && Number.isFinite(point.y)).toBe(true);
    }
    const a = result.frames.at(-1)!.balls[0], b = precise.frames.at(-1)!.balls[0];
    expect(Math.hypot(a.x - b.x, a.y - b.y) * 2.84 / W).toBeLessThan(.003);
  });
});
