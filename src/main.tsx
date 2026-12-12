import { useEffect, useRef, useState, type ReactNode, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { Bookmark, Check, CircleHelp, ChevronRight, Eye, EyeOff, Maximize2, Minimize2, PanelBottomClose, PanelBottomOpen, MoreHorizontal, Settings2, Shuffle, Sparkles, Route as RouteIcon, RotateCcw, Pause, Play, Crosshair, Share2, Trash2, Undo2, Volume2, VolumeX, X } from 'lucide-react';
import { distance, H, presets, R, validBalls, W, type Ball, type Mode, type Point } from './engine';
import { defaultShot, shotDirection, type MotionBall, type ShotSettings } from './simulation';
import useShotSimulation from './useShotSimulation';
import BilliardTable from './BilliardTable';
import type { TableOrientation } from './useTableViewport';
import ShotController from './ShotController';
import BallPositionControls from './BallPositionControls';
import { prepareNextShot } from './nextShot';
import { normalizeCueAngle } from './cueControls';
import { randomBallLayout } from './randomLayout';
import { selectCueBall, selectedCueColor, type CueBallColor } from './cueBall';
import { createStrokeProfile, physicalShotSettings, strokeBias, type StrokeMotion } from './strokes';
import { advanceShotPlayback, type ShotPlayback } from './shotPlayback';
import { ManualOutcome } from './ManualOutcome';
import PhysicsControls from './PhysicsControls';
import useRecommendations from './useRecommendations';
import RecommendationPanel from './RecommendationPanel';
import type { RecommendedShot } from './recommendations';
import SystemGuide from './SystemGuide';
import PracticeHelp from './PracticeHelp';
import useBilliardAudio from './useBilliardAudio';
import { rollingLevel, shotAudioCues } from './shotAudio';
import './styles.css';

type SavedShot = { id: number; name: string; mode: Mode; balls: Ball[] };
function initialShot() {
  try {
    const data = JSON.parse(decodeURIComponent(atob(window.location.hash.slice(1))));
    if ((data.mode === '3' || data.mode === '4') && validBalls(data.balls, data.mode)) return { mode: data.mode as Mode, balls: data.balls as Ball[], shared: true };
  } catch { /* An invalid share link falls back to the first practice layout. */ }
  return { mode: '3' as Mode, balls: presets['3'][0].balls, shared: false };
}
function readSaved(): SavedShot[] {
  try {
    const list = JSON.parse(localStorage.getItem('cueline-shots') || '[]');
    return Array.isArray(list) ? list.filter(s => (s.mode === '3' || s.mode === '4') && validBalls(s.balls, s.mode) && typeof s.name === 'string' && typeof s.id === 'number') : [];
  } catch { return []; }
}
const initial = initialShot();
function freeSettings(balls: Ball[], settings: ShotSettings): ShotSettings {
  const { dir } = shotDirection(balls, { ...settings, aimMode: 'object' });
  return { ...settings, aimMode: 'free', cueAngle: Math.atan2(dir.y, dir.x) * 180 / Math.PI };
}
function Modal({ title, children, close, wide = false }: { title: string; children: ReactNode; close: () => void; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} className={`modal ${wide ? 'wide classroom-modal' : ''}`} aria-label={title} onCancel={close} onClick={e => { if (e.target === e.currentTarget) close(); }}><div className="modal-head"><h2>{title}</h2><button className="icon-button" aria-label="닫기" onClick={close}><X size={20}/></button></div>{children}</dialog>;
}
function App() {
  const [orientation, setOrientation] = useState<TableOrientation>(() => {
    try {
      const saved = localStorage.getItem('cueline-orientation');
      return saved === 'landscape' || saved === 'portrait' ? saved : 'auto';
    } catch { return 'auto'; }
  });
  useEffect(() => {
    try { localStorage.setItem('cueline-orientation', orientation); } catch { /* Keep the session choice. */ }
  }, [orientation]);
  const [mode, setMode] = useState<Mode>(initial.mode);
  const [balls, setBalls] = useState<Ball[]>(initial.balls);
  const [settings, setSettings] = useState<ShotSettings>(() => freeSettings(initial.balls, defaultShot));
  const [adjusting, setAdjusting] = useState(false);
  const { result, preview, pending, error } = useShotSimulation(balls, mode, settings, adjusting);
  const [hasShot, setHasShot] = useState(false);
  const [strokeMotion, setStrokeMotion] = useState<StrokeMotion | null>(null);
  const [shotRun, setShotRun] = useState(0);
  const locked = hasShot || !!strokeMotion;
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const { soundEnabled, toggleSound, audio } = useBilliardAudio(playing);
  const [speed, setSpeed] = useState(1);
  const [showPath, setShowPath] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [showFullscreenSight, setShowFullscreenSight] = useState(true);
  const [showFullscreenControls, setShowFullscreenControls] = useState(false);
  const [browserFullscreen, setBrowserFullscreen] = useState(false);
  const [recommendationsOpen, setRecommendationsOpen] = useState(false);
  const [selectedRecommendationId, setSelectedRecommendationId] = useState<string | null>(null);
  const [previewRecommendationId, setPreviewRecommendationId] = useState<string | null>(null);
  const recommendations = useRecommendations(balls, mode, settings);
  const selectedRecommendation = recommendations.shots.find(shot => shot.id === selectedRecommendationId && JSON.stringify(physicalShotSettings(shot.settings)) === JSON.stringify(physicalShotSettings(settings))) ?? null;
  const previewRecommendation = recommendations.shots.find(shot => shot.id === previewRecommendationId) ?? null;
  const [activeBall, setActiveBall] = useState('cue');
  const [history, setHistory] = useState<Ball[][]>([]);
  const [presetIndex, setPresetIndex] = useState<number | null>(initial.shared ? null : 0);
  const [modal, setModal] = useState<'save' | 'saved' | 'help' | 'theory' | 'table' | 'position' | null>(null);
  const [saved, setSaved] = useState<SavedShot[]>(readSaved);
  const [shotName, setShotName] = useState('나의 연습 배치');
  const [toast, setToast] = useState('');
  const tableRef = useRef<SVGSVGElement>(null);
  const menuRef = useRef<HTMLDetailsElement>(null);
  const playable = !!result && !adjusting && !pending && !error;

  useEffect(() => { setSelectedRecommendationId(null); setPreviewRecommendationId(null); }, [recommendations.key]);
  useEffect(() => { setPreviewRecommendationId(null); }, [settings]);
  useEffect(() => {
    if (recommendationsOpen && !recommendations.pending && !recommendations.searched) recommendations.start();
  }, [recommendationsOpen, recommendations.key]);
  useEffect(() => {
    const update = () => setBrowserFullscreen(!!document.fullscreenElement);
    update();
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);
  useEffect(() => {
    if (!expanded) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || modal) return;
      if (recommendationsOpen) setRecommendationsOpen(false);
      else setExpanded(false);
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [expanded, recommendationsOpen, modal]);
  function toggleTableFullscreen() {
    if (!expanded) { closeMenu(); setRecommendationsOpen(false); }
    setExpanded(value => !value);
  }
  async function toggleBrowserFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else setToast('이 브라우저에서는 전체 화면을 지원하지 않아요. 당구대 전용 보기를 이용해 주세요.');
    } catch { setToast('전체 화면을 열 수 없어요. 당구대 전용 보기를 이용해 주세요.'); }
  }
  function resetShot() { setPlaying(false); setProgress(0); setHasShot(false); setStrokeMotion(null); }
  useEffect(resetShot, [balls, mode, settings]);
  useEffect(() => {
    if (!balls.some(b => b.id === settings.targetId && (mode === '3' || b.id.startsWith('red')))) setSettings(s => ({ ...s, targetId: 'red' }));
  }, [balls, mode, settings.targetId]);
  useEffect(() => {
    const fineAim = (event: KeyboardEvent) => {
      if (!event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || adjusting || locked || modal || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      const target = event.target;
      if (target instanceof Element && target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
      event.preventDefault(); event.stopPropagation();
      
      setSettings(old => {
        const { dir } = shotDirection(balls, old);
        return { ...old, aimMode: 'free', cueAngle: normalizeCueAngle(Math.atan2(dir.y, dir.x) * 180 / Math.PI + (event.key === 'ArrowLeft' ? -.1 : .1)) };
      });
    };
    window.addEventListener('keydown', fineAim, true);
    return () => window.removeEventListener('keydown', fineAim, true);
  }, [balls, adjusting, locked, modal]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 3200); return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const close = (event: globalThis.PointerEvent) => { if (!menuRef.current?.contains(event.target as Node) && menuRef.current) menuRef.current.open = false; };
    document.addEventListener('pointerdown', close); return () => document.removeEventListener('pointerdown', close);
  }, []);
  useEffect(() => { if (modal) setPlaying(false); }, [modal]);
  useEffect(() => {
    const pause = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener('visibilitychange', pause);
    return () => document.removeEventListener('visibilitychange', pause);
  }, []);
  useEffect(() => {
    if (!playing || !result || pending) return;
    let previous: number | null = null, frame = 0;
    let state: ShotPlayback = { progress, hasShot, motion: strokeMotion };
    const tick = (now: number) => {
      const delta = previous === null ? 0 : (now - previous) / 1000;
      previous = now;
      const next = advanceShotPlayback(state, delta, result.duration, speed);
      for (const cue of shotAudioCues(state, next, result, speed)) audio.play(cue);
      if (next.hasShot) audio.roll(rollingLevel(result, next.progress), speed);
      state = next;
      setProgress(state.progress); setHasShot(state.hasShot); setStrokeMotion(state.motion);
      if (state.progress >= 1 && !state.motion) { setPlaying(false); return; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame);
  }, [playing, result, pending, speed, shotRun]);

  function loadPreset(nextMode: Mode, index: number) {
    const next = selectCueBall(presets[nextMode][index].balls, nextMode, selectedCueColor(balls));
    setSettings(old => freeSettings(next, { ...old, targetId: 'red' }));
    setMode(nextMode); setBalls(next); setPresetIndex(index); setHistory([]); setActiveBall('cue');
  }
  function randomizeBalls() {
    if (adjusting || strokeMotion) return;
    const next = randomBallLayout(balls);
    resetShot(); remember(balls); setBalls(next);
    setSettings(old => freeSettings(next, { ...old, targetId: 'red' }));
    setPresetIndex(null); setActiveBall('cue'); setSelectedRecommendationId(null);
    setToast('공을 랜덤으로 배치했어요.');
  }
  function moveBall(id: string, point: Point) {
    const next = { x: Math.max(R + 1, Math.min(W - R - 1, point.x)), y: Math.max(R + 1, Math.min(H - R - 1, point.y)) };
    if (balls.some(b => b.id !== id && distance(b, next) < 2 * R + 1)) return;
    setBalls(old => old.map(b => b.id === id ? { ...b, ...next } : b)); setPresetIndex(null);

  }
  function nudgeBall({ x, y }: Point) {
    const ball = balls.find(b => b.id === activeBall);
    if (!ball || locked) return;
    const matrix = tableRef.current?.getScreenCTM()?.inverse();
    const dx = matrix ? matrix.a * x + matrix.c * y : x;
    const dy = matrix ? matrix.b * x + matrix.d * y : y;
    const scale = Math.hypot(x, y) / Math.hypot(dx, dy);
    remember(balls);
    moveBall(ball.id, { x: ball.x + dx * scale, y: ball.y + dy * scale });
  }
  const remember = (original: Ball[]) => setHistory(old => [...old.slice(-19), original]);
  function applySystemPoints(points: Point[], tipX: number, keepSettings = false) {
    const clearance = (p: Point) => Math.min(...points.slice(1).map((b, i) => {
      const a = points[i], dx = b.x - a.x, dy = b.y - a.y;
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
    }));
    const candidates: Point[] = [];
    for (let x = 80; x <= 920; x += 120) for (let y = 70; y <= 430; y += 90) candidates.push({ x, y });
    candidates.sort((a, b) => clearance(b) - clearance(a));
    const parked = [candidates[0], candidates.find(p => distance(p, candidates[0]) > 100)!];
    setMode('3'); setBalls(selectCueBall(presets['3'][0].balls, '3', selectedCueColor(balls)).map((b, i) => ({ ...b, ...(i === 0 ? points[0] : parked[i - 1]) }))); setPresetIndex(null); setHistory([]); setActiveBall('cue');
    const contactX = points[0].x + (points[1].x - points[0].x) * (H - R - points[0].y) / (points[1].y - points[0].y);
    setSettings(old => ({ ...(keepSettings ? old : { ...defaultShot, physics: old.physics, tipX: Math.sign(tipX) * .35, tipY: .35, power: 65 }), aimMode: 'cushion', cushionWall: 'bottom', cushionPosition: contactX / W * 100 }));
  }
  function runShot() {
    if (!playable || strokeMotion) return;
    setRecommendationsOpen(false);
    setProgress(0); setHasShot(false); setStrokeMotion({ profile: createStrokeProfile(settings), elapsed: 0 }); setShotRun(id => id + 1); setPlaying(true);
  }
  let displayBalls: MotionBall[] = balls;
  if (hasShot && result && !pending) {
    const frames = result.frames, time = progress * result.duration;
    let low = 0, high = frames.length - 1;
    while (high - low > 1) { const mid = Math.floor((low + high) / 2); if (frames[mid].time <= time) low = mid; else high = mid; }
    const before = frames[low], after = frames[high];
    const amount = after.time === before.time ? 0 : Math.max(0, Math.min(1, (time - before.time) / (after.time - before.time)));
    displayBalls = before.balls.map((ball, i) => {
      const next = after.balls[i], a = ball.rotation, b = next.rotation;
      let rotation = a;
      if (a && b) {
        const sign = a.w * b.w + a.x * b.x + a.y * b.y + a.z * b.z < 0 ? -1 : 1;
        const w = a.w + (sign * b.w - a.w) * amount, x = a.x + (sign * b.x - a.x) * amount, y = a.y + (sign * b.y - a.y) * amount, z = a.z + (sign * b.z - a.z) * amount;
        const norm = Math.hypot(w, x, y, z); rotation = { w: w / norm, x: x / norm, y: y / norm, z: z / norm };
      }
      return { ...ball, x: ball.x + (next.x - ball.x) * amount, y: ball.y + (next.y - ball.y) * amount, rotation, speed: (ball.speed ?? 0) + ((next.speed ?? 0) - (ball.speed ?? 0)) * amount };
    });
  }
  function previewRecommendedShot(shot: RecommendedShot | null) {
    setPreviewRecommendationId(shot?.id ?? null);
    if (shot) { resetShot(); setShowPath(true); }
  }
  function applyRecommendation(shot: RecommendedShot) {
    resetShot(); setPreviewRecommendationId(null); setSettings({ ...shot.settings, strokeBias: strokeBias(settings) }); setSelectedRecommendationId(shot.id); setShowPath(true); setRecommendationsOpen(false);
  }
  function changeCueBall(color: CueBallColor) {
    if (locked || selectedCueColor(balls) === color) return;
    const next = selectCueBall(balls, mode, color);
    remember(balls); setBalls(next); setSettings(old => freeSettings(next, { ...old, targetId: 'red' }));
    setPresetIndex(null); setActiveBall('cue');
  }
  function aimFromCurrentPosition() {
    setPlaying(false);
    const next = prepareNextShot(balls, displayBalls, mode, settings);
    if (!next) { setToast('공이 맞닿는 순간이에요. 재생 위치를 조금 옮긴 뒤 다시 선택해 주세요.'); return; }
    remember(balls); setBalls(next.balls); setSettings(next.settings); setPresetIndex(null); resetShot();
    setToast('');
  }
  function closeMenu() { if (menuRef.current) menuRef.current.open = false; }
  function openModal(next: typeof modal) { closeMenu(); setModal(next); }
  async function share() {
    closeMenu(); const url = new URL(window.location.href); url.hash = btoa(encodeURIComponent(JSON.stringify({ mode, balls })));
    try { await navigator.clipboard.writeText(url.href); setToast('공 배치의 공유 링크를 복사했어요.'); }
    catch { window.prompt('이 링크를 복사하세요.', url.href); }
  }
  function saveShot(event: FormEvent) {
    event.preventDefault(); const next = [...saved, { id: Date.now(), name: shotName.trim() || '나의 연습 배치', mode, balls }];
    try { localStorage.setItem('cueline-shots', JSON.stringify(next)); setSaved(next); setModal(null); setToast('공 배치를 저장했어요.'); }
    catch { setToast('브라우저 저장소를 사용할 수 없어요. 공유 링크로 보관해 주세요.'); }
  }
  function deleteShot(id: number) {
    const next = saved.filter(shot => shot.id !== id);
    try { localStorage.setItem('cueline-shots', JSON.stringify(next)); setSaved(next); }
    catch { setToast('브라우저 저장소를 사용할 수 없어요.'); }
  }
  const browserFullscreenButton = <button className="header-icon native-fullscreen-toggle" aria-label={browserFullscreen ? '전체 화면 닫기' : '전체 화면'} aria-pressed={browserFullscreen} title={browserFullscreen ? '일반 전체 화면 닫기' : '컨트롤러를 포함한 전체 화면'} disabled={adjusting} onClick={toggleBrowserFullscreen}>{browserFullscreen ? <Minimize2 size={17}/> : <Maximize2 size={15}/>}</button>;
  return <div className={`studio-shell ${expanded ? 'is-table-fullscreen' : ''} ${!showFullscreenSight ? 'is-fullscreen-sight-hidden' : ''} ${showFullscreenControls ? 'is-fullscreen-controls-visible' : ''}`}>
    <header className="studio-header"><a className="brand" href={window.location.pathname} aria-label="Cueline 처음으로"><span className="brand-mark"><i/><i/><i/></span><span className="brand-name">cueline<span className="brand-dot">.</span></span></a><div className="studio-mode" aria-label="당구 종목">{(['3', '4'] as Mode[]).map(next => <button key={next} className={mode === next ? 'active' : ''} aria-pressed={mode === next} onClick={() => { if (mode !== next) loadPreset(next, 0); }}>{next}구 <span>{next === '3' ? '쓰리쿠션' : '사구'}</span></button>)}</div>
      <div className="studio-header-actions"><select className="table-orientation" aria-label="당구대 방향" title="당구대 방향 선택" value={orientation} disabled={adjusting} onChange={event => setOrientation(event.target.value as TableOrientation)}><option value="auto">자동</option><option value="landscape">가로</option><option value="portrait">세로</option></select>{browserFullscreenButton}<button className="sound-toggle" aria-label={soundEnabled ? '소리 끄기' : '소리 켜기'} aria-pressed={soundEnabled} title={soundEnabled ? '소리 끄기' : '소리 켜기'} onClick={toggleSound}>{soundEnabled ? <Volume2 size={18}/> : <VolumeX size={18}/>}</button><details className="studio-more" ref={menuRef} onKeyDown={e => { if (e.key === 'Escape') closeMenu(); }}><summary aria-label="더보기"><MoreHorizontal size={21}/><span>더보기</span></summary><div><button onClick={() => openModal('save')}><Bookmark size={15}/>배치 저장</button><button onClick={() => openModal('saved')}><Bookmark size={15}/>저장한 배치 <small>{saved.length}</small></button><button onClick={share}><Share2 size={15}/>배치 공유</button><button onClick={() => { closeMenu(); const index = ((presetIndex ?? -1) + 1) % presets[mode].length; loadPreset(mode, index); setToast(presets[mode][index].name); }}><RotateCcw size={15}/>다른 연습 배치</button><button onClick={() => openModal('position')} disabled={locked}><span className="menu-question" aria-hidden="true">↔</span>공 위치 미세 조정</button><button onClick={() => openModal('table')}><Settings2 size={15}/>샷 · 테이블 설정</button><button onClick={() => openModal('help')}><span className="menu-question" aria-hidden="true">?</span>사용법</button></div></details></div>
    </header>
    <main className="studio-main"><h1 className="sr-only">당구대에서 배우는 당구 연습실</h1>

      <div className={`practice-grid studio-practice-grid table-only-workspace ${expanded ? 'is-fullscreen' : ''} ${recommendationsOpen ? 'has-recommendations' : ''}`}>
        <section className="studio-board"><div className="table-toolbar"><div className="table-context"><button className="recommendation-trigger" aria-label="추천 길" aria-expanded={recommendationsOpen} aria-controls="recommendation-panel" disabled={!!strokeMotion && !hasShot} onClick={() => setRecommendationsOpen(open => !open)}><Sparkles size={16}/><span>추천 길</span></button><button className="help-trigger" onClick={() => openModal('help')} aria-label="사용법" title="공 선택·당점 조절·샷 조작 사용법"><CircleHelp size={16}/><span>사용법</span></button><div className="table-status" role="status"><i className={playing ? 'live' : ''}/><span>{hasShot ? progress >= 1 ? `${result?.foul ? '파울' : result?.success ? '득점' : '샷 완료'} · 쿠션 ${result?.cushionCount ?? 0}회` : playing ? '공의 움직임을 관찰하세요' : '이어서 다음 샷을 준비하세요' : strokeMotion ? '타격 준비' : '공을 놓고, 큐를 조준하세요'}</span></div></div><div className="table-tools"><button className="randomize-toggle" aria-label="랜덤 배치" title="공 랜덤 배치" disabled={adjusting || !!strokeMotion} onClick={randomizeBalls}><Shuffle size={17}/></button>{expanded && <button className="fullscreen-recommendation-toggle" aria-label="추천 길" title="추천 길" aria-expanded={recommendationsOpen} aria-controls="recommendation-panel" disabled={adjusting || !!strokeMotion} onClick={() => setRecommendationsOpen(open => !open)}><Sparkles size={17}/></button>}<button aria-label="궤적 보기" aria-pressed={showPath} onClick={() => setShowPath(v => !v)} title="궤적 보기"><RouteIcon size={17}/></button><button disabled={!history.length} aria-label="배치 실행 취소" onClick={() => { const previous = history.at(-1); if (previous) { setBalls(previous); setHistory(old => old.slice(0, -1)); } }}><Undo2 size={15}/></button><button aria-label="배치 초기화" onClick={() => loadPreset(mode, presetIndex ?? 0)}><RotateCcw size={15}/></button>{expanded && <button className="fullscreen-controls-toggle" aria-label={showFullscreenControls ? '정밀 조절 숨기기' : '정밀 조절 보기'} aria-pressed={showFullscreenControls} aria-controls="precision-controls" title={showFullscreenControls ? '정밀 조절 숨기기' : '정밀 조절 보기'} disabled={adjusting} onClick={() => setShowFullscreenControls(value => !value)}><Settings2 size={18}/></button>}{expanded && <button className="fullscreen-sight-toggle" aria-label={showFullscreenSight ? '타구점뷰 숨기기' : '타구점뷰 보기'} aria-pressed={showFullscreenSight} aria-controls="table-sights" title={showFullscreenSight ? '타구점뷰 숨기기' : '타구점뷰 보기'} disabled={adjusting} onClick={() => setShowFullscreenSight(value => !value)}>{showFullscreenSight ? <Eye size={18}/> : <EyeOff size={18}/>}</button>}<button className="fullscreen-toggle" aria-label={expanded ? '당구대 전용 보기 닫기' : '당구대만 보기'} aria-pressed={expanded} title={expanded ? '당구대 전용 보기 닫기 · Esc' : '당구대만 크게 보기'} disabled={adjusting} onClick={toggleTableFullscreen}>{expanded ? <PanelBottomOpen size={17}/> : <PanelBottomClose size={17}/>}</button>{expanded && browserFullscreenButton}</div></div>
          <BilliardTable onCueSelect={changeCueBall} orientation={orientation} onShoot={runShot} strokeMotion={strokeMotion} adjusting={adjusting} onAdjustingChange={setAdjusting} settings={settings} onCueChange={change => setSettings(old => ({ ...old, ...change }))} balls={balls} displayBalls={displayBalls} mode={mode} simulation={result} hasShot={hasShot} pending={pending} playing={playing} showPath={showPath} recommendation={previewRecommendation ?? selectedRecommendation} recommendationPreview={!!previewRecommendation} svgRef={tableRef} onMove={moveBall} onCommit={remember} onSelect={setActiveBall}/>
          {expanded && (hasShot || strokeMotion) && <div className="table-fullscreen-replay" role="group" aria-label="전체 화면 샷 조작">
            <button aria-label={playing ? '일시정지' : progress >= 1 ? '다시 재생' : '계속 재생'} disabled={!playable} onClick={() => { if (progress >= 1 && !strokeMotion) runShot(); else setPlaying(value => !value); }}>{playing ? <Pause size={17}/> : <Play size={17}/>}</button>
            <button disabled={!hasShot || !playable} onClick={aimFromCurrentPosition}><Crosshair size={16}/>이어서 치기</button>
            <button onClick={resetShot}><RotateCcw size={16}/>원위치</button>
          </div>}
          {error && <p className="table-simulation-error" role="alert">{error}</p>}
          <ShotController preview={preview} mode={mode} balls={balls} settings={settings} result={result} pending={pending} adjusting={adjusting} locked={locked} hasShot={hasShot} playing={playing} preparing={!!strokeMotion} playable={playable} progress={progress} speed={speed} onChange={change => setSettings(old => ({ ...old, ...change }))} onAdjusting={setAdjusting} onCueSelect={changeCueBall} onReset={resetShot} onNext={aimFromCurrentPosition} onTogglePlayback={() => { if (progress >= 1 && !strokeMotion) runShot(); else setPlaying(p => !p); }} onSeek={value => { setPlaying(false); setStrokeMotion(null); setProgress(value); }} onSpeed={setSpeed}/>

        </section>

        {recommendationsOpen && <RecommendationPanel shots={recommendations.shots} checked={recommendations.checked} pending={recommendations.pending} error={recommendations.error} selectedId={selectedRecommendation?.id ?? null} previewId={previewRecommendationId} onPreview={previewRecommendedShot} onApply={applyRecommendation} onSearch={() => { setPreviewRecommendationId(null); recommendations.start(); }} onCancel={recommendations.cancel} onClear={() => { setSelectedRecommendationId(null); setPreviewRecommendationId(null); }} onClose={() => setRecommendationsOpen(false)} onTheory={() => setModal('theory')}>{hasShot && <ManualOutcome result={result} hasShot={hasShot} progress={progress} mode={mode}/>}</RecommendationPanel>}

      </div>
    </main>
    {toast && <div className="toast" role="status"><Check size={16}/>{toast}</div>}
    {modal === 'save' && <Modal title="배치 저장" close={() => setModal(null)}><p className="modal-intro">공의 위치를 이 브라우저에 저장해요. 타격 설정은 포함하지 않아요.</p><form onSubmit={saveShot}><label className="field-label" htmlFor="shot-name">이름</label><input id="shot-name" className="text-input" value={shotName} maxLength={40} required autoFocus onChange={e => setShotName(e.target.value)}/><button type="submit" className="primary-button studio-save-button"><Bookmark size={15}/>저장하기</button></form></Modal>}
    {modal === 'saved' && <Modal title="저장한 배치" close={() => setModal(null)}>{saved.length ? <div className="saved-list">{saved.map(shot => <div key={shot.id} className="saved-item"><button onClick={() => { setMode(shot.mode); setBalls(shot.balls); setSettings(old => freeSettings(shot.balls, old)); setPresetIndex(null); setHistory([]); setModal(null); }}><span><strong>{shot.name}</strong><small>{shot.mode}구 · {new Date(shot.id).toLocaleDateString('ko-KR')}</small></span><ChevronRight size={16}/></button><button className="icon-button delete-shot" aria-label={`${shot.name} 삭제`} onClick={() => deleteShot(shot.id)}><Trash2 size={15}/></button></div>)}</div> : <div className="saved-empty"><Bookmark size={30}/><h3>아직 저장한 배치가 없어요.</h3><p>더보기에서 배치를 저장할 수 있어요.</p></div>}</Modal>}
    {modal === 'position' && <Modal title="공 위치 미세 조정" close={() => setModal(null)}><BallPositionControls balls={balls} activeId={activeBall} onSelect={setActiveBall} onNudge={nudgeBall}/></Modal>}
    {modal === 'table' && <Modal title="샷 · 테이블 설정" close={() => setModal(null)}><PhysicsControls value={settings.physics} onChange={physics => setSettings(old => ({ ...old, physics }))}/></Modal>}
    {modal === 'theory' && <Modal wide title="당구대에서 배우는 시스템" close={() => setModal(null)}><SystemGuide onPractice={(points, tipX) => { applySystemPoints(points, tipX); setModal(null); }}/></Modal>}
    {modal === 'help' && <Modal title="사용법" close={() => setModal(null)}><PracticeHelp onClose={() => setModal(null)}/></Modal>}
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
