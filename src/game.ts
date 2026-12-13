import type { Mode } from './engine';
import type { ShotSimulation } from './simulation';
import { defaultGameRules, legacyGameRules, gameRulesKey, shotPoints, type GameRules } from './gameRules';

export type SoloGame = {
  id: string; kind: 'solo';
  mode: Mode; assisted: boolean; rules: GameRules; innings: number; inning: number;
  score: number; run: number; bestRun: number; shots: number; lastShot: number; finished: boolean;
};
export function createSoloGame(mode: Mode, innings: number, assisted: boolean, rules: GameRules = defaultGameRules): SoloGame {
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return { id, kind: 'solo', mode, assisted, rules: { ...rules }, innings: Math.max(1, Math.min(100, Math.round(innings) || 10)), inning: 1, score: 0, run: 0, bestRun: 0, shots: 0, lastShot: 0, finished: false };
}
export function canScoreShot(result: ShotSimulation) {
  return !result.truncated && result.diagnostics.iterationLimits === 0;
}
/** A replay keeps its shot id, so a completed shot can only count once. */
export function settleSoloShot(game: SoloGame, result: ShotSimulation, shotId: number): SoloGame {
  if (game.finished || shotId <= game.lastShot || !canScoreShot(result)) return game;
  const points = shotPoints(game.mode, result, game.rules);
  const scored = points > 0;
  const run = scored ? game.run + points : 0;
  return { ...game, score: Math.max(0, game.score + points), run, bestRun: Math.max(game.bestRun, run),
    shots: game.shots + 1, lastShot: shotId,
    inning: !scored && game.inning < game.innings ? game.inning + 1 : game.inning,
    finished: !scored && game.inning === game.innings };
}
export type GameRecord = {
  id: string; score: number; completedAt: number | null; bestRun: number | null; shots: number | null;
};
export type GameRecords = Record<string, GameRecord[]>;
export type GameCategory = Pick<SoloGame, 'mode' | 'innings' | 'assisted'> & { rules?: GameRules };
export function gameRecordKey(game: GameCategory) {
  return `${game.mode}:${game.innings}:${game.assisted ? 'assisted' : 'solo'}${gameRulesKey(game.mode, game.rules ?? legacyGameRules)}`;
}
function topTen(records: GameRecord[]) {
  const ids = new Set<string>();
  return records.filter(record => {
    if (ids.has(record.id)) return false;
    ids.add(record.id); return true;
  }).sort((a, b) => b.score - a.score || (b.completedAt ?? 0) - (a.completedAt ?? 0)).slice(0, 10);
}
export function bestGameScore(records: GameRecords, game: GameCategory) {
  return records[gameRecordKey(game)]?.[0]?.score ?? 0;
}
export function recordCompletedGame(records: GameRecords, game: SoloGame, completedAt = Date.now()): GameRecords {
  if (!game.finished) return records;
  const key = gameRecordKey(game);
  const previous = records[key] ?? [];
  if (previous.some(record => record.id === game.id)) return records;
  return { ...records, [key]: topTen([...previous, { id: game.id, score: game.score, bestRun: game.bestRun, shots: game.shots, completedAt }]) };
}
const nonnegativeInteger = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
function validRecord(value: unknown): value is GameRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as GameRecord;
  return typeof record.id === 'string' && record.id.length > 0 && record.id.length <= 128 && nonnegativeInteger(record.score)
    && (record.completedAt === null || nonnegativeInteger(record.completedAt) && record.completedAt <= 8.64e15)
    && (record.bestRun === null || nonnegativeInteger(record.bestRun) && (record.shots === null || record.bestRun <= record.shots * 2))
    && (record.shots === null || nonnegativeInteger(record.shots) && record.shots * 2 >= record.score);
}
export function readGameRecords(): GameRecords {
  try {
    const value: unknown = JSON.parse(localStorage.getItem('cueline-game-records') || '{}');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    const records: GameRecords = {};
    for (const [key, saved] of Object.entries(value)) {
      if (!/^[34]:(?:[1-9]\d?|100):(solo|assisted)(?::rules-[01]{3})?$/.test(key)) continue;
      if (nonnegativeInteger(saved)) {
        records[key] = [{ id: `legacy:${key}`, score: saved, completedAt: null, bestRun: null, shots: null }];
      } else if (Array.isArray(saved)) {
        records[key] = topTen(saved.filter(validRecord));
      }
    }
    return records;
  } catch { return {}; }
}
