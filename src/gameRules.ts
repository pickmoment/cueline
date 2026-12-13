import type { Mode } from './engine';
import type { ShotSimulation } from './simulation';

export type GameRules = { noContactPenalty: boolean; opponentContactPenalty: boolean; bankShotDouble: boolean };
export const defaultGameRules: GameRules = { noContactPenalty: true, opponentContactPenalty: true, bankShotDouble: false };
export const legacyGameRules: GameRules = { noContactPenalty: false, opponentContactPenalty: false, bankShotDouble: false };

export function shotPenalty(mode: Mode, result: ShotSimulation, rules: GameRules) {
  if (mode !== '4') return null;
  if (result.foul && rules.opponentContactPenalty) return '상대 공 접촉';
  return !result.foul && result.objectHits.length === 0 && rules.noContactPenalty ? '공을 맞히지 못함' : null;
}

export function shotPoints(mode: Mode, result: ShotSimulation, rules: GameRules) {
  if (shotPenalty(mode, result, rules)) return -1;
  if (!result.success || result.foul) return 0;
  const firstBall = result.events.find(event => event.kind === 'ball');
  const bank = firstBall && result.events.some(event => event.kind === 'cushion' && event.time < firstBall.time);
  return rules.bankShotDouble && bank ? 2 : 1;
}

export function gameRulesKey(mode: Mode, rules: GameRules) {
  const bits = `${Number(mode === '4' && rules.noContactPenalty)}${Number(mode === '4' && rules.opponentContactPenalty)}${Number(rules.bankShotDouble)}`;
  return bits === '000' ? '' : `:rules-${bits}`;
}

export function gameRulesLabel(mode: Mode, rules: GameRules) {
  return [mode === '4' && `공 미접촉 감점 ${rules.noContactPenalty ? '켬' : '끔'}`,
    mode === '4' && `상대 공 감점 ${rules.opponentContactPenalty ? '켬' : '끔'}`,
    `뱅크샷 2점 ${rules.bankShotDouble ? '켬' : '끔'}`].filter(Boolean).join(' · ');
}
