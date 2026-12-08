import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Play } from 'lucide-react';
import { type Ball, type Point } from './engine';
import { cueAssistHeading, normalizeCueAngle } from './cueControls';
import { cueLayout } from './cueLayout';
import type { ShotSettings } from './simulation';
import { strokeBias, strokeLabel } from './strokes';
import { tableControlPosition } from './tableControlPosition';

type Props = { adjusting: boolean; balls: Ball[]; settings: ShotSettings; svgRef: RefObject<SVGSVGElement | null>; disabled: boolean; onChange: (change: Partial<ShotSettings>) => void; onShoot: () => void; onAdjustingChange: (active: boolean) => void };
export default function TableShotControls({ adjusting, balls, settings, svgRef, disabled, onChange, onShoot, onAdjustingChange }: Props) {
  const ref = useRef<HTMLDivElement>(null), active = useRef(false);
  const aimDrag = useRef<{ id: number; x: number; angle: number; fine: boolean } | null>(null);
  const [sliding, setSliding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('cueline-controls-collapsed') === 'true'; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem('cueline-controls-collapsed', String(collapsed)); } catch { /* Keep the session choice. */ }
  }, [collapsed]);
  const placementKey = useRef('');
  const [position, setPosition] = useState<Point | null>(null);
  const { angle } = cueLayout(balls, settings);
  useEffect(() => () => { if (active.current) onAdjustingChange(false); }, [onAdjustingChange]);
  useLayoutEffect(() => {
    const svg = svgRef.current, root = ref.current?.offsetParent as HTMLElement | null;
    if (!svg || !root) return;
    const update = () => {
      const matrix = svg.getScreenCTM(); if (!matrix) return;
      const rect = root.getBoundingClientRect();
      const screen = (p: Point) => {
        const point = new DOMPoint(p.x, p.y).matrixTransform(matrix);
        return { x: point.x - rect.left, y: point.y - rect.top };
      };
      const ballPoints = balls.map(screen);
      // Aim, power and stroke changes never move the panel. Refit only for a
      // different ball layout or viewport, after any active gesture finishes.
      if (active.current || adjusting) return;
      const key = JSON.stringify([rect.width, rect.height, ballPoints, collapsed]);
      if (placementKey.current === key) return;
      placementKey.current = key;
      const size = collapsed ? { width: 64, height: 72 } : { width: 248, height: 152 };
      const preferred = { x: rect.width - size.width / 2 - 10, y: rect.height - size.height / 2 - 10 };
      const next = tableControlPosition(rect.width, rect.height, preferred, ballPoints, size);
      setPosition(old => old && Math.hypot(next.x - old.x, next.y - old.y) < .5 ? old : next);
    };
    const observer = new ResizeObserver(update); observer.observe(root);
    const transforms = new MutationObserver(update); transforms.observe(svg, { attributes: true, attributeFilter: ['style'] });
    update();
    return () => { observer.disconnect(); transforms.disconnect(); };
  }, [balls, svgRef, editing, adjusting, collapsed]);
  const beginEdit = () => { active.current = true; setEditing(true); onAdjustingChange(true); };
  const finishEdit = () => {
    if (!active.current) return;
    active.current = false; aimDrag.current = null; setEditing(false); onAdjustingChange(false);
  };
  const moveAim = (event: PointerEvent) => {
    const drag = aimDrag.current; if (!drag || event.pointerId !== drag.id) return;
    onChange({ aimMode: 'free', cueAngle: cueAssistHeading(drag.angle, drag.x, event.clientX, drag.fine) });
  };
  const finishAim = (event: PointerEvent) => {
    if (aimDrag.current?.id !== event.pointerId) return;
    if (event.type === 'pointerup') moveAim(event);
    finishEdit();
  };
  const bias = strokeBias(settings), assistDisabled = adjusting && !editing;
  return <div ref={ref} className={`table-shot-controls ${collapsed ? 'is-collapsed' : ''}`} role="group" aria-label="당구대 샷 조절" style={{ left: position?.x ?? 0, top: position?.y ?? 0, visibility: position ? 'visible' : 'hidden' }}>
    {!collapsed && <><div className="edge-control-row"><span>방향</span><div className="edge-aim-pad" role="slider" aria-label="당구대 큐 방향 조절" aria-valuemin={-180} aria-valuemax={180} aria-valuenow={+normalizeCueAngle(angle).toFixed(1)} aria-valuetext={`${angle.toFixed(1)}도. 좌우로 드래그해 조절하세요.`} aria-disabled={assistDisabled} tabIndex={assistDisabled ? -1 : 0} onPointerDown={event => {
        if (assistDisabled || event.button !== 0) return;
        event.preventDefault(); event.currentTarget.focus(); event.currentTarget.setPointerCapture(event.pointerId);
        aimDrag.current = { id: event.pointerId, x: event.clientX, angle, fine: event.shiftKey }; beginEdit();
      }} onPointerMove={moveAim} onPointerUp={finishAim} onPointerCancel={finishAim} onLostPointerCapture={finishAim} onKeyDown={event => {
        if (assistDisabled || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault(); event.stopPropagation();
        onChange({ aimMode: 'free', cueAngle: normalizeCueAngle(angle + (event.key === 'ArrowLeft' ? -1 : 1) * (event.shiftKey ? .1 : 1)) });
      }}><ChevronLeft size={16}/><span>{angle.toFixed(1)}°</span><ChevronRight size={16}/></div></div>
      <div className="edge-control-row"><label htmlFor="edge-power">힘 <b>{settings.power}</b></label><input id="edge-power" aria-label="당구대 타격 힘" type="range" min="5" max="100" step="1" value={settings.power} disabled={assistDisabled} onPointerDown={beginEdit} onPointerUp={finishEdit} onPointerCancel={finishEdit} onLostPointerCapture={finishEdit} onChange={event => onChange({ power: +event.target.value })}/></div>
    <div className="table-stroke-slider">
      <header><label htmlFor="table-stroke-bias">스트로크</label><output htmlFor="table-stroke-bias">{strokeLabel(settings)}</output></header>
      <div className="table-stroke-axis"><span>끊기</span><input id="table-stroke-bias" aria-label="당구대 스트로크 성향" aria-orientation="horizontal" aria-valuetext={strokeLabel(settings)} type="range" min="-100" max="100" step="1" value={bias} disabled={assistDisabled} onPointerDown={() => setSliding(true)} onPointerUp={() => setSliding(false)} onPointerCancel={() => setSliding(false)} onLostPointerCapture={() => setSliding(false)} onChange={e => onChange({ strokeBias: +e.target.value })}/><span>밀기</span></div>
    </div></>}
    <button className="table-shoot-button" disabled={disabled || sliding || editing} onClick={onShoot} aria-label="치기" title="현재 설정으로 치기"><Play size={17} fill="currentColor"/><span>치기</span></button>
    <button className="table-controls-toggle" aria-label={collapsed ? '샷 컨트롤 펼치기' : '샷 컨트롤 접기'} aria-expanded={!collapsed} disabled={adjusting || sliding} title={collapsed ? '방향·힘·스트로크 펼치기' : '치기 버튼만 표시'} onClick={() => setCollapsed(value => !value)}>{collapsed ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}</button>
  </div>;
}
