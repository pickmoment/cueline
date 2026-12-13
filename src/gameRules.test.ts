import { afterEach, describe, expect, it, vi } from 'vitest';
import { presets, type Mode } from './engine';
import { defaultShot, simulateShot, type ShotEvent } from './simulation';
import { defaultGameRules, legacyGameRules, shotPenalty, shotPoints, type GameRules } from './gameRules';
import { createSoloGame, gameRecordKey, readGameRecords, recordCompletedGame, settleSoloShot } from './game';
import { advanceVersusTurn, createVersusGame, settleVersusShot } from './versus';

const base = simulateShot(presets['4'][0].balls, '4', defaultShot);
const ball: ShotEvent = { kind: 'ball', time: 1, ballId: 'red', label: '빨간 공' };
const cushion: ShotEvent = { kind: 'cushion', time: .5, label: '위' };
const score = { ...base, truncated: false, diagnostics: { ...base.diagnostics, iterationLimits: 0 }, success: true, foul: false, objectHits: ['red', 'red2'], events: [ball] };
const bank = { ...score, events: [cushion, ball] };
const noContact = { ...score, success: false, objectHits: [], events: [cushion] };
const foul = { ...bank, foul: true };
const oneTarget = { ...score, success: false, objectHits: ['red'] };
afterEach(() => vi.unstubAllGlobals());

const combinations = Array.from({ length: 8 }, (_, mask): GameRules => ({
  noContactPenalty: !!(mask & 1), opponentContactPenalty: !!(mask & 2), bankShotDouble: !!(mask & 4),
}));

describe('selectable game scoring rules', () => {
  it.each(combinations)('applies independent toggles: %j', rules => {
    expect(shotPoints('4', noContact, rules)).toBe(rules.noContactPenalty ? -1 : 0);
    expect(shotPoints('4', foul, rules)).toBe(rules.opponentContactPenalty ? -1 : 0);
    expect(shotPoints('4', { ...foul, objectHits: [] }, rules)).toBe(rules.opponentContactPenalty ? -1 : 0);
    expect(shotPoints('4', oneTarget, rules)).toBe(0);
    expect(shotPoints('4', score, rules)).toBe(1);
    expect(shotPoints('4', bank, rules)).toBe(rules.bankShotDouble ? 2 : 1);
    expect(shotPoints('4', { ...bank, success: false }, rules)).toBe(0);
    expect(shotPoints('3', noContact, rules)).toBe(0);
    expect(shotPoints('3', bank, rules)).toBe(rules.bankShotDouble ? 2 : 1);
  });
  it('requires a cushion strictly before the first ball, rather than between target contacts', () => {
    const rules = { ...defaultGameRules, bankShotDouble: true };
    for (const events of [[ball, { ...cushion, time: 2 }], [{ ...cushion, time: 1 }, ball], []]) {
      expect(shotPoints('4', { ...score, events }, rules)).toBe(1);
    }
    expect(shotPenalty('4', foul, rules)).toBe('상대 공 접촉');
    expect(shotPenalty('4', noContact, rules)).toBe('공을 맞히지 못함');
  });
  it.each([noContact, foul])('subtracts once, resets the run and ends the solo inning', result => {
    let game = createSoloGame('4', 2, false);
    game = settleSoloShot(game, score, 1);
    game = settleSoloShot(game, score, 2);
    game = settleSoloShot(game, result, 3);
    expect(game).toMatchObject({ score: 1, run: 0, bestRun: 2, inning: 2, shots: 3 });
    expect(settleSoloShot(game, result, 3)).toBe(game);
    expect(settleSoloShot(game, result, 4)).toMatchObject({ score: 0, finished: true });
    expect(settleSoloShot(createSoloGame('4', 2, false), result, 1).score).toBe(0);
  });
  it.each([noContact, foul])('subtracts from only the shooter and hands over in versus', result => {
    let game = createVersusGame('4', [5, 5], false, ['', '']);
    game = settleVersusShot(game, score, 1);
    game = settleVersusShot(game, result, 2);
    expect(game.players.map(player => player.score)).toEqual([0, 0]);
    expect(game.players[0]).toMatchObject({ run: 0, bestRun: 1, shots: 2 });
    expect(game.turnEnded).toBe(true);
    expect(settleVersusShot(game, result, 2)).toBe(game);
    expect(advanceVersusTurn(game).currentPlayer).toBe(1);
  });
  it.each(['3', '4'] as Mode[])('counts bank points in the run and wins when passing the target in %s-ball', mode => {
    const rules = { ...defaultGameRules, bankShotDouble: true };
    const solo = settleSoloShot(createSoloGame(mode, 5, false, rules), bank, 1);
    expect(solo).toMatchObject({ score: 2, run: 2, bestRun: 2, inning: 1 });
    let game = settleVersusShot(createVersusGame(mode, [3, 3], false, ['', ''], rules), bank, 1);
    expect(game.finished).toBe(false);
    game = settleVersusShot(game, bank, 2);
    expect(game.players[0]).toMatchObject({ score: 4, run: 4, bestRun: 4 });
    expect(game.finished).toBe(true);
  });
  it('keeps incomplete results out of both penalties and bonus points', () => {
    const rules = { ...defaultGameRules, bankShotDouble: true };
    const solo = createSoloGame('4', 5, false, rules);
    const versus = createVersusGame('4', [5, 5], false, ['', ''], rules);
    for (const result of [noContact, bank]) {
      for (const invalid of [{ ...result, truncated: true }, { ...result, diagnostics: { ...result.diagnostics, iterationLimits: 1 } }]) {
        expect(settleSoloShot(solo, invalid, 1)).toBe(solo);
        expect(settleVersusShot(versus, invalid, 1)).toBe(versus);
      }
    }
  });
  it('takes a copy of the selected rules when a game starts', () => {
    const rules = { ...defaultGameRules };
    const solo = createSoloGame('4', 5, false, rules);
    const versus = createVersusGame('4', [5, 5], false, ['', ''], rules);
    rules.bankShotDouble = true;
    expect(solo.rules.bankShotDouble).toBe(false);
    expect(versus.rules.bankShotDouble).toBe(false);
  });
});

describe('records with scoring variants', () => {
  it('separates all eight 4-ball variants and keeps legacy records in their original rules', () => {
    expect(new Set(combinations.map(rules => gameRecordKey(createSoloGame('4', 5, false, rules)))).size).toBe(8);
    expect(gameRecordKey(createSoloGame('4', 5, false, legacyGameRules))).toBe('4:5:solo');
    expect(new Set(combinations.map(rules => gameRecordKey(createSoloGame('3', 5, false, rules)))).size).toBe(2);
  });
  it('reloads bonus scores above the shot count and runs above the final score after penalties', () => {
    const rules = { ...defaultGameRules, bankShotDouble: true };
    let game = settleSoloShot(createSoloGame('4', 1, false, rules), bank, 1);
    game = settleSoloShot(game, bank, 2);
    game = settleSoloShot(game, foul, 3);
    expect(game).toMatchObject({ finished: true, score: 3, bestRun: 4, shots: 3 });
    const records = recordCompletedGame({}, game, 100);
    const bonusOnly = { ...game, id: 'bonus-only', score: 4, shots: 2 };
    const combined = recordCompletedGame(records, bonusOnly, 101);
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(combined) });
    expect(readGameRecords()).toEqual(combined);
    expect(readGameRecords()[gameRecordKey(game)]).toHaveLength(2);
  });
});
