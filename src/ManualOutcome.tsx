import { Crosshair } from 'lucide-react';
import type { Mode } from './engine';
import type { ShotSimulation } from './simulation';
import { replaySummary } from './replaySummary';
export function ManualOutcome({ result, hasShot, progress, mode }: { result: ShotSimulation | null; hasShot: boolean; progress: number; mode: Mode }) {
  if (!hasShot || !result) return <div className="manual-empty"><Crosshair size={23}/><div><h3>칠 위치와 힘부터 골라보세요.</h3><p>당점과 힘을 고른 뒤 당구대 위 ‘치기’를 눌러보세요.</p></div></div>;
  const summary = replaySummary(result, mode, progress, hasShot);
  const verdict = result.foul ? '상대 공을 맞혀서 이번 샷은 득점이 아니에요' : result.success ? '두 공을 연결해 득점했어요' : result.objectHits.length < 2 ? '두 번째 공까지 이어지지 않았어요' : mode === '3' ? '두 공은 맞혔지만, 벽에 닿은 횟수가 부족해요' : '이번에는 득점으로 이어지지 않았어요';
  return <div className="manual-outcome"><div className="manual-outcome-heading"><h3>{summary.complete ? verdict : '내 공이 어떤 순서로 맞는지 살펴보세요'}</h3><span>{summary.elapsed.toFixed(1)}초 / {result.duration.toFixed(1)}초</span></div>
    <div className="manual-event-list" aria-label="수구 접촉 순서">{summary.events.length ? summary.events.slice(0, 14).map((event, i) => <span key={i} className={event.kind}><b>{i + 1}</b>{event.label}{event.kind === 'cushion' ? ' 벽' : ''}</span>) : <span>아직 첫 공이나 벽에 닿지 않았어요.</span>}{summary.events.length > 14 && <small>이후 {summary.events.length - 14}번 더 접촉했어요.</small>}</div>
    <p>지금까지 내 공이 벽에 {summary.cushions}번, 목표 공 {summary.targets}개에 닿았어요. {result.truncated && '아주 긴 움직임은 60초까지만 보여줘요.'}</p>
    <details className="simulation-more"><summary>계산 조건 자세히 보기</summary><p>1×는 계산한 시간대로 보는 속도예요. 실제 당구대와는 차이가 날 수 있고, 점프·마세·미스큐는 계산하지 않아요.</p><div className="simulation-diagnostics">공의 출발 속도 {result.diagnostics.initialBallSpeed.toFixed(2)} m/s · 큐 방향에서 벗어나는 각도 {Math.abs(result.diagnostics.squirtDegrees).toFixed(2)}° · {result.diagnostics.solverHz.toLocaleString()} Hz{result.diagnostics.iterationLimits > 0 && ' · 공이 동시에 맞닿는 구간에 계산 한계가 있어요'}</div></details>
  </div>;
}
