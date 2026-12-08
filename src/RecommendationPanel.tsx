import { useState, type ReactNode } from 'react';
import { ArrowRight, Check, ChevronDown, ChevronRight, LoaderCircle, RotateCcw, Sparkles, X } from 'lucide-react';
import RecommendationLesson from './RecommendationLesson';
import BilliardBasics from './BilliardBasics';
import { cueTipName } from './billiardLanguage';
import type { RecommendedShot } from './recommendations';

type Props = { children?: ReactNode; onTheory: () => void; shots: RecommendedShot[]; checked: number; pending: boolean; error: string; selectedId: string | null; onApply: (shot: RecommendedShot) => void; onSearch: () => void; onCancel: () => void; onClear: () => void; onClose: () => void };
export default function RecommendationPanel({ children, onTheory, shots, checked, pending, error, selectedId, onApply, onSearch, onCancel, onClear, onClose }: Props) {
  const [inspectedId, setInspectedId] = useState<string | null>(selectedId);
  const selected = shots.find(shot => shot.id === selectedId);
  const card = (shot: RecommendedShot, index: number) => {
    const applied = selectedId === shot.id, expanded = inspectedId === shot.id;
    return <article className={`recommendation-card ${applied ? 'selected' : ''} ${expanded ? 'is-expanded' : ''}`} key={shot.id}>
      <button className="recommendation-inspect" disabled={pending} aria-label={`${index + 1}번 추천 길 설명`} aria-expanded={expanded} aria-controls={`recommendation-lesson-${index}`} onClick={() => setInspectedId(expanded ? null : shot.id)}>
        <span className="recommendation-number">{applied ? <Check size={16}/> : index + 1}</span>
        <span className="recommendation-copy">
          <span className="recommendation-card-title"><strong>{shot.firstLabel}<ArrowRight size={14}/>{shot.secondLabel}</strong><span className="recommendation-badge">쿠션 {shot.cushionCount}번</span></span>
          <span className="recommendation-metrics"><span><small>예상 겹침</small><b>{Math.round(shot.actualThickness * 100)}%</b></span><span><small>내 공 칠 곳</small><b>{cueTipName(shot.settings.tipX, shot.settings.tipY)}</b></span><span><small>힘</small><b>{shot.settings.power}</b></span></span>
          <span className="recommendation-contact">{shot.cushionCount ? `두 번째 공에 닿기 전, 벽을 ${shot.cushionCount}번 거치는 길` : '벽을 거치지 않고 두 공을 연결하는 길'}</span>
          <span className="recommendation-inspect-hint">{expanded ? '설명 접기' : '경로 설명 보기'}<ChevronDown size={14}/></span>
        </span>
      </button>
      {expanded && <div id={`recommendation-lesson-${index}`}><RecommendationLesson shot={shot} onTheory={onTheory}/></div>}
      <div className="recommendation-card-actions">{applied && <span><Check size={13}/>현재 조준</span>}<button className="recommendation-apply" disabled={pending} aria-label={`${index + 1}번 추천 길로 조준`} onClick={() => onApply(shot)}>이 길로 조준<ChevronRight size={15}/></button></div>
    </article>;
  };
  return <section id="recommendation-panel" className="recommendation-panel" aria-label="추천 길">
    <header><div><strong><Sparkles size={17}/>추천 길</strong><small>지금 공 배치에서 칠 수 있는 길이에요</small></div><div className="recommendation-header-actions">{selected && <button className="recommendation-clear" aria-label="추천 길 선택 해제" onClick={onClear}>선택 해제</button>}<button className="icon-button" aria-label="추천 길 닫기" onClick={onClose}><X size={20}/></button></div></header>
    <div className="recommendation-search-status" role="status">{pending ? <><LoaderCircle size={16} className="recommendation-spinner"/><span>공이 맞는 길을 찾고 있어요</span><button onClick={onCancel}>중지</button></> : <><span>{error || (shots.length ? `추천 길 ${shots.length}개를 찾았어요` : '이번에는 맞는 길을 찾지 못했어요.')}</span><button onClick={onSearch}><RotateCcw size={14}/>다시 찾기</button></>}</div>
    {!pending && !error && !shots.length && <p className="recommendation-empty">공을 조금 옮긴 뒤 다시 찾아보세요. 가능한 모든 길을 찾는 것은 아니에요.</p>}
    <BilliardBasics/>
    <div className="recommendation-list">{shots.map(card)}</div>
    {children}
    <footer>{selected ? '선택한 길로 겨냥해 두었어요. 당구대 위 치기 버튼을 누르세요.' : '카드를 누르면 설명만 열려요. ‘이 길로 조준’을 눌러야 설정이 바뀌어요.'}<small>계산으로 찾은 예상 길이에요. 실제 당구대에서는 차이가 날 수 있어요.</small></footer>
  </section>;
}
