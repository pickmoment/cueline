import type { RefObject } from 'react';
import { W, H, R, type Ball, type Point, type Mode } from './engine';
import { rotatedSpots } from './physics';
import type { RecommendedShot } from './recommendations';
import TableCue from './TableCue';
import TableTipPicker from './TableTipPicker';
import useBallGestures from './useBallGestures';
import type { CueBallColor } from './cueBall';
import TableShotControls from './TableShotControls';
import CueStroke from './CueStroke';
import type { StrokeMotion } from './strokes';
import useTableViewport, { type TableOrientation } from './useTableViewport';
import { shotDirection, type ShotSettings, type MotionBall, type ShotSimulation } from './simulation';

type Props = { gameActive?: boolean; onCueSelect: (color: CueBallColor) => void; orientation: TableOrientation; onShoot: () => void; strokeMotion: StrokeMotion | null; adjusting: boolean; onAdjustingChange: (active: boolean) => void; settings: ShotSettings; onCueChange: (change: Partial<ShotSettings>) => void; balls: Ball[]; displayBalls: MotionBall[]; mode: Mode; simulation: ShotSimulation | null; hasShot: boolean; pending: boolean; playing: boolean; showPath: boolean; recommendation: RecommendedShot | null; recommendationPreview: boolean; svgRef: RefObject<SVGSVGElement | null>; onMove: (id: string, point: Point) => void; onCommit: (original: Ball[]) => void; onSelect: (id: string) => void };
export default function BilliardTable({ gameActive, onCueSelect, orientation, onShoot, strokeMotion, adjusting, onAdjustingChange, settings, onCueChange, balls, displayBalls, mode, simulation, hasShot, pending, playing, showPath, recommendation, recommendationPreview, svgRef, onMove, onCommit, onSelect }: Props) {
  const viewport = useTableViewport(orientation);
  const hitRadius = Math.max(25, 22 * 1130 / (viewport.style.width || 1130));
  const locked = hasShot || !!strokeMotion;
  const { aim } = shotDirection(balls, settings);
  const gesture = useBallGestures({
    positionLocked: gameActive, balls, mode, settings, disabled: locked || playing, svgRef, rootRef: viewport.ref,
    onMove, onCommit, onSelect, onCueSelect, onChange: onCueChange, onAdjustingChange,
  });
  return <div ref={viewport.ref} className={`table-surround ${viewport.rotated ? 'is-rotated' : ''}`}><svg style={viewport.style} ref={svgRef} className="billiard-table" viewBox="-65 -65 1130 630" aria-label={`${mode}구 당구대. ${gameActive ? '큐를 조준해 도전하세요.' : '공을 드래그하거나 선택 후 방향키로 옮기세요.'}`} onPointerMove={gesture.move} onPointerUp={gesture.end} onPointerCancel={gesture.end}>
    <defs>
      <linearGradient id="rail" x2="1" y2="1"><stop stopColor="#364b3f"/><stop offset="1" stopColor="#1d3029"/></linearGradient><radialGradient id="felt" cx="45%" cy="38%" r="80%"><stop stopColor="#367e65"/><stop offset="1" stopColor="#245e4c"/></radialGradient>
      <radialGradient id="whiteBall" cx="32%" cy="25%"><stop stopColor="#fff"/><stop offset=".75" stopColor="#f6f1dd"/><stop offset="1" stopColor="#d1cdbd"/></radialGradient><radialGradient id="redBall" cx="30%" cy="25%"><stop stopColor="#ff9a83"/><stop offset=".45" stopColor="#ee6657"/><stop offset="1" stopColor="#bd3d35"/></radialGradient><radialGradient id="yellowBall" cx="30%" cy="25%"><stop stopColor="#ffe9a0"/><stop offset=".5" stopColor="#f3cd59"/><stop offset="1" stopColor="#d7a936"/></radialGradient>
      <filter id="ballShadow" x="-50%" y="-50%" width="200%" height="220%"><feDropShadow dx="1" dy="4" stdDeviation="2.5" floodColor="#071f16" floodOpacity=".5"/></filter><filter id="tableShadow" x="-10%" y="-20%" width="120%" height="150%"><feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#101e16" floodOpacity=".35"/></filter><pattern id="cloth" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".5" fill="#fff" opacity=".045"/></pattern>
    </defs>
    <rect x="-46" y="-46" width="1092" height="592" rx="15" fill="url(#rail)" stroke="#657061" strokeWidth="2" filter="url(#tableShadow)"/><rect x="-13" y="-13" width="1026" height="526" rx="3" fill="#174634" stroke="#182f24" strokeWidth="2"/><rect width={W} height={H} fill="url(#felt)"/><rect width={W} height={H} fill="url(#cloth)"/>
    <path d="M0 0L-13 -13M1000 0L1013 -13M0 500L-13 513M1000 500L1013 513" stroke="#477058" strokeWidth="1.2"/>
    {Array.from({ length: 9 }, (_, i) => <g key={`x${i}`}><path d={`M${i * 125} -33l3 4-3 4-3-4zM${i * 125} 525l3 4-3 4-3-4z`} fill="#b7c6a7" opacity=".8"/>{<><text x={i * 125} y="-51" className="diamond-number" textAnchor="middle">{i * 10}</text><text x={i * 125} y="563" className="diamond-number" textAnchor="middle">{i * 10}</text></>}</g>)}
    {Array.from({ length: 5 }, (_, i) => <g key={`y${i}`}><path d={`M-33 ${i * 125}l4 -3 4 3-4 3zM1025 ${i * 125}l4 -3 4 3-4 3z`} fill="#b7c6a7" opacity=".8"/>{<><text x="-55" y={i * 125 + 4} className="diamond-number" textAnchor="middle">{i * 10}</text><text x="1055" y={i * 125 + 4} className="diamond-number" textAnchor="middle">{i * 10}</text></>}</g>)}
    {!hasShot && recommendation && showPath && <g className="recommended-route" role="img" aria-label={recommendationPreview ? '추천 경로 미리보기' : '적용된 추천 경로'} data-recommendation-id={recommendation.id} data-preview={recommendationPreview} pointerEvents="none"><polyline points={recommendation.points.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#f0dfa0" strokeWidth="3" strokeDasharray={recommendationPreview ? '7 5' : undefined} opacity=".9"/>{recommendation.contacts.map((contact, i) => <g key={i}><circle cx={contact.point.x} cy={contact.point.y} r="14" fill="#e8dfab" stroke="#34573b" strokeWidth="1"/><text x={contact.point.x} y={contact.point.y + 4} textAnchor="middle" fontSize="12" fill="#325036">{i + 1}</text></g>)}</g>}
    {!hasShot && <g pointerEvents="none" className="cue-aim-line" fill="none" stroke="#eed68d" strokeWidth="2"><path d={`M${balls[0].x} ${balls[0].y}L${aim.x} ${aim.y}`} strokeDasharray="7 6"/><circle cx={aim.x} cy={aim.y} r={R} strokeDasharray="3 3"/></g>}
    {hasShot && !pending && simulation && showPath && simulation.traces.map(trace => <polyline key={trace.id} points={trace.points.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke={trace.color} strokeWidth={trace.id === 'cue' ? 2.4 : 1.6} strokeDasharray="5 5" opacity={trace.id === 'cue' ? .75 : .45}/>)}
    {!locked && <TableCue hitRadius={hitRadius} onAdjustingChange={onAdjustingChange} balls={balls} settings={settings} svgRef={svgRef} onChange={onCueChange}/>}
    {strokeMotion && <CueStroke balls={balls} settings={settings} motion={strokeMotion}/>}
    {displayBalls.map(ball => <g key={ball.id} role="button" aria-label={`${ball.label}, 가로 ${Math.round(ball.x / 10)}%, 세로 ${Math.round(ball.y / 5)}%${gameActive ? '' : '. 방향키로 이동'}${ball.id === 'cue' ? '. 길게 누른 채 움직이면 당점 조절' : !gameActive && !ball.id.startsWith('red') ? '. 눌러 내 공으로 선택' : ''}`} aria-pressed={ball.id.startsWith('red') ? undefined : ball.id === 'cue'} tabIndex={locked ? -1 : 0} className="table-ball" onLostPointerCapture={gesture.end} onPointerDown={event => gesture.start(event, ball)} onContextMenu={event => { if (!locked) event.preventDefault(); }} onKeyDown={event => { if (locked) return; if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (!ball.id.startsWith('red')) onCueSelect(ball.color === '#f2c950' ? 'yellow' : 'white'); return; } const delta: Record<string, Point> = viewport.rotated ? { ArrowLeft: { x: 0, y: 5 }, ArrowRight: { x: 0, y: -5 }, ArrowUp: { x: -5, y: 0 }, ArrowDown: { x: 5, y: 0 } } : { ArrowLeft: { x: -5, y: 0 }, ArrowRight: { x: 5, y: 0 }, ArrowUp: { x: 0, y: -5 }, ArrowDown: { x: 0, y: 5 } }; if (!gameActive && delta[event.key]) { event.preventDefault(); onCommit(balls); onMove(ball.id, { x: ball.x + delta[event.key].x, y: ball.y + delta[event.key].y }); } }}>
      <circle cx={ball.x} cy={ball.y} r={hitRadius} fill="transparent"/><circle className="ball-focus-ring" cx={ball.x} cy={ball.y} r="20" fill="none" stroke="#ecedc2" strokeWidth="1" strokeDasharray="3 4" opacity={ball.id === 'cue' && !hasShot ? .7 : 0}/><circle className="ball-body" cx={ball.x} cy={ball.y} r={R} fill={`url(#${ball.id.startsWith('red') ? 'redBall' : ball.color === '#f2c950' ? 'yellowBall' : 'whiteBall'})`} filter="url(#ballShadow)"/>
      {hasShot && ball.rotation && !ball.id.startsWith('red') && rotatedSpots(ball.rotation).map((spot, i) => <circle key={i} cx={ball.x + spot.x * R * .9} cy={ball.y - spot.y * R * .9} r={1.5 * Math.sqrt(spot.z)} fill="#c85a4c" opacity=".85" pointerEvents="none"/>)}
      {mode === '4' && ball.id.startsWith('red') && <text x={ball.x} y={ball.y + 4} textAnchor="middle" fill="#fff8df" fontSize="11" fontWeight="600" pointerEvents="none">{ball.id === 'red' ? 'A' : 'B'}</text>}
      {ball.id === 'cue' && !hasShot && <g className="cue-ball-label"><circle cx={ball.x} cy={ball.y} r="2" fill="#978f6d" opacity=".7"/><rect x={ball.x - 23} y={ball.y + 25} width="46" height="21" rx="10" fill="#173f30" fillOpacity=".8"/><text x={ball.x} y={ball.y + 39} fill="#e1e8cd" fontSize="10" textAnchor="middle">내 공</text></g>}
    </g>)}
  </svg>
    {!locked && gesture.tipPosition && <TableTipPicker position={gesture.tipPosition} color={balls[0].color} settings={settings}/>}
    {!locked && <TableShotControls onChange={onCueChange} onAdjustingChange={onAdjustingChange} adjusting={adjusting} balls={balls} settings={settings} svgRef={svgRef} disabled={adjusting || pending || !simulation} onShoot={onShoot}/>}
    {pending && !adjusting && <div className="calculating"><span className="spinner"/>움직임을 계산하고 있어요</div>}
    {strokeMotion && !hasShot && <div className="cue-preparation-status" role="status">{strokeMotion.elapsed < strokeMotion.profile.backSeconds ? '백스윙' : '전진 가속'} · 공은 큐가 닿으면 출발해요</div>}
    {hasShot && displayBalls[0].motion && <div className="manual-motion-status"><i/>{({ sliding: '미끄러짐', rolling: '구름', spinning: '제자리 회전', stationary: '정지' })[displayBalls[0].motion]}<span>{(displayBalls[0].speed ?? 0).toFixed(2)} m/s</span></div>}

  </div>;
}
