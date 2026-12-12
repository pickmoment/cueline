import { useRef, useState } from 'react';
import { ArrowRight, Bookmark, BookOpen, ChevronDown, Crosshair, Hand, Lightbulb, MousePointer2, Move, Play, Search, Settings2, Sparkles, Trophy, X, type LucideIcon } from 'lucide-react';
import BilliardBasics from './BilliardBasics';
import { helpCategories, helpTopics, type HelpCategory, type HelpDestination, type HelpTopic } from './helpContent';
import './practiceHelp.css';

const categoryIcons: Record<HelpCategory, LucideIcon> = { start: Play, controls: Crosshair, learn: Sparkles, games: Trophy, tools: Settings2 };
const gestures = [
  { icon: MousePointer2, label: '짧게 누르기', target: '흰 공·노란 공', description: '내 공으로 선택' },
  { icon: Move, label: '바로 끌기', target: '옮기고 싶은 공', description: '공 위치 이동' },
  { icon: Hand, label: '길게 누른 뒤 움직이기', target: '내 공', description: '당점·회전 조절' },
];
const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, '');

function GestureGuide() {
  return <section className="help-gestures" aria-label="공을 누르는 세 가지 방법">
    <h4>같은 공도, 누르는 방법에 따라 달라요</h4>
    <div>{gestures.map(({ icon: Icon, label, target, description }) => <div key={label}>
      <Icon size={21} aria-hidden="true"/><strong>{label}</strong><small>{target}</small><span>{description}</span>
    </div>)}</div>
  </section>;
}

function TablePreview({ gameActive }: { gameActive: boolean }) {
  return <svg className="help-table-preview" viewBox="0 0 480 180" role="img" aria-labelledby="help-table-preview-title">
    <title id="help-table-preview-title">{gameActive ? '내 공을 확인하고 큐대로 조준한 뒤, 큐 근처의 원형 치기 버튼을 짧게 누르세요.' : '흰 공을 고르고 큐대로 조준한 뒤, 큐 근처의 원형 치기 버튼을 짧게 누르세요.'}</title>
    <rect x="12" y="12" width="456" height="156" rx="14" fill="#203d31" stroke="#60745b"/>
    <rect x="27" y="27" width="426" height="126" rx="3" fill="#2e7057"/>
    <path d="M158 84 330 64" stroke="#e9d8a1" strokeWidth="2" strokeDasharray="6 6"/>
    <path d="m40 99 105-12" stroke="#dcc187" strokeWidth="7" strokeLinecap="round"/>
    <circle cx="147" cy="85" r="11" fill="#fff8df" stroke="#ddcfad"/>
    <circle cx="342" cy="63" r="11" fill="#ed7061"/>
    <circle cx="372" cy="117" r="11" fill="#edc95d"/>
    <circle cx="230" cy="119" r="22" fill="#193e2e" stroke="#e9d8a1" strokeWidth="2"/>
    <text x="230" y="123" textAnchor="middle" fill="#f4e4b8" fontSize="12" fontWeight="600">치기</text>
    {[{ x: 151, y: 53, n: 1 }, { x: 72, y: 69, n: 2 }, { x: 267, y: 120, n: 3 }].map(({ x, y, n }) => <g key={n}>
      <circle cx={x} cy={y} r="11" fill="#e9d8a1"/><text x={x} y={y + 4} textAnchor="middle" fill="#233a2c" fontSize="12" fontWeight="700">{n}</text>
    </g>)}
  </svg>;
}

type Props = {
  onClose: () => void; onOpenFeature: (destination: HelpDestination) => void;
  unavailable?: Partial<Record<HelpDestination, string>>; gameActive?: boolean;
};
export default function PracticeHelp({ onClose, onOpenFeature, unavailable = {}, gameActive = false }: Props) {
  const [category, setCategory] = useState<HelpCategory>('start');
  const [query, setQuery] = useState('');
  const root = useRef<HTMLDivElement>(null), search = useRef<HTMLInputElement>(null);
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  const searching = terms.length > 0;
  const topics = helpTopics.filter(topic => searching
    ? terms.every(term => normalize([topic.title, topic.summary, topic.location, topic.keywords, ...topic.steps, topic.note ?? ''].join(' ')).includes(term))
    : topic.category === category);
  if (searching) {
    const rank = (topic: HelpTopic) => terms.reduce((sum, term) => sum + (normalize(topic.title).includes(term) ? 0 : normalize(topic.summary).includes(term) ? 1 : normalize(topic.keywords).includes(term) ? 2 : 3), 0);
    topics.sort((a, b) => rank(a) - rank(b));
  }
  const current = helpCategories.find(item => item.id === category)!;
  const returnLabel = gameActive ? '게임 화면으로 돌아가기' : '연습으로 돌아가기';
  function selectCategory(next: HelpCategory) {
    setCategory(next); setQuery(''); root.current?.closest('dialog')?.scrollTo({ top: 0 });
  }
  function topicCard(topic: HelpTopic) {
    const action = topic.action, reason = action ? unavailable[action.destination] : undefined;
    return <details className="help-topic-card" key={`${searching ? 'search' : category}-${topic.id}`} open={searching ? true : undefined}>
      <summary><span><strong>{topic.title}</strong><small>{topic.summary}</small></span><ChevronDown size={18} aria-hidden="true"/></summary>
      <div className="help-topic-body">
        <p className="help-location"><Crosshair size={14} aria-hidden="true"/>{topic.location}</p>
        <ol>{topic.steps.map(step => <li key={step}>{step}</li>)}</ol>
        {topic.note && <p className="help-note"><Lightbulb size={16} aria-hidden="true"/><span>{topic.note}</span></p>}
        {action && <div className="help-feature-action"><button disabled={!!reason} aria-describedby={reason ? `help-reason-${topic.id}` : undefined} onClick={() => onOpenFeature(action.destination)}>{action.label}<ArrowRight size={15} aria-hidden="true"/></button>{reason && <small id={`help-reason-${topic.id}`}>{reason}</small>}</div>}
      </div>
    </details>;
  }
  return <div ref={root} className="guide-content studio-help practice-help">
    <header className="help-intro"><span>CUELINE GUIDE</span><h3>보고, 한 번 치고, 익혀보세요.</h3><p>처음 치는 방법부터 숨은 조작까지. 궁금한 기능을 골라보세요.</p></header>
    <div className="help-search"><Search size={18} aria-hidden="true"/><label className="sr-only" htmlFor="help-search">사용법 검색</label><input ref={search} id="help-search" type="search" placeholder="기능 찾기 · 당점, 추천, 저장…" value={query} onChange={event => setQuery(event.target.value)}/>{query && <button aria-label="검색어 지우기" onClick={() => { setQuery(''); search.current?.focus(); }}><X size={17}/></button>}</div>
    <nav className="help-navigation" aria-label="사용법 주제">{helpCategories.map(item => {
      const Icon = categoryIcons[item.id];
      return <button key={item.id} aria-pressed={!searching && item.id === category} onClick={() => selectCategory(item.id)}><Icon size={17} aria-hidden="true"/><span>{item.title}</span></button>;
    })}</nav>
    {gameActive && <p className="help-game-notice"><Trophy size={16} aria-hidden="true"/>지금은 게임 중이에요. 공 배치·내 공·테이블 설정은 고정되고, 다음 샷은 모든 공이 멈춘 뒤 진행해요.</p>}
    {searching ? <div className="help-section-heading"><h3>검색 결과</h3><span role="status">{topics.length}개 기능</span></div>
      : category !== 'start' && <div className="help-section-heading"><div><h3>{current.title}</h3><p>{current.description}</p></div><span>{topics.length}개 기능</span></div>}
    {!searching && category === 'start' ? <>
      <section className="help-quick-start" aria-label="첫 샷 3단계">
        <div className="help-start-heading"><span>{gameActive ? '게임은 이렇게 이어가요' : '첫 샷, 이렇게 해보세요'}</span><small>{gameActive ? '점수판에서 차례와 진행 상황 확인' : '중앙 당점 · 중간 힘으로 시작하기'}</small></div>
        <TablePreview gameActive={gameActive}/>
        <ol>{[
          gameActive ? ['내 공 확인하기', '게임에서 정해진 흰 공 또는 노란 공으로 쳐요. 대전에서는 점수판에서 내 차례를 확인해요.'] : ['내 공 고르기', '흰 공이나 노란 공을 짧게 눌러요.'],
          ['방향·힘 맞추기', '큐대를 돌려 조준하고, 금색 끝을 뒤로 당겨 힘을 키워요.'],
          ['짧게 눌러 치기', gameActive ? '큐 근처의 원형 치기 버튼을 눌러요. 모든 공이 멈추면 다음 샷 버튼으로 진행해요.' : '큐 근처의 원형 치기 버튼을 눌러요. 원위치로 같은 샷을 다시 연습해요.'],
        ].map(([title, description], i) => <li key={title}><span>{i + 1}</span><div><strong>{title}</strong><p>{description}</p></div></li>)}</ol>
        <button className="help-start-button" onClick={onClose}>{gameActive ? returnLabel : '연습 화면으로 돌아가기'}<ArrowRight size={16} aria-hidden="true"/></button>
      </section>
      {!gameActive && <GestureGuide/>}
      <section className="help-discover" aria-label="다른 기능 알아보기"><h4>다음에는 무엇을 해볼까요?</h4><div>{helpCategories.filter(item => item.id !== 'start').map(item => {
        const Icon = categoryIcons[item.id];
        return <button key={item.id} onClick={() => selectCategory(item.id)}><Icon size={22} aria-hidden="true"/><span><strong>{item.title}</strong><small>{item.description}</small></span><ArrowRight size={16} aria-hidden="true"/></button>;
      })}</div></section>
      <BilliardBasics/>
    </> : <>
      {!searching && category === 'controls' && <GestureGuide/>}
      <div className="help-topic-list">{topics.map(topicCard)}</div>
      {!topics.length && <div className="help-no-results"><Search size={26} aria-hidden="true"/><h4>맞는 사용법을 찾지 못했어요.</h4><p>‘당점’, ‘힘’, ‘저장’처럼 짧은 단어로 찾아보세요.</p><button onClick={() => { setQuery(''); search.current?.focus(); }}>검색어 지우기</button></div>}
      {!searching && category === 'learn' && <p className="help-bottom-note"><BookOpen size={16} aria-hidden="true"/>추천 설명을 읽고 한 번 친 뒤, 원위치에서 당점이나 힘 하나만 바꾸며 비교해보세요.</p>}
      {!searching && category === 'tools' && <p className="help-bottom-note"><Bookmark size={16} aria-hidden="true"/>배치와 완료한 혼자 도전 기록은 이 브라우저에 저장돼요. 진행 중인 게임은 저장되지 않아요.</p>}
      <button className="help-return" onClick={onClose}>{returnLabel}<ArrowRight size={16} aria-hidden="true"/></button>
    </>}
  </div>;
}
