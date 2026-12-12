import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSoloGame, gameRecordKey, readGameRecords, settleSoloShot } from './game';
import { defaultShot, simulateShot, type ShotSimulation } from './simulation';
import { presets } from './engine';

const base = simulateShot(presets['3'][0].balls, '3', defaultShot);
const miss = { ...base, success: false, foul: false };
const score = { ...base, success: true, foul: false };
afterEach(() => vi.unstubAllGlobals());

describe('solo challenge rules', () => {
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
    expect(readGameRecords()).toEqual({ '3:7:solo': 5, '4:100:assisted': 12 });
    vi.stubGlobal('localStorage', { getItem: () => { throw Error('unavailable'); } });
    expect(readGameRecords()).toEqual({});
  });
});
