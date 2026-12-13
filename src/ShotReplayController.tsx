import { ChevronDown, Crosshair, Pause, Play, RotateCcw } from 'lucide-react';
import type { Mode } from './engine';
import type { ShotSimulation } from './simulation';
import { replaySummary } from './replaySummary';
import { canScoreShot } from './game';
import { shotPenalty, shotPoints, type GameRules } from './gameRules';

type Props = {
  gameRules?: GameRules; gameActive?: boolean; nextDisabled?: boolean; nextLabel?: string;
  mode: Mode; result: ShotSimulation | null; hasShot: boolean; playing: boolean; playable: boolean;
  progress: number; speed: number; onReset: () => void; onNext: () => void;
  onTogglePlayback: () => void; onSeek: (progress: number) => void; onSpeed: (speed: number) => void;
};
export default function ShotReplayController(p: Props) {
  const summary = replaySummary(p.result, p.mode, p.progress, p.hasShot);
  const penalty = p.gameRules && summary.complete && p.result && canScoreShot(p.result) ? shotPenalty(p.mode, p.result, p.gameRules) : null;
  const points = p.gameRules && summary.complete && p.result && canScoreShot(p.result) ? shotPoints(p.mode, p.result, p.gameRules) : 0;
  const phase = penalty ? `${penalty} · 1점 감점 (최저 0점)` : points === 2 ? '뱅크샷 · 2점 득점' : summary.verdict ?? (!p.hasShot ? p.playing ? '타격 준비' : '준비 일시정지' : p.playing ? '재생 중' : '일시정지');
  const playLabel = p.playing ? '일시정지' : summary.complete ? '다시 재생' : '계속 재생';
  return <section className="replay-workspace" aria-label="샷 재생 컨트롤러">
    <section className="replay-summary" aria-label="샷 정보">
      <div className="replay-summary-heading"><strong role="status">{phase}</strong><div className="replay-stats"><span>쿠션 <b>{summary.cushions}</b>회</span><span>목적구 <b>{summary.targets}</b>/2</span></div>
        <details className="replay-contact-details" onKeyDown={event => { if (event.key === 'Escape') { event.currentTarget.open = false; event.currentTarget.querySelector('summary')?.focus(); } }}>
          <summary>접촉 기록<ChevronDown size={12}/></summary>
          <ol className="replay-contacts" aria-label="최근 수구 접촉 순서">{summary.events.length ? <>{summary.events.length > 4 && <li className="earlier-contacts">이전 {summary.events.length - 4}회</li>}{summary.events.slice(-4).map((event, i) => <li key={`${event.time}-${i}`} className={event.kind}>{event.label}{event.kind === 'cushion' ? ' 쿠션' : ''}</li>)}</> : <li className="no-contact">{p.hasShot ? '첫 접촉까지 이동 중' : '큐가 닿으면 공이 출발합니다'}</li>}</ol>
        </details>
      </div>
    </section>
    <section className="replay-player" aria-label="샷 재생">
      <div className="replay-player-heading"><output aria-label="재생 시간">{summary.elapsed.toFixed(1)}<span> / {(p.result?.duration ?? 0).toFixed(1)}초</span></output><label className="replay-speed">배속<select aria-label="재생 속도" value={p.speed} onChange={e => p.onSpeed(+e.target.value)}>{[.5, 1, 2, 4, 8].map(n => <option key={n} value={n}>{n}×</option>)}</select></label></div>
      <div className="replay-timeline"><button className="replay-play" disabled={!p.playable} aria-label={playLabel} onClick={p.onTogglePlayback}>{p.playing ? <Pause size={19}/> : summary.complete ? <RotateCcw size={19}/> : <Play size={19} fill="currentColor"/>}</button><input aria-label="재생 위치" type="range" min="0" max="1" step=".001" value={p.progress} disabled={!p.hasShot || !p.playable || p.gameActive} onChange={e => p.onSeek(+e.target.value)}/></div>
    </section>
    <div className="replay-actions" role="group" aria-label="샷 후 동작"><button className="replay-next" aria-label={p.nextLabel ?? "이어서 치기"} title={p.gameActive ? "공이 멈춘 최종 배치에서 다음 샷" : "현재 위치에서 새 샷"} disabled={!p.hasShot || !p.playable || p.nextDisabled} onClick={p.onNext}><Crosshair size={18}/><span><strong>{p.nextLabel ?? "이어서 치기"}</strong><small>{p.gameActive ? "공이 멈춘 배치에서" : "현재 위치에서 새 샷"}</small></span></button>{!p.gameActive && <button className="replay-reset" aria-label="원위치" title="샷 시작 배치로" onClick={p.onReset}><RotateCcw size={17}/><span><strong>원위치</strong><small>샷 시작 배치로</small></span></button>}</div>
  </section>;
}
