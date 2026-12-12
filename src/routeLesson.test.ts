import { describe, expect, it } from 'vitest';
import { recommendationLesson } from './routeLesson';
import type { RecommendedShot } from './recommendations';
import { defaultShot } from './simulation';
import { systemTableLayout } from './systems';
const base: RecommendedShot = { kiss: { kind: 'none', beforeScore: [], afterScore: [] }, id: 'test', settings: defaultShot, points: [], contacts: [], firstLabel: '빨간 공', secondLabel: '노란 공', actualThickness: .5, cushionCount: 0, score: 0 };
describe('route-specific system explanation', () => {
  it('reads D, F and T from the same Corner-5 scale on a valid long-short-long route', () => {
    const layout = systemTableLayout(50, 20);
    const shot: RecommendedShot = { ...base, cushionCount: 3, contacts: [
      { point: layout.cue, kind: 'ball', label: '빨간 공' },
      { point: layout.points[1], railPoint: layout.aimPoint, kind: 'cushion', label: '아래' },
      { point: layout.points[2], kind: 'cushion', label: '오른쪽' },
      { point: layout.points[3], railPoint: { x: layout.points[3].x, y: -30 }, kind: 'cushion', label: '위' },
      { point: layout.points[3], kind: 'ball', label: '노란 공' },
    ] };
    const lesson = recommendationLesson(shot);
    expect(lesson.cornerPattern).toBe(true);
    expect(lesson.numbers?.departure).toBeCloseTo(50, 6);
    expect(lesson.numbers?.first).toBeCloseTo(30, 6);
    expect(lesson.numbers?.third).toBeCloseTo(20, 6);
    expect(lesson.numbers?.reference).toBeCloseTo(20, 6);
    const flipLabels: Record<string, string> = { '위': '아래', '아래': '위', '왼쪽': '오른쪽', '오른쪽': '왼쪽' };
    const mirrored = recommendationLesson({ ...shot, contacts: shot.contacts.map(c => ({ ...c, label: flipLabels[c.label] ?? c.label, point: { x: 1000 - c.point.x, y: 500 - c.point.y }, railPoint: c.railPoint ? { x: 1000 - c.railPoint.x, y: 500 - c.railPoint.y } : undefined })) });
    expect(mirrored.numbers?.departure).toBeCloseTo(50, 6);
    expect(mirrored.numbers?.first).toBeCloseTo(30, 6);
    expect(mirrored.numbers?.third).toBeCloseTo(20, 6);
    expect(lesson.readings[0].number).toBe('50.0'); // General rail points are a different scale.
  });
  it('does not attach Corner-5 numbers to a direct two-ball connection', () => {
    const lesson = recommendationLesson({ ...base, contacts: [{ point: { x: 300, y: 200 }, kind: 'ball', label: '빨간 공' }, { point: { x: 600, y: 200 }, kind: 'ball', label: '노란 공' }] });
    expect(lesson.cornerPattern).toBe(false);
    expect(lesson.numbers).toBeNull();
    expect(lesson.readings).toHaveLength(0);
  });
  it('does not substitute general diamond numbers for missing system-scale measurements', () => {
    const lesson = recommendationLesson({ ...base, cushionCount: 3, contacts: [
      { point: { x: 300, y: 200 }, kind: 'ball', label: '빨간 공' },
      { point: { x: 400, y: 490 }, kind: 'cushion', label: '아래' },
      { point: { x: 990, y: 250 }, kind: 'cushion', label: '오른쪽' },
      { point: { x: 800, y: 10 }, kind: 'cushion', label: '위' },
    ] });
    expect(lesson.cornerPattern).toBe(true);
    expect(lesson.numbers).toBeNull();
  });
});
