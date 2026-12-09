import type { Point } from './engine';
import type { ShotSettings } from './simulation';

export default function TableTipPicker({ position, color, settings }: { position: Point; color: string; settings: ShotSettings }) {
  const x = Math.round(settings.tipX * 100), y = Math.round(settings.tipY * 100);
  return <div className="table-tip-picker" style={{ left: position.x, top: position.y }} role="img" aria-label={`당점 조절. 좌우 ${x}, 상하 ${y}`}>
    <header><span>당점</span><output>{Math.abs(x) < 5 ? '중앙' : x < 0 ? '왼쪽' : '오른쪽'}{y > 5 ? ' 위' : y < -5 ? ' 아래' : ''}</output></header>
    <svg viewBox="0 0 140 124" aria-hidden="true">
      <defs><radialGradient id="table-tip-cue" cx="32%" cy="24%"><stop stopColor="#fff"/><stop offset="1" stopColor={color}/></radialGradient></defs>
      <circle cx="70" cy="62" r="46" fill="url(#table-tip-cue)" stroke="#c3cbb1"/>
      <circle cx="70" cy="62" r="25.3" fill="none" stroke="#8d9f78" strokeDasharray="2 4"/>
      <path d="M70 16V108M24 62H116" stroke="#9daa86" strokeDasharray="2 4"/>
      <circle cx={70 + settings.tipX * 46} cy={62 - settings.tipY * 46} r="5.5" fill="#5c8051" stroke="white" strokeWidth="2"/>
      <text x="70" y="10" textAnchor="middle">밀기</text><text x="70" y="121" textAnchor="middle">끌기</text>
    </svg>
    <span>누른 채 움직여 조절</span>
  </div>;
}
