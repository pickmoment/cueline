import { useEffect, useRef, useState, type ReactNode, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { Trophy, Bookmark, Check, CircleHelp, ChevronRight, Eye, EyeOff, Maximize2, Minimize2, PanelBottomClose, PanelBottomOpen, MoreHorizontal, Settings2, Shuffle, Sparkles, Route as RouteIcon, RotateCcw, Pause, Play, Crosshair, Share2, Trash2, Undo2, Volume2, VolumeX, X } from 'lucide-react';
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
import type { HelpDestination } from './helpContent';
import useBilliardAudio from './useBilliardAudio';
import { rollingLevel, shotAudioCues } from './shotAudio';
import { bestGameScore, canScoreShot, createSoloGame, readGameRecords, recordCompletedGame, settleSoloShot, type SoloGame } from './game';
import SoloGamePanel from './SoloGamePanel';
import GameRulesControls, { GameRulesSummary } from './GameRulesControls';
import { defaultGameRules, shotPenalty, shotPoints, type GameRules } from './gameRules';
import SoloGameRecords from './SoloGameRecords';
import { advanceVersusTurn, createVersusGame, settleVersusShot, versusCueColor, type VersusGame } from './versus';
import VersusGamePanel from './VersusGamePanel';
import { VersusResult, VersusSetup } from './VersusSetup';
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
function Modal({ title, children, close, wide = false, className = '' }: { title: string; children: ReactNode; close: () => void; wide?: boolean; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} className={`modal ${wide ? 'wide classroom-modal' : ''} ${className}`} aria-label={title} onCancel={close} onClick={e => { if (e.target === e.currentTarget) close(); }}><div className="modal-head"><h2>{title}</h2><button className="icon-button" aria-label="닫기" onClick={close}><X size={20}/></button></div>{children}</dialog>;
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
  const [game, setGame] = useState<SoloGame | VersusGame | null>(null);
  const [gameKind, setGameKind] = useState<'solo' | 'versus'>('solo');
  const [versusTargets, setVersusTargets] = useState<[string, string]>(['10', '10']);
  const [playerNames, setPlayerNames] = useState<[string, string]>(['플레이어 1', '플레이어 2']);
  const [gameInnings, setGameInnings] = useState('10');
  const [gameAssisted, setGameAssisted] = useState(false);
  const [gameRules, setGameRules] = useState<GameRules>({ ...defaultGameRules });
  const [gameRecords, setGameRecords] = useState(readGameRecords);
  const practiceSnapshot = useRef<{ balls: Ball[]; settings: ShotSettings; mode: Mode; showPath: boolean; presetIndex: number | null } | null>(null);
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
  const [modal, setModal] = useState<'save' | 'saved' | 'help' | 'theory' | 'table' | 'position' | 'game' | null>(null);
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
    if (game) return;
    const next = selectCueBall(presets[nextMode][index].balls, nextMode, selectedCueColor(balls));
    setSettings(old => freeSettings(next, { ...old, targetId: 'red' }));
    setMode(nextMode); setBalls(next); setPresetIndex(index); setHistory([]); setActiveBall('cue');
  }
  function randomizeBalls() {
    if (game || adjusting || strokeMotion) return;
    const next = randomBallLayout(balls);
    resetShot(); remember(balls); setBalls(next);
    setSettings(old => freeSettings(next, { ...old, targetId: 'red' }));
    setPresetIndex(null); setActiveBall('cue'); setSelectedRecommendationId(null);
    setToast('공을 랜덤으로 배치했어요.');
  }
  function moveBall(id: string, point: Point) {
    if (game) return;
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
  const remember = (original: Ball[]) => { if (!game) setHistory(old => [...old.slice(-19), original]); };
  function applySystemPoints(points: Point[], tipX: number, keepSettings = false) {
    if (game) return;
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
    if (!playable || strokeMotion || (game && (game.finished || hasShot))) return;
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
    if (game && (locked || !game.assisted)) return;
    setPreviewRecommendationId(shot?.id ?? null);
    if (shot) { resetShot(); setShowPath(true); }
  }
  function applyRecommendation(shot: RecommendedShot) {
    if (game && (locked || !game.assisted)) return;
    resetShot(); setPreviewRecommendationId(null); setSettings({ ...shot.settings, strokeBias: strokeBias(settings) }); setSelectedRecommendationId(shot.id); setShowPath(true); setRecommendationsOpen(false);
  }
  function changeCueBall(color: CueBallColor) {
    if (game || locked || selectedCueColor(balls) === color) return;
    const next = selectCueBall(balls, mode, color);
    remember(balls); setBalls(next); setSettings(old => freeSettings(next, { ...old, targetId: 'red' }));
    setPresetIndex(null); setActiveBall('cue');
  }
  function aimFromCurrentPosition() {
    if (game) {
      if (!result || !hasShot || progress < 1 || strokeMotion || game.finished) return;
      if (!canScoreShot(result)) { resetShot(); setToast('계산이 끝나지 않은 샷은 집계하지 않았어요. 힘이나 방향을 바꿔 다시 쳐 주세요.'); return; }
      if (game.lastShot !== shotRun) return;
      const next = prepareNextShot(balls, result.frames.at(-1)!.balls, mode, settings);
      if (!next) { setToast('다음 배치를 준비할 수 없어요. 게임 메뉴에서 다시 시작해 주세요.'); return; }
      if (game.kind === 'versus') {
        const nextGame = advanceVersusTurn(game);
        const nextBalls = selectCueBall(next.balls, mode, versusCueColor(nextGame));
        setGame(nextGame); setBalls(nextBalls);
        setSettings(nextGame.currentPlayer === game.currentPlayer ? next.settings : freeSettings(nextBalls, defaultShot));
        setRecommendationsOpen(false); setSelectedRecommendationId(null); setPreviewRecommendationId(null);
      } else { setBalls(next.balls); setSettings(next.settings); }
      resetShot();
      return;
    }
    setPlaying(false);
    const next = prepareNextShot(balls, displayBalls, mode, settings);
    if (!next) { setToast('공이 맞닿는 순간이에요. 재생 위치를 조금 옮긴 뒤 다시 선택해 주세요.'); return; }
    remember(balls); setBalls(next.balls); setSettings(next.settings); setPresetIndex(null); resetShot();
    setToast('');
  }
  const gameShotComplete = !!game && hasShot && progress >= 1 && !strokeMotion && !!result;
  const gameShotInvalid = gameShotComplete && !canScoreShot(result!);
  const gamePenalty = gameShotComplete && !gameShotInvalid ? shotPenalty(mode, result!, game!.rules) : null;
  const gamePoints = gameShotComplete && !gameShotInvalid ? shotPoints(mode, result!, game!.rules) : 0;
  const gameNextDisabled = !!game && (!gameShotComplete || game.finished || (!gameShotInvalid && game.lastShot !== shotRun));
  const gameNextLabel = gameShotInvalid ? '샷 다시 시도' : game?.finished ? game.kind === 'versus' ? '대전 완료' : '도전 완료'
    : game?.kind === 'versus' ? game.turnEnded ? '차례 넘기기' : '이어서 치기'
    : game?.run ? '이어서 치기' : '다음 이닝';
  useEffect(() => {
    if (!gameShotComplete || !result) return;
    setGame(current => current ? current.kind === 'versus' ? settleVersusShot(current, result, shotRun) : settleSoloShot(current, result, shotRun) : current);
  }, [gameShotComplete, result, shotRun]);
  useEffect(() => {
    if (!game?.finished) return;
    if (game.kind === 'solo') {
      const next = recordCompletedGame(gameRecords, game);
      setGameRecords(next);
      try { localStorage.setItem('cueline-game-records', JSON.stringify(next)); }
      catch { setToast('도전 기록을 저장하지 못했어요. 이번 기록은 이 화면에서 확인할 수 있어요.'); }
    }
    setModal('game');
  }, [game?.finished]);
  function startGame() {
    const kind = game?.kind ?? gameKind;
    const innings = Number(gameInnings);
    const targets: [number, number] = [Number(versusTargets[0]), Number(versusTargets[1])];
    const limits = kind === 'solo' ? [innings] : targets;
    if (limits.some(limit => !Number.isInteger(limit) || limit < 1 || limit > 100)) return;
    if (!game) practiceSnapshot.current = { balls, settings, mode, showPath, presetIndex };
    const next = selectCueBall(presets[mode][0].balls, mode, kind === 'versus' ? 'white' : selectedCueColor(balls));
    resetShot(); setAdjusting(false); setGame(kind === 'versus' ? createVersusGame(mode, targets, gameAssisted, playerNames, game?.rules ?? gameRules) : createSoloGame(mode, innings, gameAssisted, game?.rules ?? gameRules));
    setBalls(next); setSettings(freeSettings(next, defaultShot)); setPresetIndex(0); setHistory([]);
    setShowPath(gameAssisted); setRecommendationsOpen(false); setSelectedRecommendationId(null); setPreviewRecommendationId(null);
    setActiveBall('cue'); setModal(null);
  }
  function leaveGame() {
    resetShot(); setGame(null); setModal(null); setRecommendationsOpen(false);
    const previous = practiceSnapshot.current;
    if (previous) { setMode(previous.mode); setBalls(previous.balls); setSettings(previous.settings); setShowPath(previous.showPath); setPresetIndex(previous.presetIndex); }
    practiceSnapshot.current = null; setHistory([]);
  }
  function togglePlayback() {
    if (progress >= 1 && !strokeMotion) {
      if (game) { setProgress(0); setPlaying(true); }
      else runShot();
    } else setPlaying(value => !value);
  }
  function closeMenu() { if (menuRef.current) menuRef.current.open = false; }
  function openModal(next: typeof modal) { closeMenu(); setModal(next); }
  const unavailableHelpFeatures: Partial<Record<HelpDestination, string>> = {
    recommendations: game && !game.assisted ? '도움 없이 시작한 게임에서는 추천 길을 사용할 수 없어요.' : !!game && locked || !!strokeMotion && !hasShot ? '현재 샷을 마치고 다음 샷을 준비할 때 열 수 있어요.' : undefined,
    position: locked || !!game ? '공 위치 조정은 연습의 조준 중에 사용할 수 있어요.' : undefined,
    table: game ? '테이블 설정은 연습으로 돌아간 뒤 바꿀 수 있어요.' : undefined,
    saved: game ? '저장한 배치는 연습으로 돌아간 뒤 불러올 수 있어요.' : undefined,
  };
  function openHelpFeature(destination: HelpDestination) {
    const reason = unavailableHelpFeatures[destination];
    if (reason) { setToast(reason); return; }
    if (destination === 'recommendations') { setModal(null); setRecommendationsOpen(true); }
    else openModal(destination);
  }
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
  return <div className={`studio-shell ${game ? 'is-game' : ''} ${expanded ? 'is-table-fullscreen' : ''} ${!showFullscreenSight ? 'is-fullscreen-sight-hidden' : ''} ${showFullscreenControls ? 'is-fullscreen-controls-visible' : ''}`}>
    <header className="studio-header"><a className="brand" href={window.location.pathname} aria-label="Cueline 처음으로"><span className="brand-mark"><i/><i/><i/></span><span className="brand-name">cueline<span className="brand-dot">.</span></span></a><div className="studio-mode" aria-label="당구 종목">{(['3', '4'] as Mode[]).map(next => <button key={next} disabled={!!game} className={mode === next ? 'active' : ''} aria-pressed={mode === next} onClick={() => { if (mode !== next) loadPreset(next, 0); }}>{next}구 <span>{next === '3' ? '쓰리쿠션' : '사구'}</span></button>)}</div>
      <div className="studio-header-actions"><select className="table-orientation" aria-label="당구대 방향" title="당구대 방향 선택" value={orientation} disabled={adjusting} onChange={event => setOrientation(event.target.value as TableOrientation)}><option value="auto">자동</option><option value="landscape">가로</option><option value="portrait">세로</option></select>{browserFullscreenButton}<button className="sound-toggle" aria-label={soundEnabled ? '소리 끄기' : '소리 켜기'} aria-pressed={soundEnabled} title={soundEnabled ? '소리 끄기' : '소리 켜기'} onClick={toggleSound}>{soundEnabled ? <Volume2 size={18}/> : <VolumeX size={18}/>}</button><details className="studio-more" ref={menuRef} onKeyDown={e => { if (e.key === 'Escape') closeMenu(); }}><summary aria-label="더보기"><MoreHorizontal size={21}/><span>더보기</span></summary><div><button onClick={() => openModal('game')}><Trophy size={15}/>{game ? '게임 메뉴' : '게임 모드'}</button><button onClick={() => openModal('save')}><Bookmark size={15}/>배치 저장</button><button disabled={!!game} onClick={() => openModal('saved')}><Bookmark size={15}/>저장한 배치 <small>{saved.length}</small></button><button onClick={share}><Share2 size={15}/>배치 공유</button><button disabled={!!game} onClick={() => { closeMenu(); const index = ((presetIndex ?? -1) + 1) % presets[mode].length; loadPreset(mode, index); setToast(presets[mode][index].name); }}><RotateCcw size={15}/>다른 연습 배치</button><button onClick={() => openModal('position')} disabled={locked || !!game}><span className="menu-question" aria-hidden="true">↔</span>공 위치 미세 조정</button><button disabled={!!game} onClick={() => openModal('table')}><Settings2 size={15}/>샷 · 테이블 설정</button><button onClick={() => openModal('help')}><span className="menu-question" aria-hidden="true">?</span>사용법</button></div></details></div>
    </header>
    <main className="studio-main"><h1 className="sr-only">당구대에서 배우는 당구 연습실</h1>

      {game && (game.kind === 'versus' ? <VersusGamePanel game={game} onMenu={() => openModal('game')}/> : <SoloGamePanel game={game} records={gameRecords} onMenu={() => openModal('game')}/>)}
      <div className={`practice-grid studio-practice-grid table-only-workspace ${expanded ? 'is-fullscreen' : ''} ${recommendationsOpen ? 'has-recommendations' : ''}`}>
        <section className="studio-board"><div className="table-toolbar"><div className="table-context"><button className="game-trigger" onClick={() => openModal('game')} aria-label={game ? '게임 메뉴' : '게임 모드'}><Trophy size={16}/><span>게임</span></button><button className="recommendation-trigger" aria-label="추천 길" aria-expanded={recommendationsOpen} aria-controls="recommendation-panel" disabled={!!game && (!game.assisted || locked) || !!strokeMotion && !hasShot} onClick={() => setRecommendationsOpen(open => !open)}><Sparkles size={16}/><span>추천 길</span></button><button className="help-trigger" onClick={() => openModal('help')} aria-label="사용법" title="공 선택·당점 조절·샷 조작 사용법"><CircleHelp size={16}/><span>사용법</span></button><div className="table-status" role="status"><i className={playing ? 'live' : ''}/><span>{hasShot ? progress >= 1 ? `${gamePenalty ? `${gamePenalty} · 1점 감점 (최저 0점)` : result?.foul ? '파울' : gamePoints === 2 ? '뱅크샷 · 2점 득점' : result?.success ? '득점' : '샷 완료'} · 쿠션 ${result?.cushionCount ?? 0}회` : playing ? '공의 움직임을 관찰하세요' : '이어서 다음 샷을 준비하세요' : strokeMotion ? '타격 준비' : game ? '큐를 조준하고 도전하세요' : '공을 놓고, 큐를 조준하세요'}</span></div></div><div className="table-tools"><button className="randomize-toggle" aria-label="랜덤 배치" title="공 랜덤 배치" disabled={!!game || adjusting || !!strokeMotion} onClick={randomizeBalls}><Shuffle size={17}/></button>{expanded && <button className="fullscreen-recommendation-toggle" aria-label="추천 길" title="추천 길" aria-expanded={recommendationsOpen} aria-controls="recommendation-panel" disabled={!!game && (!game.assisted || locked) || adjusting || !!strokeMotion} onClick={() => setRecommendationsOpen(open => !open)}><Sparkles size={17}/></button>}<button disabled={!!game && !game.assisted} aria-label="궤적 보기" aria-pressed={showPath} onClick={() => setShowPath(v => !v)} title="궤적 보기"><RouteIcon size={17}/></button><button disabled={!!game || !history.length} aria-label="배치 실행 취소" onClick={() => { const previous = history.at(-1); if (previous) { setBalls(previous); setHistory(old => old.slice(0, -1)); } }}><Undo2 size={15}/></button><button disabled={!!game} aria-label="배치 초기화" onClick={() => loadPreset(mode, presetIndex ?? 0)}><RotateCcw size={15}/></button>{expanded && <button className="fullscreen-controls-toggle" aria-label={showFullscreenControls ? '정밀 조절 숨기기' : '정밀 조절 보기'} aria-pressed={showFullscreenControls} aria-controls="precision-controls" title={showFullscreenControls ? '정밀 조절 숨기기' : '정밀 조절 보기'} disabled={adjusting} onClick={() => setShowFullscreenControls(value => !value)}><Settings2 size={18}/></button>}{expanded && <button className="fullscreen-sight-toggle" aria-label={showFullscreenSight ? '타구점뷰 숨기기' : '타구점뷰 보기'} aria-pressed={showFullscreenSight} aria-controls="table-sights" title={showFullscreenSight ? '타구점뷰 숨기기' : '타구점뷰 보기'} disabled={adjusting} onClick={() => setShowFullscreenSight(value => !value)}>{showFullscreenSight ? <Eye size={18}/> : <EyeOff size={18}/>}</button>}<button className="fullscreen-toggle" aria-label={expanded ? '당구대 전용 보기 닫기' : '당구대만 보기'} aria-pressed={expanded} title={expanded ? '당구대 전용 보기 닫기 · Esc' : '당구대만 크게 보기'} disabled={adjusting} onClick={toggleTableFullscreen}>{expanded ? <PanelBottomOpen size={17}/> : <PanelBottomClose size={17}/>}</button>{expanded && browserFullscreenButton}</div></div>
          <BilliardTable gameActive={!!game} onCueSelect={changeCueBall} orientation={orientation} onShoot={runShot} strokeMotion={strokeMotion} adjusting={adjusting} onAdjustingChange={setAdjusting} settings={settings} onCueChange={change => { if (!locked) setSettings(old => ({ ...old, ...change })); }} balls={balls} displayBalls={displayBalls} mode={mode} simulation={result} hasShot={hasShot} pending={pending} playing={playing} showPath={showPath} recommendation={previewRecommendation ?? selectedRecommendation} recommendationPreview={!!previewRecommendation} svgRef={tableRef} onMove={moveBall} onCommit={remember} onSelect={setActiveBall}/>
          {expanded && (hasShot || strokeMotion) && <div className="table-fullscreen-replay" role="group" aria-label="전체 화면 샷 조작">
            <button aria-label={playing ? '일시정지' : progress >= 1 ? '다시 재생' : '계속 재생'} disabled={!playable} onClick={togglePlayback}>{playing ? <Pause size={17}/> : <Play size={17}/>}</button>
            <button disabled={!hasShot || !playable || gameNextDisabled} onClick={aimFromCurrentPosition}><Crosshair size={16}/>{game ? gameNextLabel : '이어서 치기'}</button>
            {!game && <button onClick={resetShot}><RotateCcw size={16}/>원위치</button>}
          </div>}
          {error && <p className="table-simulation-error" role="alert">{error}</p>}
          <ShotController gameRules={game?.rules} gameActive={!!game} nextDisabled={gameNextDisabled} nextLabel={game ? gameNextLabel : undefined} preview={preview} mode={mode} balls={balls} settings={settings} result={result} pending={pending} adjusting={adjusting} locked={locked} hasShot={hasShot} playing={playing} preparing={!!strokeMotion} playable={playable} progress={progress} speed={speed} onChange={change => { if (!locked) setSettings(old => ({ ...old, ...change })); }} onAdjusting={setAdjusting} onCueSelect={changeCueBall} onReset={resetShot} onNext={aimFromCurrentPosition} onTogglePlayback={togglePlayback} onSeek={value => { if (game) return; setPlaying(false); setStrokeMotion(null); setProgress(value); }} onSpeed={setSpeed}/>

        </section>

        {recommendationsOpen && <RecommendationPanel shots={recommendations.shots} checked={recommendations.checked} pending={recommendations.pending} error={recommendations.error} selectedId={selectedRecommendation?.id ?? null} previewId={previewRecommendationId} onPreview={previewRecommendedShot} onApply={applyRecommendation} onSearch={() => { setPreviewRecommendationId(null); recommendations.start(); }} onCancel={recommendations.cancel} onClear={() => { setSelectedRecommendationId(null); setPreviewRecommendationId(null); }} onClose={() => setRecommendationsOpen(false)} onTheory={() => setModal('theory')}>{hasShot && <ManualOutcome result={result} hasShot={hasShot} progress={progress} mode={mode}/>}</RecommendationPanel>}

      </div>
    </main>
    {toast && <div className="toast" role="status"><Check size={16}/>{toast}</div>}
    {modal === 'game' && <Modal title={game ? game.finished ? game.kind === 'versus' ? '대전 결과' : '도전 결과' : '게임 메뉴' : '게임 모드'} close={() => setModal(null)}>
      {!game && <div className="game-kind-options" aria-label="게임 모드 선택"><button type="button" aria-pressed={gameKind === 'solo'} onClick={() => setGameKind('solo')}>혼자 도전</button><button type="button" aria-pressed={gameKind === 'versus'} onClick={() => setGameKind('versus')}>2인 대전</button></div>}
      {game ? <>
        {game.kind === 'versus' ? <VersusResult game={game}/> : <div className="solo-result"><Trophy size={30}/><strong>{game.score}<small>점</small></strong><p>{game.mode}구 · {game.innings}이닝 {game.finished ? '완료' : `중 ${game.inning}이닝 진행 중`}</p><p>최고 연속 {game.bestRun}점 · {game.shots}샷 · 최고 기록 {bestGameScore(gameRecords, game)}점</p></div>}
        <GameRulesSummary mode={game.mode} rules={game.rules}/>
        <div className="solo-menu-actions">{!game.finished && <button className="primary-button" onClick={() => setModal(null)}>계속 도전</button>}<button className="primary-button" onClick={startGame}>{game.finished ? '같은 설정으로 다시 도전' : '처음부터 다시 도전'}</button><button className="square-action" onClick={leaveGame}>연습으로 돌아가기</button></div>
        {!game.finished && <p className="solo-note">다시 시작하거나 연습으로 돌아가면 진행 중인 기록은 저장되지 않아요.</p>}
      </> : gameKind === 'versus' ? <VersusSetup rules={gameRules} onRules={setGameRules} mode={mode} targets={versusTargets} onTarget={(index, value) => setVersusTargets(previous => { const next: [string, string] = [...previous]; next[index] = value; return next; })} names={playerNames} onName={(index, value) => setPlayerNames(previous => { const next: [string, string] = [...previous]; next[index] = value; return next; })} assisted={gameAssisted} onAssisted={setGameAssisted} onStart={startGame}/> : <form className="solo-setup" onSubmit={event => { event.preventDefault(); startGame(); }}>
        <p className="modal-intro">{mode}구 초구에서 시작해요. 득점하면 계속 치고, 실패하거나 파울이면 다음 이닝으로 넘어가요.</p>
        <GameRulesControls mode={mode} rules={gameRules} onChange={setGameRules}/>
        <label className="field-label" htmlFor="game-innings">도전 이닝 수</label>
        <div className="solo-inning-options">{[5, 10, 20].map(value => <button type="button" key={value} aria-pressed={gameInnings === String(value)} onClick={() => setGameInnings(String(value))}>{value}이닝</button>)}</div>
        <div className="solo-innings-input"><input className="text-input" id="game-innings" aria-describedby="game-innings-hint" type="number" min="1" max="100" step="1" required value={gameInnings} onChange={event => setGameInnings(event.target.value)}/><span>이닝</span></div>
        <p id="game-innings-hint" className="solo-note">1~100이닝 중 직접 입력할 수 있어요.</p>
        <label className="solo-assistance"><input type="checkbox" checked={gameAssisted} onChange={event => setGameAssisted(event.target.checked)}/><span>추천 길 · 궤적 도움 사용<small>도움 사용 여부와 종목·이닝 수·선택한 규칙별로 상위 10위 기록을 따로 저장해요.</small></span></label>
        <p className="solo-note">최고 기록 {bestGameScore(gameRecords, { mode, innings: Number(gameInnings), assisted: gameAssisted, rules: gameRules })}점 · 게임 중에는 공 배치·수구·테이블 설정을 고정해요. 모든 공이 멈추면 점수를 집계하고, 다음 샷 버튼으로 진행해요.</p>
        <button className="primary-button" type="submit"><Trophy size={16}/>도전 시작</button>
      </form>}
      {game?.kind === 'solo' ? <SoloGameRecords records={gameRecords} category={game} currentId={game.finished ? game.id : undefined}/> : !game && gameKind === 'solo' && <SoloGameRecords records={gameRecords} category={{ mode, innings: Number(gameInnings), assisted: gameAssisted, rules: gameRules }}/>}
    </Modal>}
    {modal === 'save' && <Modal title="배치 저장" close={() => setModal(null)}><p className="modal-intro">공의 위치를 이 브라우저에 저장해요. 타격 설정은 포함하지 않아요.</p><form onSubmit={saveShot}><label className="field-label" htmlFor="shot-name">이름</label><input id="shot-name" className="text-input" value={shotName} maxLength={40} required autoFocus onChange={e => setShotName(e.target.value)}/><button type="submit" className="primary-button studio-save-button"><Bookmark size={15}/>저장하기</button></form></Modal>}
    {modal === 'saved' && <Modal title="저장한 배치" close={() => setModal(null)}>{saved.length ? <div className="saved-list">{saved.map(shot => <div key={shot.id} className="saved-item"><button onClick={() => { setMode(shot.mode); setBalls(shot.balls); setSettings(old => freeSettings(shot.balls, old)); setPresetIndex(null); setHistory([]); setModal(null); }}><span><strong>{shot.name}</strong><small>{shot.mode}구 · {new Date(shot.id).toLocaleDateString('ko-KR')}</small></span><ChevronRight size={16}/></button><button className="icon-button delete-shot" aria-label={`${shot.name} 삭제`} onClick={() => deleteShot(shot.id)}><Trash2 size={15}/></button></div>)}</div> : <div className="saved-empty"><Bookmark size={30}/><h3>아직 저장한 배치가 없어요.</h3><p>더보기에서 배치를 저장할 수 있어요.</p></div>}</Modal>}
    {modal === 'position' && <Modal title="공 위치 미세 조정" close={() => setModal(null)}><BallPositionControls balls={balls} activeId={activeBall} onSelect={setActiveBall} onNudge={nudgeBall}/></Modal>}
    {modal === 'table' && <Modal title="샷 · 테이블 설정" close={() => setModal(null)}><PhysicsControls value={settings.physics} onChange={physics => setSettings(old => ({ ...old, physics }))}/></Modal>}
    {modal === 'theory' && <Modal wide title="당구대에서 배우는 시스템" close={() => setModal(null)}><SystemGuide onPractice={(points, tipX) => { if (game) { setToast('게임 중에는 연습 배치로 바꿀 수 없어요.'); return; } applySystemPoints(points, tipX); setModal(null); }}/></Modal>}
    {modal === 'help' && <Modal className="help-modal" title="사용법" close={() => setModal(null)}><PracticeHelp onClose={() => setModal(null)} onOpenFeature={openHelpFeature} unavailable={unavailableHelpFeatures} gameActive={!!game}/></Modal>}
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
