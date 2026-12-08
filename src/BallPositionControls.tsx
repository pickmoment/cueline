import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import type { Ball, Point } from './engine';

type Props = { balls: Ball[]; activeId: string; onSelect: (id: string) => void; onNudge: (delta: Point) => void };
export default function BallPositionControls({ balls, activeId, onSelect, onNudge }: Props) {
  return <div className="position-controls">
    <div className="ball-picker" aria-label="옮길 공 선택">{balls.map(ball => <button key={ball.id} className={activeId === ball.id ? 'active' : ''} aria-pressed={activeId === ball.id} onClick={() => onSelect(ball.id)}><i style={{ background: ball.color }}/>{ball.label}</button>)}</div>
    <div className="ball-nudge"><span>선택한 공 이동</span>{[
      { Icon: ArrowLeft, x: -15, y: 0, label: '왼쪽' },
      { Icon: ArrowUp, x: 0, y: -15, label: '위' },
      { Icon: ArrowDown, x: 0, y: 15, label: '아래' },
      { Icon: ArrowRight, x: 15, y: 0, label: '오른쪽' },
    ].map(({ Icon, x, y, label }) => <button key={label} aria-label={`공을 ${label} 방향으로 이동`} onClick={() => onNudge({ x, y })}><Icon size={17}/></button>)}</div>
  </div>;
}
