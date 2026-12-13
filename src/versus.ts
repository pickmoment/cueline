import type { Mode } from './engine';
import { canScoreShot } from './game';
import { defaultGameRules, shotPoints, type GameRules } from './gameRules';
import type { ShotSimulation } from './simulation';

export type PlayerStats = { name: string; targetScore: number; score: number; run: number; bestRun: number; shots: number };
export type VersusGame = {
  kind: 'versus'; mode: Mode; assisted: boolean; rules: GameRules;
  players: [PlayerStats, PlayerStats]; currentPlayer: 0 | 1;
  turn: number; turnEnded: boolean; lastShot: number; finished: boolean;
};
export function createVersusGame(mode: Mode, targetScores: [number, number], assisted: boolean, names: [string, string], rules: GameRules = defaultGameRules): VersusGame {
  const player = (name: string, index: number): PlayerStats => ({ name: name.trim().slice(0, 20) || `플레이어 ${index + 1}`,
    targetScore: Math.max(1, Math.min(100, Math.round(targetScores[index]) || 10)), score: 0, run: 0, bestRun: 0, shots: 0 });
  return { kind: 'versus', mode, assisted, rules: { ...rules },
    players: [player(names[0], 0), player(names[1], 1)], currentPlayer: 0, turn: 1, turnEnded: false, lastShot: 0, finished: false };
}
export function settleVersusShot(game: VersusGame, result: ShotSimulation, shotId: number): VersusGame {
  if (game.finished || game.turnEnded || shotId <= game.lastShot || !canScoreShot(result)) return game;
  const points = shotPoints(game.mode, result, game.rules);
  const scored = points > 0;
  const current = game.players[game.currentPlayer];
  const run = scored ? current.run + points : 0;
  const player = { ...current, score: Math.max(0, current.score + points), run, bestRun: Math.max(current.bestRun, run), shots: current.shots + 1 };
  const players: [PlayerStats, PlayerStats] = [...game.players];
  players[game.currentPlayer] = player;
  return { ...game, players, lastShot: shotId, turnEnded: !scored, finished: player.score >= player.targetScore };
}
/** Keep the shooter visible during replay; hand over only when the next-shot button is used. */
export function advanceVersusTurn(game: VersusGame): VersusGame {
  if (game.finished || !game.turnEnded) return game;
  return { ...game, currentPlayer: game.currentPlayer === 0 ? 1 : 0, turn: game.turn + 1, turnEnded: false };
}
export const versusCueColor = (game: VersusGame) => game.currentPlayer === 0 ? 'white' as const : 'yellow' as const;
