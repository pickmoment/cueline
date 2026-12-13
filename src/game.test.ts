import { afterEach, describe, expect, it, vi } from 'vitest';
import { bestGameScore, createSoloGame, gameRecordKey, readGameRecords, recordCompletedGame, settleSoloShot, type GameRecords } from './game';
import { defaultShot, simulateShot, type ShotSimulation } from './simulation';
import { presets } from './engine';
import { legacyGameRules } from './gameRules';

const base = simulateShot(presets['3'][0].balls, '3', defaultShot);
const miss = { ...base, success: false, foul: false, objectHits: ['red'] };
const score = { ...base, success: true, foul: false, objectHits: ['red', 'red2'] };
afterEach(() => vi.unstubAllGlobals());

describe('solo challenge rules', () => {
  it('can start games without the secure-context randomUUID API', () => {
    vi.stubGlobal('crypto', {});
    expect(createSoloGame('3', 10, false).id).toEqual(expect.any(String));
    expect(createSoloGame('3', 10, false).id).not.toBe(createSoloGame('3', 10, false).id);
  });
  it('keeps successful shots in the same inning, tracks runs, and resets the run on a miss', () => {
    let game = createSoloGame('3', 7, false);
    game = settleSoloShot(game, score, 1);
    game = settleSoloShot(game, score, 2);
    expect(game).toMatchObject({ score: 2, inning: 1, run: 2, bestRun: 2, shots: 2 });
    game = settleSoloShot(game, miss, 3);
    expect(game).toMatchObject({ score: 2, inning: 2, run: 0, bestRun: 2, shots: 3 });
    expect(settleSoloShot(game, score, 4)).toMatchObject({ score: 3, inning: 2, run: 1, bestRun: 2 });
  });
  it('allows scoring in the last inning and ends on its first miss', () => {
    let game = settleSoloShot(createSoloGame('4', 1, true), score, 1);
    expect(game.finished).toBe(false);
    game = settleSoloShot(game, miss, 2);
    expect(game).toMatchObject({ finished: true, inning: 1, innings: 1, score: 1 });
    expect(settleSoloShot(game, score, 3)).toBe(game);
  });
  it.each([1, 5, 7, 10, 20, 100])('ends after exactly %i failed innings', innings => {
    let game = createSoloGame('3', innings, false);
    for (let shot = 1; shot <= innings; shot++) {
      game = settleSoloShot(game, miss, shot);
      expect(game.finished).toBe(shot === innings);
    }
    expect(game).toMatchObject({ score: 0, inning: innings, shots: innings });
  });
  it('treats a foul as a miss even when both targets were contacted', () => {
    const game = settleSoloShot(createSoloGame('4', 5, false), { ...score, foul: true }, 1);
    expect(game).toMatchObject({ inning: 2, score: 0, run: 0 });
  });
  it('never scores a replay or a stale shot twice', () => {
    const game = settleSoloShot(createSoloGame('3', 10, false), score, 5);
    expect(settleSoloShot(game, score, 5)).toBe(game);
    expect(settleSoloShot(game, miss, 4)).toBe(game);
  });
  it('does not consume an inning for incomplete physics results', () => {
    const game = createSoloGame('3', 10, false);
    for (const result of [
      { ...miss, truncated: true },
      { ...score, diagnostics: { ...base.diagnostics, iterationLimits: 1 } },
    ] satisfies ShotSimulation[]) expect(settleSoloShot(game, result, 1)).toBe(game);
    expect(settleSoloShot(game, score, 2).score).toBe(1);
  });
  it('separates records by discipline, inning count, and assistance', () => {
    expect(new Set([
      createSoloGame('3', 10, false), createSoloGame('4', 10, false),
      createSoloGame('3', 5, false), createSoloGame('3', 10, true),
    ].map(gameRecordKey)).size).toBe(4);
  });
  it('ignores malformed saved records and handles unavailable storage', () => {
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ '3:7:solo': 5, '4:100:assisted': 12, '3:0:solo': 8, '3:10:solo': -1, '4:5:solo': '3' }) });
    const records = readGameRecords();
    expect(Object.keys(records)).toEqual(['3:7:solo', '4:100:assisted']);
    expect(records['3:7:solo']).toEqual([{ id: 'legacy:3:7:solo', score: 5, completedAt: null, bestRun: null, shots: null }]);
    expect(bestGameScore(records, createSoloGame('4', 100, true, legacyGameRules))).toBe(12);
    vi.stubGlobal('localStorage', { getItem: () => { throw Error('unavailable'); } });
    expect(readGameRecords()).toEqual({});
  });
});

describe('solo top ten records', () => {
  function completed(points: number, mode: '3' | '4' = '3', innings = 10, assisted = false) {
    return { ...createSoloGame(mode, innings, assisted), score: points, bestRun: points, shots: points + innings, finished: true };
  }
  it('retains only the ten highest scores and resolves ties by completion time', () => {
    let records: GameRecords = {};
    for (let i = 0; i < 12; i++) records = recordCompletedGame(records, completed(i), 100 + i);
    const tied = completed(11);
    records = recordCompletedGame(records, tied, 200);
    expect(records['3:10:solo']).toHaveLength(10);
    expect(records['3:10:solo'].map(entry => entry.score)).toEqual([11, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
    expect(records['3:10:solo'][0]).toMatchObject({ id: tied.id, completedAt: 200, bestRun: 11, shots: 21 });
    expect(bestGameScore(records, tied)).toBe(11);
  });
  it('stores zero scores, separates categories, and never records unfinished games or replays twice', () => {
    const game = completed(0);
    let records = recordCompletedGame({}, game, 100);
    expect(recordCompletedGame(records, game, 200)).toBe(records);
    expect(recordCompletedGame(records, createSoloGame('3', 10, false))).toBe(records);
    for (const other of [completed(5, '4'), completed(7, '3', 5), completed(9, '3', 10, true)]) records = recordCompletedGame(records, other, 200);
    expect(Object.keys(records)).toHaveLength(4);
    expect(records['3:10:solo']).toHaveLength(1);
    expect(bestGameScore(records, game)).toBe(0);
    expect(bestGameScore(records, createSoloGame('4', 20, false))).toBe(0);
  });
  it('migrates the old best score and preserves it when new games are added and reloaded', () => {
    let saved = JSON.stringify({ '3:10:solo': 50 });
    vi.stubGlobal('localStorage', { getItem: () => saved });
    const records = recordCompletedGame(readGameRecords(), completed(10), 1234);
    saved = JSON.stringify(records);
    expect(readGameRecords()).toEqual(records);
    expect(records['3:10:solo'].map(entry => entry.score)).toEqual([50, 10]);
  });
  it('validates, deduplicates, sorts and caps stored history', () => {
    const entries = Array.from({ length: 12 }, (_, i) => ({ id: String(i), score: i, bestRun: i, shots: i + 10, completedAt: i }));
    const valid = entries[5];
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ '3:10:solo': [
      null, 'bad', ...entries, valid, { ...valid, id: 'bad-score', score: -1 },
      { ...valid, id: 'bad-date', completedAt: 9e15 }, { ...valid, id: 'missing-date', completedAt: undefined },
      { ...valid, id: 'bad-run', bestRun: 99 }, { ...valid, id: 'bad-shots', shots: 0 },
    ], '4:0:solo': entries }) });
    const records = readGameRecords();
    expect(Object.keys(records)).toEqual(['3:10:solo']);
    expect(records['3:10:solo'].map(entry => entry.score)).toEqual([11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
    vi.stubGlobal('localStorage', { getItem: () => '{invalid' });
    expect(readGameRecords()).toEqual({});
  });
});
