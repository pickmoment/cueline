import { Trophy } from 'lucide-react';
import type { Mode } from './engine';
import type { VersusGame } from './versus';
import GameRulesControls from './GameRulesControls';
import type { GameRules } from './gameRules';

export function VersusSetup({ rules, onRules, mode, targets, onTarget, names, onName, assisted, onAssisted, onStart }: {
  rules: GameRules; onRules: (rules: GameRules) => void;
  mode: Mode; targets: [string, string]; onTarget: (index: 0 | 1, value: string) => void;
  names: [string, string]; onName: (index: 0 | 1, value: string) => void;
  assisted: boolean; onAssisted: (value: boolean) => void; onStart: () => void;
}) {
  return <form className="solo-setup" onSubmit={event => { event.preventDefault(); onStart(); }}>
    <p className="modal-intro">한 기기에서 번갈아 치는 {mode}구 대전이에요. 각자 자신의 목표 점수에 먼저 도달하면 승리해요.</p>
    <GameRulesControls mode={mode} rules={rules} onChange={onRules}/>
    <div className="versus-name-fields">{([0, 1] as const).map(index => <fieldset key={index} className="versus-player-setup">
      <legend><i className={`versus-ball ${index === 0 ? 'white' : 'yellow'}`}/>{index === 0 ? '플레이어 1 · 흰 공 · 선공' : '플레이어 2 · 노란 공'}</legend>
      <label className="field-label" htmlFor={`versus-player-${index}`}>플레이어 {index + 1} 이름</label>
      <input id={`versus-player-${index}`} className="text-input" value={names[index]} maxLength={20} placeholder={`플레이어 ${index + 1}`} onChange={event => onName(index, event.target.value)}/>
      <label className="field-label" htmlFor={`versus-target-${index}`}>플레이어 {index + 1} 목표 점수</label>
      <div className="solo-inning-options">{[5, 10, 20].map(value => <button type="button" key={value} aria-pressed={targets[index] === String(value)} onClick={() => onTarget(index, String(value))}>{value}점</button>)}</div>
      <div className="solo-innings-input"><input id={`versus-target-${index}`} className="text-input" type="number" min="1" max="100" step="1" required value={targets[index]} aria-describedby="versus-target-hint" onChange={event => onTarget(index, event.target.value)}/><span>점</span></div>
    </fieldset>)}</div>
    <p id="versus-target-hint" className="solo-note">목표 점수는 플레이어별로 1~100점 중 다르게 정할 수 있어요.</p>
    <label className="solo-assistance"><input type="checkbox" checked={assisted} onChange={event => onAssisted(event.target.checked)}/><span>추천 길 · 궤적 도움 사용<small>두 플레이어에게 같은 도움 설정을 적용해요.</small></span></label>
    <p className="solo-note">득점하면 계속 치고, 실패·파울이면 차례를 넘겨요. 후공의 마지막 공격 없이 자신의 목표 점수 도달 즉시 끝나요. 공이 모두 멈추면 집계하고, 다음 샷 버튼으로 진행해요.</p>
    <button className="primary-button" type="submit"><Trophy size={16}/>대전 시작</button>
    <p className="solo-note">진행 중인 대전은 새로고침·종료 시 저장되지 않아요.</p>
  </form>;
}

export function VersusResult({ game }: { game: VersusGame }) {
  return <div className="solo-result versus-result"><Trophy size={30}/>
    <h3>{game.finished ? `${game.players[game.currentPlayer].name} 승리!` : '2인 대전 진행 중'}</h3>
    <strong>{game.players[0].score}<small>:</small>{game.players[1].score}</strong>
    <p>{game.mode}구 · {game.turn}번째 차례</p>
    <div className="versus-result-players">{game.players.map((player, index) => <div key={index}>
      <span className={`versus-ball ${index === 0 ? 'white' : 'yellow'}`}/><b>{player.name}</b><span>{player.score}/{player.targetScore}점 · 최고 연속 {player.bestRun}점 · {player.shots}샷</span>
    </div>)}</div>
  </div>;
}
