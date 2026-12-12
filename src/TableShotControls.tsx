import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { Move, MoveHorizontal, MoveVertical } from 'lucide-react';
import { H, W, type Ball, type Point } from './engine';
import { cueLayout } from './cueLayout';
import { cueTipName } from './billiardLanguage';
import type { ShotSettings } from './simulation';
import { shotButtonPosition } from './tableControlPosition';
import { strokeBias, strokeLabel } from './strokes';
import { shotButtonDrag, type ShotDragAxis } from './shotButtonGesture';

type Props = { adjusting: boolean; balls: Ball[]; settings: ShotSettings; svgRef: RefObject<SVGSVGElement | null>; disabled: boolean; onChange: (change: Partial<ShotSettings>) => void; onAdjustingChange: (active: boolean) => void; onShoot: () => void };
export default function TableShotControls({ adjusting, balls, settings, svgRef, disabled, onChange, onAdjustingChange, onShoot }: Props) {
  const ref = useRef<HTMLButtonElement>(null);
  const gesture = useRef<{ pointerId: number; x: number; y: number; power: number; angle: number; axis: ShotDragAxis | null; held: boolean } | null>(null);
  const suppressClick = useRef(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [adjustmentMode, setAdjustmentMode] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [dragAxis, setDragAxis] = useState<ShotDragAxis | null>(null);
  const clearHold = () => { if (holdTimer.current !== null) clearTimeout(holdTimer.current); holdTimer.current = null; };
  useEffect(() => () => { clearHold(); if (gesture.current?.axis || gesture.current?.held) onAdjustingChange(false); }, [onAdjustingChange]);
  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId) return;
    const next = shotButtonDrag(active, { x: event.clientX, y: event.clientY }, active.axis);
    if (!next.axis || !next.change) return;
    if (!active.axis) {
      clearHold(); active.axis = next.axis; suppressClick.current = true;
      setDragAxis(next.axis); onAdjustingChange(true);
    }
    onChange(next.change);
  }
  function finishDrag(event: PointerEvent<HTMLButtonElement>) {
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId) return;
    if (event.type === 'pointerup') moveDrag(event);
    else suppressClick.current = true;
    clearHold(); gesture.current = null;
    setPressed(false); setDragAxis(null); setAdjustmentMode(false);
    if (active.axis || active.held) onAdjustingChange(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  const [position, setPosition] = useState<Point | null>(null);
  useLayoutEffect(() => {
    const svg = svgRef.current, root = ref.current?.offsetParent as HTMLElement | null;
    if (!svg || !root) return;
    const update = () => {
      if (adjusting || gesture.current) return;
      const matrix = svg.getScreenCTM(); if (!matrix) return;
      const rect = root.getBoundingClientRect();
      const screen = (p: Point) => {
        const point = new DOMPoint(p.x, p.y).matrixTransform(matrix);
        return { x: point.x - rect.left, y: point.y - rect.top };
      };
      const { cue, rear, dir, butt, front } = cueLayout(balls, settings);
      const cuePoint = screen(cue);
      const buttPoint = screen({ x: cue.x + rear.x * butt, y: cue.y + rear.y * butt });
      const aimPoint = screen({ x: cue.x + dir.x * front, y: cue.y + dir.y * front });
      const obstacles = [...balls.map(screen), buttPoint, aimPoint];
      // Keep the small button clear of floating sights and the table toolbar.
      root.closest('.studio-board')?.querySelectorAll('.table-sight, .controller-inputs, .table-toolbar').forEach(element => {
        const box = element.getBoundingClientRect();
        if (!box.width || !box.height) return;
        for (let x = box.left; x <= box.right + 20; x += 20) {
          for (let y = box.top; y <= box.bottom + 20; y += 20) {
            obstacles.push({ x: Math.min(x, box.right) - rect.left, y: Math.min(y, box.bottom) - rect.top });
          }
        }
      });
      const corners = [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: 0, y: H }, { x: W, y: H }].map(screen);
      const felt = {
        left: Math.min(...corners.map(point => point.x)), right: Math.max(...corners.map(point => point.x)),
        top: Math.min(...corners.map(point => point.y)), bottom: Math.max(...corners.map(point => point.y)),
      };
      const next = shotButtonPosition(rect.width, rect.height, cuePoint, buttPoint, aimPoint, obstacles, felt);
      setPosition(old => old && Math.hypot(next.x - old.x, next.y - old.y) < .5 ? old : next);
    };
    const observer = new ResizeObserver(update); observer.observe(root);
    root.closest('.studio-board')?.querySelectorAll('.table-sight, .controller-inputs, .table-toolbar').forEach(element => observer.observe(element));
    const transforms = new MutationObserver(update); transforms.observe(svg, { attributes: true, attributeFilter: ['style'] });
    root.closest('.studio-board')?.querySelectorAll('.table-sight, .controller-inputs').forEach(panel => transforms.observe(panel, { attributes: true, attributeFilter: ['style'] }));
    update();
    return () => { observer.disconnect(); transforms.disconnect(); };
  }, [balls, settings, svgRef, adjusting, pressed]);
  const strokeText = strokeBias(settings) === 0 ? '중립 0' : strokeLabel(settings);
  const AdjustmentIcon = dragAxis === 'aim' ? MoveHorizontal : dragAxis === 'power' ? MoveVertical : Move;
  return <button ref={ref} className={`table-shoot-button ${dragAxis || adjustmentMode ? 'is-dragging' : ''}`} style={{ left: position?.x ?? 0, top: position?.y ?? 0, visibility: position ? 'visible' : 'hidden' }} data-drag-axis={dragAxis ?? undefined} disabled={disabled && !pressed}
    onPointerDown={event => {
      if (disabled || gesture.current || !event.isPrimary || event.button !== 0) return;
      event.preventDefault();
      suppressClick.current = false;
      gesture.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, power: settings.power, angle: cueLayout(balls, settings).angle, axis: null, held: false };
      const active = gesture.current;
      clearHold();
      holdTimer.current = setTimeout(() => {
        holdTimer.current = null;
        if (gesture.current !== active) return;
        active.held = true; suppressClick.current = true;
        setAdjustmentMode(true); onAdjustingChange(true);
      }, 350);
      setPressed(true); event.currentTarget.focus({ preventScroll: true }); event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={moveDrag} onPointerUp={finishDrag} onPointerCancel={finishDrag} onLostPointerCapture={finishDrag}
    onContextMenu={event => event.preventDefault()}
    onClick={event => { if (gesture.current || disabled || (event.detail > 0 && suppressClick.current)) return; onShoot(); }} aria-label="치기" aria-description={`당점 ${cueTipName(settings.tipX, settings.tipY)}, 타격 힘 ${settings.power}%, 스트로크 ${strokeLabel(settings)}. 길게 누르면 조정 모드. 상하로 힘 조절, 좌우로 방향 조절. 짧게 누르면 치기.`} title={`당점 ${cueTipName(settings.tipX, settings.tipY)} · 힘 ${settings.power}% · 스트로크 ${strokeLabel(settings)} · 길게 눌러 조정 · 상하로 힘 · 좌우로 방향 · 짧게 눌러 치기`}>
    <svg className="shot-power-ring" viewBox="0 0 52 52" fill="none" aria-hidden="true">
      <circle className="shot-power-track" cx="26" cy="26" r="24.5"/>
      <circle className="shot-power-value" cx="26" cy="26" r="24.5" pathLength="100" strokeDasharray={`${settings.power} 100`} transform="rotate(-90 26 26)"/>
    </svg>
    {adjustmentMode || dragAxis ? <AdjustmentIcon className="shot-adjustment-icon" size={28} strokeWidth={1.7} aria-hidden="true"/> : <svg className="shot-strike-icon" width="34" height="34" viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 6v4.5C8.8 12 7 14.7 7 18v5.5c0 3 2.4 5.5 5.5 5.5H23c2.8 0 5-2.2 5-5v-6c0-3.3-1.5-5.8-4-7.5V6" fill="#234b3a"/>
    <path d="m2 19 32 1v2L2 23z" fill="#dac184" stroke="#f1dda3"/>
    <path d="M31 20v2" stroke="#fff8db"/>
    <path d="M7 19v6a2.5 2.5 0 0 0 5 0v-5M12 21v6a2.5 2.5 0 0 0 5 0v-6M17 22v5a2.5 2.5 0 0 0 5 0v-5M22 23v2a2.5 2.5 0 0 0 5 0v-4" fill="#234b3a"/>
    <path d="m26 15-7 3a2.4 2.4 0 0 0 1.8 4.4l4.3-1.7" fill="#234b3a"/>
  </svg>}
    <svg className="shot-tip-indicator" viewBox="0 0 52 52" aria-hidden="true">
      <path d="M26 8v36M8 26h36" fill="none" stroke={balls[0].color} strokeWidth=".7" strokeOpacity=".18"/>
      <circle className="shot-tip-dot" cx={26 + settings.tipX * 24} cy={26 - settings.tipY * 24} r="3.3" fill="#d95640" stroke="#fffdf0" strokeWidth="1.5"/>
    </svg>
    <span className="shot-power-number" aria-hidden="true">{settings.power}%</span>
    <span className="shot-stroke-number" aria-hidden="true">{strokeText}</span>
  </button>;
}
