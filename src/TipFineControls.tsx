import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crosshair, X } from 'lucide-react';
import type { Point } from './engine';
import CueTipDiagram from './CueTipDiagram';
import TipStrength from './TipStrength';
import { describeTip } from './tipDisplay';
import { clampTip, tipKeyChange } from './tipGesture';
import { BALL_RADIUS } from './physics';

type Props = { x: number; y: number; color: string; onChange: (point: Point) => void; onClose: () => void; onAdjustingChange: (active: boolean) => void };
export default function TipFineControls({ x, y, color, onChange, onClose, onAdjustingChange }: Props) {
  const dialog = useRef<HTMLDialogElement>(null), svg = useRef<SVGSVGElement>(null), dragging = useRef(false);
  const tip = describeTip(x, y);
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => () => { if (dragging.current) onAdjustingChange(false); }, [onAdjustingChange]);
  function endDrag() { if (dragging.current) { dragging.current = false; onAdjustingChange(false); } }
  const move = (clientX: number, clientY: number, start = false) => {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    if (start && Math.hypot((point.x - 70) / 46, (62 - point.y) / 46) > 1) return false;
    onChange(clampTip((point.x - 70) / 46, (62 - point.y) / 46));
    return true;
  };
  const nudge = (key: string) => { const point = tipKeyChange(x, y, key); if (point) onChange(point); };
  // A table-only floating panel suppresses pointer events and may become inert.
  // Mount the modal outside that panel so all of its controls remain interactive.
  return createPortal(<dialog ref={dialog} className="modal tip-adjust-dialog" aria-label="당점 미세 조절" onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }} onKeyDown={event => {
    if (event.key === 'Escape') { event.stopPropagation(); return; }
    const point = tipKeyChange(x, y, event.key, event.shiftKey);
    if (point) { event.preventDefault(); event.stopPropagation(); onChange(point); }
  }}>
    <header className="tip-adjust-head"><h2>당점 미세 조절</h2><button className="icon-button" aria-label="당점 미세 조절 닫기" onClick={onClose}><X size={19}/></button></header>
    <p className="tip-adjust-intro">큰 공에서 고르거나, 방향 버튼으로 <b>약 0.3mm씩</b> 맞추세요.</p>
    <div className="tip-adjust-stage">
      <svg ref={svg} className="tip-adjust-diagram" viewBox="0 0 140 124" role="group" tabIndex={0} aria-label={`확대 당점 선택. ${tip.description}`} onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        if (!move(event.clientX, event.clientY, true)) return;
        event.preventDefault(); event.currentTarget.focus({ preventScroll: true }); event.currentTarget.setPointerCapture(event.pointerId);
        dragging.current = true; onAdjustingChange(true);
      }} onPointerMove={event => { if (dragging.current) move(event.clientX, event.clientY); }} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}>
        <CueTipDiagram x={x} y={y} color={color}/>
      </svg>
      <div className="tip-adjust-pad" role="group" aria-label="당점 방향 미세 조절">
        <button className="tip-adjust-up" aria-label="당점 위로 미세 조정" onClick={() => nudge('ArrowUp')}><ArrowUp size={20}/></button>
        <button className="tip-adjust-left" aria-label="당점 왼쪽으로 미세 조정" onClick={() => nudge('ArrowLeft')}><ArrowLeft size={20}/></button>
        <button className="tip-adjust-center" aria-label="당점 중앙으로" title="중앙으로 · Home" onClick={() => onChange({ x: 0, y: 0 })}><Crosshair size={20}/><span>중앙</span></button>
        <button className="tip-adjust-right" aria-label="당점 오른쪽으로 미세 조정" onClick={() => nudge('ArrowRight')}><ArrowRight size={20}/></button>
        <button className="tip-adjust-down" aria-label="당점 아래로 미세 조정" onClick={() => nudge('ArrowDown')}><ArrowDown size={20}/></button>
      </div>
    </div>
    <dl className="tip-adjust-axes">
      <div><dt>좌우</dt><dd>{Math.abs(x) < 1e-9 ? '중앙' : `${x < 0 ? '왼쪽' : '오른쪽'} ${(Math.abs(x) * BALL_RADIUS * 1000).toFixed(2)}mm`}</dd></div>
      <div><dt>상하</dt><dd>{Math.abs(y) < 1e-9 ? '중앙' : `${y > 0 ? '위' : '아래'} ${(Math.abs(y) * BALL_RADIUS * 1000).toFixed(2)}mm`}</dd></div>
    </dl>
    <TipStrength x={x} y={y}/>
    <p className="tip-adjust-distance">중심에서 <b>{tip.millimetres.toFixed(1)}mm</b><span>방향키로 조절 · Shift로 더 작게 · Home으로 중앙</span></p>
    <p className="tip-adjust-note">점선 원은 최대 100%, 작은 원은 50%예요. 비율은 중심에서 벗어난 정도이며, 실제 회전 효과는 힘·거리·쿠션에도 달려요.</p>
    <button className="tip-adjust-done" onClick={onClose}>완료</button>
  </dialog>, document.body);
}
