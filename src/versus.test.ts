import { describe, expect, it } from 'vitest';
import { presets, validBalls } from './engine';
import { defaultShot, simulateShot } from './simulation';
import { selectCueBall, selectedCueColor } from './cueBall';
import { advanceVersusTurn, createVersusGame, settleVersusShot, versusCueColor } from './versus';

const base = simulateShot(presets['3'][0].balls, '3', defaultShot);
const miss = { ...base, success: false, foul: false, objectHits: ['red'] };
const score = { ...base, success: true, foul: false, objectHits: ['red', 'red2'] };
const newGame = () => createVersusGame('3', [3, 3], false, ['하나', '둘']);

describe('local two player match', () => {
  it('starts with white and sanitizes player names and target score', () => {
    const game = createVersusGame('4', [0, 5], true, ['   ', ' 노랑 ']);
    expect(game).toMatchObject({ currentPlayer: 0, turn: 1, assisted: true });
    expect(versusCueColor(game)).toBe('white');
    expect(game.players.map(player => player.name)).toEqual(['플레이어 1', '노랑']);
    expect(game.players.map(player => player.targetScore)).toEqual([10, 5]);
    expect(createVersusGame('3', [999, 10], false, ['a'.repeat(30), '']).players[0].name).toHaveLength(20);
    expect(createVersusGame('3', [999, 10], false, ['', '']).players[0].targetScore).toBe(100);
  });
  it('continues scoring with the same player and hands over only after a failed shot is acknowledged', () => {
    let game = settleVersusShot(newGame(), score, 1);
    game = settleVersusShot(game, score, 2);
    expect(game.players[0]).toMatchObject({ score: 2, run: 2, bestRun: 2, shots: 2 });
    expect(advanceVersusTurn(game)).toBe(game);
    game = settleVersusShot(game, miss, 3);
    expect(game).toMatchObject({ currentPlayer: 0, turnEnded: true, finished: false });
    expect(game.players[0]).toMatchObject({ score: 2, run: 0, bestRun: 2, shots: 3 });
    expect(settleVersusShot(game, score, 4)).toBe(game);
    game = advanceVersusTurn(game);
    expect(game).toMatchObject({ currentPlayer: 1, turn: 2, turnEnded: false });
    expect(versusCueColor(game)).toBe('yellow');
    game = settleVersusShot(game, score, 4);
    expect(game.players.map(player => player.score)).toEqual([2, 1]);
    game = advanceVersusTurn(settleVersusShot(game, miss, 5));
    expect(game).toMatchObject({ currentPlayer: 0, turn: 3 });
    expect(versusCueColor(game)).toBe('white');
  });
  it('treats a foul as a miss without subtracting points', () => {
    let game = settleVersusShot(newGame(), score, 1);
    game = settleVersusShot(game, { ...score, foul: true }, 2);
    expect(game.players[0]).toMatchObject({ score: 1, run: 0, shots: 2 });
    expect(advanceVersusTurn(game).currentPlayer).toBe(1);
  });
  it.each([0, 1] as const)('uses player %i own target when the two targets differ', winner => {
    let game = createVersusGame('4', [3, 1], false, ['고수', '초보']);
    if (winner === 0) {
      game = settleVersusShot(game, score, 1);
      expect(game.finished).toBe(false);
      game = settleVersusShot(game, score, 2);
      expect(game.finished).toBe(false);
      game = settleVersusShot(game, score, 3);
    } else {
      game = advanceVersusTurn(settleVersusShot(game, miss, 1));
      game = settleVersusShot(game, score, 2);
    }
    expect(game).toMatchObject({ finished: true, currentPlayer: winner });
    expect(game.players[winner].score).toBe(game.players[winner].targetScore);
    expect(game.players[winner === 0 ? 1 : 0].score).toBe(0);
  });
  it.each([0, 1] as const)('ends immediately when player %i reaches the target', winner => {
    let game = newGame();
    if (winner === 1) game = advanceVersusTurn(settleVersusShot(game, miss, 1));
    for (let shot = 2; shot <= 4; shot++) game = settleVersusShot(game, score, shot);
    expect(game).toMatchObject({ finished: true, currentPlayer: winner });
    expect(game.players[winner].score).toBe(3);
    expect(advanceVersusTurn(game)).toBe(game);
    expect(settleVersusShot(game, score, 5)).toBe(game);
  });
  it('does not double count a replay or consume a turn for incomplete physics', () => {
    const game = settleVersusShot(newGame(), score, 3);
    expect(settleVersusShot(game, score, 3)).toBe(game);
    expect(settleVersusShot(game, miss, 2)).toBe(game);
    expect(settleVersusShot(game, { ...miss, truncated: true }, 4)).toBe(game);
    expect(settleVersusShot(game, { ...miss, diagnostics: { ...base.diagnostics, iterationLimits: 1 } }, 4)).toBe(game);
  });
  it.each(['3', '4'] as const)('changes cue roles without moving physical balls in %s-ball matches', mode => {
    const original = presets[mode][0].balls;
    let game = createVersusGame(mode, [10, 10], false, ['', '']);
    game = advanceVersusTurn(settleVersusShot(game, miss, 1));
    const yellowBalls = selectCueBall(original, mode, versusCueColor(game));
    expect(selectedCueColor(yellowBalls)).toBe('yellow');
    expect(validBalls(yellowBalls, mode)).toBe(true);
    for (const ball of original) expect(yellowBalls.find(other => other.color === ball.color && other.x === ball.x && other.y === ball.y)).toBeDefined();
    game = advanceVersusTurn(settleVersusShot(game, miss, 2));
    const whiteBalls = selectCueBall(yellowBalls, mode, versusCueColor(game));
    expect(selectedCueColor(whiteBalls)).toBe('white');
    expect(validBalls(whiteBalls, mode)).toBe(true);
    expect(whiteBalls).toEqual(original);
  });
});
