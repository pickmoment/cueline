import type { Mode } from './engine';
import type { ShotSimulation } from './simulation';

export type SoloGame = {
  mode: Mode; assisted: boolean; innings: number; inning: number;
  score: number; run: number; bestRun: number; shots: number; lastShot: number; finished: boolean;
};
export function createSoloGame(mode: Mode, innings: number, assisted: boolean): SoloGame {
  return { mode, assisted, innings: Math.max(1, Math.min(100, Math.round(innings) || 10)), inning: 1, score: 0, run: 0, bestRun: 0, shots: 0, lastShot: 0, finished: false };
}
export function canScoreShot(result: ShotSimulation) {
  return !result.truncated && result.diagnostics.iterationLimits === 0;
}
/** A replay keeps its shot id, so a completed shot can only count once. */
export function settleSoloShot(game: SoloGame, result: ShotSimulation, shotId: number): SoloGame {
  if (game.finished || shotId <= game.lastShot || !canScoreShot(result)) return game;
  const scored = result.success && !result.foul;
  const run = scored ? game.run + 1 : 0;
  return { ...game, score: game.score + (scored ? 1 : 0), run, bestRun: Math.max(game.bestRun, run),
    shots: game.shots + 1, lastShot: shotId,
    inning: !scored && game.inning < game.innings ? game.inning + 1 : game.inning,
    finished: !scored && game.inning === game.innings };
}
export type GameRecords = Record<string, number>;
export function gameRecordKey(game: Pick<SoloGame, 'mode' | 'innings' | 'assisted'>) {
  return `${game.mode}:${game.innings}:${game.assisted ? 'assisted' : 'solo'}`;
}
export function readGameRecords(): GameRecords {
  try {
    const value: unknown = JSON.parse(localStorage.getItem('cueline-game-records') || '{}');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([key, score]) => /^[34]:(?:[1-9]\d?|100):(solo|assisted)$/.test(key) && Number.isSafeInteger(score) && score >= 0));
  } catch { return {}; }
}
