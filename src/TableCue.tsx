import { useEffect, useRef, type PointerEvent, type RefObject, type KeyboardEvent } from 'react';
import type { Ball, Point } from './engine';
import { R } from './engine';
import type { ShotSettings } from './simulation';
import { cueLayout } from './cueLayout';
import { cueAngleFromPoint, cueDragHeading, cuePullPower, normalizeCueAngle } from './cueControls';

type Props = { hitRadius: number; onAdjustingChange: (active: boolean) => void; balls: Ball[]; settings: ShotSettings; svgRef: RefObject<SVGSVGElement | null>; onChange: (change: Partial<ShotSettings>) => void };
export default function TableCue({ hitRadius, onAdjustingChange, balls, settings, svgRef, onChange }: Props) {
  const drag = useRef<{ pointerId: number; kind: 'aim' | 'power'; cue: Point; startAngle: number; startPointerAngle: number; screenToWorld: DOMMatrix; startPower: number; startDistance: number; rear: Point } | null>(null);
  const frame = useRef<number | null>(null), queued = useRef<Partial<ShotSettings> | null>(null);
  useEffect(() => () => { if (frame.current !== null) cancelAnimationFrame(frame.current); onAdjustingChange(false); }, [onAdjustingChange]);
  function flush() {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    const change = queued.current; queued.current = null;
    if (change) onChange(change);
  }
  function queue(change: Partial<ShotSettings>) {
    queued.current = change;
    if (frame.current === null) frame.current = requestAnimationFrame(flush);
  }
  const { cue, angle, rear, maxBack, butt, front } = cueLayout(balls, settings);
  function start(event: PointerEvent<SVGGElement>, kind: 'aim' | 'power') {
    if (drag.current || event.button !== 0) return;
    const matrix = svgRef.current?.getScreenCTM(); if (!matrix) return;
    const screenToWorld = matrix.inverse();
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(screenToWorld);
    event.preventDefault(); event.stopPropagation(); event.currentTarget.focus(); event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointerId: event.pointerId, kind, cue: { ...cue }, startAngle: angle, startPointerAngle: cueAngleFromPoint(cue, p), screenToWorld, startPower: settings.power, startDistance: (p.x - cue.x) * rear.x + (p.y - cue.y) * rear.y, rear };
    onAdjustingChange(true);
  }
  function move(event: PointerEvent) {
    const gesture = drag.current;
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    event.stopPropagation();
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(gesture.screenToWorld);
    if (gesture.kind === 'aim') {
      if (Math.hypot(p.x - gesture.cue.x, p.y - gesture.cue.y) < 18) return;
      queue({ aimMode: 'free', cueAngle: cueDragHeading(gesture.startAngle, gesture.startPointerAngle, cueAngleFromPoint(gesture.cue, p)) });
    } else {
      const distance = (p.x - gesture.cue.x) * gesture.rear.x + (p.y - gesture.cue.y) * gesture.rear.y;
      queue({ power: cuePullPower(gesture.startPower, gesture.startDistance, distance) });
    }
  }
  function aimKeyDown(event: KeyboardEvent<SVGGElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault(); event.stopPropagation();
    onChange({ aimMode: 'free', cueAngle: normalizeCueAngle(angle + (event.key === 'ArrowLeft' ? -1 : 1) * (event.shiftKey ? .1 : 1)) });
  }
  function end(event: PointerEvent) {
    if (!drag.current || event.pointerId !== drag.current.pointerId) return;
    if (event.type === 'pointerup') move(event);
    flush(); drag.current = null; onAdjustingChange(false); event.stopPropagation();
  }
  const common = { onPointerMove: move, onPointerUp: end, onPointerCancel: end, onLostPointerCapture: end };
  return <g className="table-cue" transform={`translate(${cue.x} ${cue.y}) rotate(${angle})`}>
    <path d={`M${-maxBack} 0H${-R - 6}`} stroke="#d4e4aa" strokeWidth="1.5" strokeDasharray="3 5" opacity=".55" pointerEvents="none"/>
    <g {...common} data-rear="true" tabIndex={0} role="slider" aria-label="큐대 방향 조절" aria-valuemin={-180} aria-valuemax={180} aria-valuenow={Number(normalizeCueAngle(angle).toFixed(1))} aria-valuetext={`${angle.toFixed(1)}도. 방향키 1도, Shift와 좌우 방향키 0.1도 조정.`} onPointerDown={event => start(event, 'aim')} onKeyDown={aimKeyDown}>
      <path d={`M${-butt} 0H${-R - 5}`} stroke="transparent" strokeWidth={hitRadius * 2}/>
      <path d={`M${-butt} 0H${-R - 9}`} stroke="#bc925b" strokeWidth="8" strokeLinecap="round"/>
      <path d={`M${-butt} -1H${-R - 10}`} stroke="#ebce96" strokeWidth="2" strokeLinecap="round" opacity=".8"/>
      <path d={`M${-R - 18} 0H${-R - 8}`} stroke="#f2efda" strokeWidth="6"/><path d={`M${-R - 8} 0h3`} stroke="#8cc6c3" strokeWidth="6"/>
      <g className="cue-drag-hint" aria-hidden="true" pointerEvents="none" transform={`translate(${-(butt + R + 9) / 2} 0) scale(${hitRadius / 22})`}>
        <path d="M0-18L4-11H-4ZM0 18L-4 11H4Z" fill="#e9d8a1" opacity=".88"/>
      </g>
    </g>
    <g {...common} className="cue-power-handle" tabIndex={0} role="slider" aria-label="큐대 힘 조절" aria-valuemin={5} aria-valuemax={100} aria-valuenow={settings.power} aria-valuetext={`${settings.power}퍼센트. 큐 끝을 뒤로 당겨 힘을 키우세요.`} onPointerDown={event => start(event, 'power')} onKeyDown={event => { if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) { event.preventDefault(); event.stopPropagation(); onChange({ power: Math.max(5, Math.min(100, settings.power + (event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -5 : 5))) }); } }}>
      <circle cx={-butt} cy="0" r={hitRadius} fill="transparent"/><circle cx={-butt} cy="0" r="12" fill="#e5cb85" stroke="#f8edc5" strokeWidth="2"/><path d={`M${-butt - 4} 0h8M${-butt} -4v8`} stroke="#866a30" strokeWidth="1.5"/>
    </g>
    <g {...common} className="cue-aim-handle" tabIndex={0} role="slider" aria-label="조준 방향 핸들" aria-valuetext={`${angle.toFixed(1)}도. 방향키 1도, Shift와 좌우 방향키 0.1도 조정.`} aria-valuemin={-180} aria-valuemax={180} aria-valuenow={Number(normalizeCueAngle(angle).toFixed(1))} onPointerDown={event => start(event, 'aim')} onKeyDown={aimKeyDown}>
      <circle cx={front} cy="0" r={hitRadius} fill="transparent"/><circle cx={front} cy="0" r="10" fill="#e4edca" fillOpacity=".15" stroke="#dce9ba" strokeWidth="1.5"/><path d={`M${front - 5} 0h10M${front} -5v10`} stroke="#dce9ba" strokeWidth="1.2"/>
    </g>
  </g>;
}
