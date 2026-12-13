import type { Mode } from './engine';
import { gameRulesLabel, type GameRules } from './gameRules';

export default function GameRulesControls({ mode, rules, onChange }: {
  mode: Mode; rules: GameRules; onChange: (rules: GameRules) => void;
}) {
  const options: { key: keyof GameRules; label: string; description: string }[] = [
    ...(mode === '4' ? [
      { key: 'noContactPenalty' as const, label: '아무 공도 못 맞히면 1점 감점', description: '쿠션만 맞힌 경우도 포함해요. 최저 점수는 0점이에요.' },
      { key: 'opponentContactPenalty' as const, label: '상대 공을 맞히면 1점 감점', description: '빨간 공 두 개를 맞혔어도 상대 공을 맞히면 적용해요.' },
    ] : []),
    { key: 'bankShotDouble', label: '뱅크샷 득점은 2점', description: '내 공이 첫 목적구보다 쿠션에 먼저 닿고, 득점 조건을 충족하면 2점이에요.' },
  ];
  return <fieldset className="game-rules-controls"><legend>게임 규칙 선택</legend>
    {options.map(option => <label className="solo-assistance" key={option.key}>
      <input type="checkbox" checked={rules[option.key]} onChange={event => onChange({ ...rules, [option.key]: event.target.checked })}/>
      <span>{option.label}<small>{option.description}</small></span>
    </label>)}
    {mode === '4' && <p className="solo-note">빨간 공 하나만 맞히면 감점 없이 차례만 끝나요. 감점을 꺼도 상대 공 접촉은 파울로 차례가 끝나요.</p>}
  </fieldset>;
}

export function GameRulesSummary({ mode, rules }: { mode: Mode; rules: GameRules }) {
  return <p className="solo-note">선택한 규칙: {gameRulesLabel(mode, rules)}</p>;
}
