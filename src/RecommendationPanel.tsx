import { kissLabel } from './kisses';
import type { ReactNode } from 'react';
import { ArrowRight, Check, ChevronRight, LoaderCircle, RotateCcw, Sparkles, X } from 'lucide-react';
import RecommendationLesson from './RecommendationLesson';
import BilliardBasics from './BilliardBasics';
import { cueTipName } from './billiardLanguage';
import type { RecommendedShot } from './recommendations';

type Props = { children?: ReactNode; onTheory: () => void; shots: RecommendedShot[]; checked: number; pending: boolean; error: string; selectedId: string | null; previewId: string | null; onPreview: (shot: RecommendedShot | null) => void; onApply: (shot: RecommendedShot) => void; onSearch: () => void; onCancel: () => void; onClear: () => void; onClose: () => void };
export default function RecommendationPanel({ children, onTheory, shots, checked, pending, error, selectedId, previewId, onPreview, onApply, onSearch, onCancel, onClear, onClose }: Props) {
  const selected = shots.find(shot => shot.id === selectedId);
  const card = (shot: RecommendedShot, index: number) => {
    const applied = selectedId === shot.id, previewed = previewId === shot.id;
    return <article className={`recommendation-card ${applied ? 'selected' : ''} ${previewed ? 'is-preview' : ''}`} key={shot.id}>
      <button className="recommendation-inspect" disabled={pending} aria-label={`${index + 1}번 추천 길 미리보기`} aria-pressed={previewed} onClick={() => onPreview(previewed ? null : shot)}>
        <span className="recommendation-number">{applied ? <Check size={14}/> : index + 1}</span>
        <span className="recommendation-copy">
          <span className="recommendation-card-title"><strong>{shot.firstLabel}<ArrowRight size={12}/>{shot.secondLabel}</strong><span className="recommendation-badge">{shot.cushionCount}쿠션</span><span className={`recommendation-badge kiss-badge is-${shot.kiss.kind}`}>{kissLabel(shot.kiss.kind)}</span></span>
          <span className="recommendation-metrics"><span>두께 <b>{Math.round(shot.actualThickness * 100)}%</b></span><span title="당점">{cueTipName(shot.settings.tipX, shot.settings.tipY)}</span><span>힘 <b>{shot.settings.power}</b></span></span>
        </span>
      </button>
      <div className="recommendation-card-actions"><button className="recommendation-apply" disabled={pending} aria-label={`${index + 1}번 추천 길로 조준`} title="방향·당점·힘 적용" onClick={() => onApply(shot)}>조준<ChevronRight size={13}/></button></div>
      {(previewed || applied) && <details className="recommendation-card-details"><summary>{applied ? '현재 조준' : '미리보기'} · 치는 방법과 접촉 순서</summary><RecommendationLesson shot={shot} onTheory={onTheory}/></details>}
    </article>;
  };
  return <section id="recommendation-panel" className="recommendation-panel is-compact" aria-label="추천 길">
    <header><div><strong><Sparkles size={17}/>추천 길</strong></div><div className="recommendation-header-actions">{(selected || previewId) && <button className="recommendation-clear" aria-label="추천 길 선택 해제" onClick={onClear}>선택 해제</button>}<button className="icon-button" aria-label="추천 길 닫기" onClick={onClose}><X size={20}/></button></div></header>
    <div className="recommendation-search-status" role="status">{pending ? <><LoaderCircle size={16} className="recommendation-spinner"/><span>공이 맞는 길을 찾고 있어요</span><button onClick={onCancel}>중지</button></> : <><span>{error || (shots.length ? `추천 길 ${shots.length}개를 찾았어요` : '이번에는 맞는 길을 찾지 못했어요.')}</span><button onClick={onSearch}><RotateCcw size={14}/>다시 찾기</button></>}</div>
    {!pending && !error && !shots.length && <p className="recommendation-empty">공을 조금 옮긴 뒤 다시 찾아보세요. 가능한 모든 길을 찾는 것은 아니에요.</p>}
    <div className="recommendation-list">{shots.map(card)}</div>
    <BilliardBasics/>
    {children}
    <footer>{selected ? '조준 적용 완료 · 치기 버튼을 누르세요.' : '카드로 경로 확인 · ‘조준’으로 설정 적용'}<small>계산으로 찾은 예상 길이에요. 실제 당구대에서는 차이가 날 수 있어요.</small></footer>
  </section>;
}
