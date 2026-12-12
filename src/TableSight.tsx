import { useEffect, useRef, type PointerEvent } from 'react';
import type { Ball, Point } from './engine';
import type { ShotSettings, ShotSimulation } from './simulation';
import { buildSight, sightWallLabel } from './sight';
import type { FirstContactPreview } from './firstContact';
import { selectedCueColor, type CueBallColor } from './cueBall';

type Props = { cueSelectionDisabled?: boolean; preview: FirstContactPreview | null; adjusting: boolean; onAdjustingChange: (active: boolean) => void; onCueSelect: (color: CueBallColor) => void; balls: Ball[]; settings: ShotSettings; simulation: ShotSimulation | null; pending: boolean; hasShot: boolean; onChange: (change: Partial<ShotSettings>) => void };
export default function TableSight({ cueSelectionDisabled, preview, adjusting, onAdjustingChange, onCueSelect, balls, settings, simulation, pending, hasShot, onChange }: Props) {
  const tipRef = useRef<SVGSVGElement>(null), drag = useRef(false);
  const contact = adjusting ? preview : simulation ?? preview;
  const waiting = !contact;
  const sight = buildSight(balls, settings, contact, waiting);
  useEffect(() => () => { if (drag.current) onAdjustingChange(false); }, [onAdjustingChange]);
  function endTip() { if (!drag.current) return; drag.current = false; onAdjustingChange(false); }
  function tip(event: PointerEvent<SVGSVGElement>, start = false) {
    const matrix = tipRef.current?.getScreenCTM(); if (!matrix) return false;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    let x = (p.x - 70) / 46, y = (62 - p.y) / 46;
    const radius = Math.hypot(x, y); if (start && radius > 1) return false;
    if (radius > .55) { x *= .55 / radius; y *= .55 / radius; }
    onChange({ tipX: Math.round(x * 100) / 100, tipY: Math.round(y * 100) / 100 }); return true;
  }
  const percent = sight.kind === 'ball' ? Math.round(sight.thickness * 1000) / 10 : 0;
  const targetX = sight.kind === 'ball' ? 141 - sight.side * 80 * (1 - sight.thickness) : 0;
  const overlapL = Math.max(101, targetX - 40), overlapR = Math.min(181, targetX + 40);
  const railNumber = sight.kind === 'cushion' ? sight.railPoint : 0;
  const marks = sight.kind === 'cushion' ? Array.from({ length: (sight.wall === 'top' || sight.wall === 'bottom' ? 8 : 4) + 1 }, (_, i) => i * 10).filter(n => Math.abs(n - railNumber) <= 22) : [];
  const detail = hasShot ? '타격 시점의 조준과 예상 접촉' : sight.short ? '힘 부족 · 접촉 전에 정지' : adjusting ? sight.predicted ? '실시간 예상 접촉 · 첫 접촉 계산' : '조준 중 · 첫 접촉 계산 중' : pending ? '예상 접촉 확인 · 전체 궤적 계산 중' : sight.predicted ? '당점·힘을 반영한 예상 접촉' : '큐 방향 기준';
  return <div id="table-sights" className={`table-sight dock-sights ${hasShot ? 'is-replaying' : ''}`}>
    <section className="sight-lens tip-lens" aria-label="수구 당점"><header><span>당점</span><div className="cue-ball-choice" role="group" aria-label="내 공 선택">{(['white', 'yellow'] as const).map(color => <button key={color} type="button" disabled={hasShot || adjusting || cueSelectionDisabled} aria-label={`${color === 'white' ? '흰 공' : '노란 공'}을 내 공으로 선택`} aria-pressed={selectedCueColor(balls) === color} title={`${color === 'white' ? '흰 공' : '노란 공'} 선택`} onClick={() => onCueSelect(color)}><i className={color}/></button>)}</div></header><svg ref={tipRef} className="sight-tip" viewBox="0 0 140 124" role="group" tabIndex={hasShot ? -1 : 0} aria-disabled={hasShot || adjusting} aria-label={`당점 직접 선택. 좌우 ${Math.round(settings.tipX * 100)}, 상하 ${Math.round(settings.tipY * 100)}. 방향키로 조정, Home으로 중앙.`} onPointerDown={e => { if (hasShot || !tip(e, true)) return; e.preventDefault(); e.currentTarget.dataset.pointerFocus = 'true'; e.currentTarget.focus({ preventScroll: true }); e.currentTarget.setPointerCapture(e.pointerId); drag.current = true; onAdjustingChange(true); }} onPointerMove={e => { if (drag.current) tip(e); }} onPointerUp={endTip} onPointerCancel={endTip} onLostPointerCapture={endTip} onBlur={e => { delete e.currentTarget.dataset.pointerFocus; }} onKeyDown={e => {
      delete e.currentTarget.dataset.pointerFocus;
      if (hasShot) return;
      const moves: Record<string, Point> = { ArrowLeft: { x: -.02, y: 0 }, ArrowRight: { x: .02, y: 0 }, ArrowUp: { x: 0, y: .02 }, ArrowDown: { x: 0, y: -.02 } };
      if (e.key === 'Home') { e.preventDefault(); onChange({ tipX: 0, tipY: 0 }); }
      const delta = moves[e.key]; if (delta) { e.preventDefault(); let x = settings.tipX + delta.x, y = settings.tipY + delta.y; const r = Math.hypot(x, y); if (r > .55) { x *= .55 / r; y *= .55 / r; } onChange({ tipX: x, tipY: y }); }
    }}><defs><radialGradient id="sight-cue" cx="32%" cy="24%"><stop stopColor="#fff"/><stop offset="1" stopColor={balls[0].color}/></radialGradient></defs><circle cx="70" cy="62" r="46" fill="url(#sight-cue)" stroke="#c3cbb1"/><circle cx="70" cy="62" r="25.3" fill="none" stroke="#8d9f78" strokeDasharray="2 4"/><path d="M70 16V108M24 62H116" stroke="#9daa86" strokeDasharray="2 4"/><circle cx={70 + settings.tipX * 46} cy={62 - settings.tipY * 46} r="5.5" fill="#5c8051" stroke="white" strokeWidth="2"/><text x="70" y="10" textAnchor="middle">밀기</text><text x="70" y="121" textAnchor="middle">끌기</text></svg><footer>{Math.abs(settings.tipX) < .05 ? '중앙' : settings.tipX < 0 ? '왼쪽' : '오른쪽'}{settings.tipY > .05 ? ' 위' : settings.tipY < -.05 ? ' 아래' : ''}</footer></section>
    <section className={`sight-lens target-lens ${waiting ? 'is-updating' : ''}`} aria-busy={waiting} data-kind={sight.kind} data-calculation={adjusting ? 'first-contact' : 'full'} aria-label={sight.kind === 'ball' ? '공 타구점 시야' : '쿠션 포인트 시야'}><header><span>{sight.kind === 'ball' ? `타구점 · ${sight.ball.label}` : `${sightWallLabel(sight.wall)} 쿠션`}</span><strong>{sight.kind === 'ball' ? `${sight.predicted ? '접촉' : '조준'} ${percent}%` : `${railNumber.toFixed(1)} 포인트`}</strong></header>
      <svg className="target-sight-picture" viewBox="0 0 260 128" role="img" aria-label={waiting ? detail : sight.kind === 'ball' ? `${sight.ball.label}, ${sight.predicted ? '예상' : '조준'} 겹침 ${percent}%` : `${sightWallLabel(sight.wall)} 쿠션 레일 ${railNumber.toFixed(1)} 포인트. ${detail}`}>
        <defs><radialGradient id="sight-object" cx="32%" cy="25%"><stop stopColor="#fff" stopOpacity=".7"/><stop offset=".4" stopColor={sight.kind === 'ball' ? sight.ball.color : '#c7bd86'}/><stop offset="1" stopColor={sight.kind === 'ball' ? sight.ball.color : '#c7bd86'}/></radialGradient></defs>
        <path d="M8 43H252L260 128H0Z" fill="#39735e" opacity=".35"/><path d="M8 43H252" stroke="#afc8a3" strokeOpacity=".2"/>
        {sight.kind === 'ball' ? <><circle cx={targetX} cy="65" r="40" fill="url(#sight-object)"/><circle cx="141" cy="65" r="40" fill={balls[0].color} fillOpacity=".16" stroke="#eff3d6" strokeDasharray="4 3"/><path d={`M${(141 + targetX) / 2 - 5} 65h10M${(141 + targetX) / 2} 60v10`} stroke="#f7ecb5" strokeWidth="1.7"/><path d={`M${overlapL} 110v8M${overlapR} 110v8M${overlapL} 114H${overlapR}`} fill="none" stroke="#ead28c"/><text x="249" y="123" textAnchor="end">겹침 폭</text></> : <><path d="M8 28H252V57H8Z" fill="#182f27"/><path d="M8 57H252L260 72H0Z" fill="#3a5a45"/>{marks.map(n => { const x = 130 + (n - railNumber) * 5.2; return <g key={n}><path d={`M${x} 38l3 4-3 4-3-4z`} fill="#cad4b1"/><text x={x} y="22" textAnchor="middle">{n}</text></g>; })}<path d="M130 28V91M120 51h20" stroke="#f3db8e" strokeWidth="1.5"/><circle cx="130" cy="51" r="9" fill="none" stroke="#f3db8e"/><path d="M76 128L130 64L184 128" fill="none" stroke="#efdda3" strokeOpacity=".45" strokeDasharray="4 5"/><text x="130" y="110" textAnchor="middle">{sight.wall === 'top' || sight.wall === 'bottom' ? '왼쪽 → 오른쪽 · 0–80' : '위 → 아래 · 0–40'}</text></>}
      </svg><footer role="status">{detail}</footer>
    </section>
  </div>;
}
