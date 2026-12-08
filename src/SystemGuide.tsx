import { useState } from 'react';
import { ArrowRight, BookOpen, Check, ChevronRight, Lightbulb, RotateCcw } from 'lucide-react';
import SystemTableLesson from './SystemTableLesson';
import { mirrorBounce } from './systems';

export default function SystemGuide({ onPractice }: { onPractice: (points: { x: number; y: number }[], tipX: number) => void }) {
  const [lesson, setLesson] = useState<'five' | 'mirror'>('mirror');
  const [departure, setDeparture] = useState(50);
  const [arrival, setArrival] = useState(20);
  const [answer, setAnswer] = useState<number | null>(null);
  const [targetX, setTargetX] = useState(75);
  const [targetY, setTargetY] = useState(40);
  function selectLesson(next: 'five' | 'mirror') {
    setLesson(next);
    document.getElementById('system-lesson')?.closest('dialog')?.scrollTo({ top: 0 });
  }
  const source = { x: .25, y: .3 };
  const target = { x: targetX / 100, y: targetY / 100 };
  const bounce = mirrorBounce(source, target);
  const sx = 50 + source.x * 500, sy = 45 + source.y * 250;
  const tx = 50 + target.x * 500, ty = 45 + target.y * 250;
  const bx = 50 + bounce.x * 500, my = 45 + bounce.mirrorY * 250;
  return <div className="systems-guide">
    <p className="system-intro">먼저 공이 벽에 튕기는 길을 그림으로 익혀보세요. 익숙해지면 벽을 세 번 거치는 길의 숫자 계산도 살펴볼 수 있어요.</p>
    <div className="system-tabs" role="tablist" aria-label="시스템 수업 선택" onKeyDown={event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 'mirror' : event.key === 'End' ? 'five' : lesson === 'five' ? 'mirror' : 'five';
      selectLesson(next);
      document.getElementById(`${next}-tab`)?.focus();
    }}>
      <button role="tab" id="mirror-tab" aria-controls="system-lesson" aria-selected={lesson === 'mirror'} tabIndex={lesson === 'mirror' ? 0 : -1} onClick={() => selectLesson('mirror')}>01 <span>벽에 튕기는 길</span><small>기초 · 옆회전 없이 치기</small></button>
      <button role="tab" id="five-tab" aria-controls="system-lesson" aria-selected={lesson === 'five'} tabIndex={lesson === 'five' ? 0 : -1} onClick={() => selectLesson('five')}>02 <span>벽 세 번 거치는 길</span><small>응용 · 파이브 앤드 하프</small></button>
    </div>
    <div id="system-lesson" role="tabpanel" aria-labelledby={lesson === 'five' ? 'five-tab' : 'mirror-tab'}>
      {lesson === 'five' ? <>
        <SystemTableLesson departure={departure} arrival={arrival} setDeparture={setDeparture} setArrival={setArrival} onPractice={onPractice}/>
        <details className="classroom-theory"><summary>숫자와 전문 용어 자세히 보기<ChevronRight size={15}/></summary>
        <h4 className="lesson-subtitle">숫자는 이렇게 읽어요</h4>
        <ol className="system-steps"><li><span>1</span><div><strong>수구의 출발수를 읽기</strong><p>공이 놓인 가로 좌표를 그대로 쓰지 않아요. 조준선을 뒤로 연장해 출발 레일의 시스템 눈금과 만나는 위치를 읽어요. 수구가 테이블 안쪽이면 조준점과 함께 출발수를 다시 확인해야 해요.</p></div></li><li><span>2</span><div><strong>제3쿠션 도착수를 정하기</strong><p>세 번째 쿠션 이후에 공이 어느 쪽으로 나가야 목적구에 닿는지 먼저 생각해요. 목적구 위치를 곧바로 도착수로 쓰면 안 돼요. 제3쿠션 이후의 연장 경로도 별도로 익혀야 해요.</p></div></li><li><span>3</span><div><strong>빼고, 제1쿠션 눈금으로 조준하기</strong><p>출발수 − 도착수 = 조준수. 출발 레일과 조준 레일, 도착 레일은 번호를 읽는 체계가 달라요. 같은 다이아몬드 위치라도 같은 숫자라고 생각하면 안 돼요.</p></div></li></ol>
        <div className="system-scale-note"><BookOpen size={19}/><div><strong>연습 테이블의 0~80 눈금과는 달라요.</strong><p>메인 화면의 숫자는 균등한 위치 좌표예요. 파이브 앤드 하프 전용 번호가 아니므로 그대로 빼거나, 계산 결과를 현재 경로에 적용하지 마세요. 수업 당구대의 D·F·T 번호표로 계산하세요. 메인 연습실의 배치와는 별도로 진행하는 기준선 수업이에요.</p></div></div>
        <div className="system-conditions"><h4>당점과 강약도 공식의 일부예요</h4><p>이 시스템은 일정한 <strong>진행 방향의 순회전</strong>과 스트로크를 기준으로 보정해 사용해요. 무회전 반사 공식과는 달라요. 입사 방향에 따라 좌우 회전이 바뀌므로 ‘항상 오른쪽 몇 시’로 고정할 수 없어요.</p><p>정확한 팁 수와 큐 속도는 사용하는 기준과 테이블에 맞춰 반복해서 교정하세요. 수구가 직접 제1쿠션으로 가는 기준선을, 목적구 충돌 이후 경로에 쓰려면 충돌 후 방향·회전까지 따로 고려해야 해요.</p></div>
        </details>
        <div className="system-quiz"><div><span className="eyebrow">QUICK CHECK</span><h4>출발수 50, 도착수 20이면 조준수는?</h4></div><div className="quiz-answers">{[20, 30, 40].map(value => <button key={value} aria-pressed={answer === value} className={answer === value ? value === 30 ? 'correct' : 'incorrect' : ''} onClick={() => setAnswer(value)}>{value}{answer === value && value === 30 && <Check size={14}/>}</button>)}</div>{answer !== null && <p role="status">{answer === 30 ? '맞았어요! 50 − 20 = 30. 제1쿠션의 시스템 30을 겨냥하는 계산이에요.' : '출발수에서 제3쿠션 도착수를 빼보세요. 50 − 20 = 30이에요.'}</p>}</div>
        <a className="system-source" href="https://drdavepoolinfo.com/faq/bank-kick/corner-5/" target="_blank" rel="noreferrer">Corner-5 원리와 변형 참고 자료 (영문) <ArrowRight size={13}/></a><p className="system-source-note">위 자료의 포켓 테이블 예시는 캐롬과 눈금·보정 기준이 다를 수 있어요. 사용하는 시스템의 번호표와 기준 타격을 한 세트로 익히세요.</p>
      </> : <>
        <div className="system-lesson-heading"><span className="eyebrow">기초 · 벽을 한 번 맞히는 길</span><h3>벽의 어디를 맞혀야 목표로 갈까요?</h3><p>내 공에 옆회전을 주지 않고 벽을 한 번 거쳐 목표로 보내는 기본 그림이에요. 목표 위치를 옮기면서, 벽의 어느 지점을 겨냥해야 할지 살펴보세요.</p></div>
        <div className="mirror-diagram"><svg viewBox="0 0 600 560" role="img" aria-label="아래 쿠션을 기준으로 목표점을 대칭 이동하고 수구와 연결한 반사 경로"><defs><marker id="mirrorArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M1 1L8 5L1 9" fill="none" stroke="#e9edbd" strokeWidth="1.5"/></marker></defs><rect x="40" y="35" width="520" height="270" rx="8" fill="#264f3e"/><rect x="50" y="45" width="500" height="250" fill="#34745b"/><rect x="50" y="305" width="500" height="240" fill="#e9efdf" stroke="#c7d5b7" strokeDasharray="5 5"/><text x="65" y="68" fontSize="10" fill="#b0c7a0">실제 테이블</text><text x="65" y="330" fontSize="10" fill="#8d9e7b">아래로 뒤집어 생각한 테이블</text><path d={`M${tx} ${ty}V${my}`} stroke="#9fb48a" strokeDasharray="4 5"/><path d={`M${sx} ${sy}L${tx} ${my}`} stroke="#99ac7d" strokeWidth="2" strokeDasharray="5 5"/><path d={`M${sx} ${sy}L${bx} 295L${tx} ${ty}`} fill="none" stroke="#e9edbd" strokeWidth="2.5" markerEnd="url(#mirrorArrow)"/><circle cx={sx} cy={sy} r="8" fill="#fffced"/><text x={sx + 14} y={sy - 10} fontSize="12" fill="#f0f1d4">수구</text><circle cx={tx} cy={ty} r="8" fill="#ed8070"/><text x={tx + 14} y={ty - 10} fontSize="12" fill="#f0f1d4">목표점</text><circle cx={tx} cy={my} r="8" fill="#ed8070" fillOpacity=".22" stroke="#c88c73" strokeDasharray="3 3"/><text x={tx + 13} y={my + 4} fontSize="11" fill="#8b987b">대칭 목표점</text><circle cx={bx} cy="295" r="7" fill="#d9e5ba" stroke="#315d44" strokeWidth="2"/><text x={bx} y="282" textAnchor="middle" fontSize="10" fill="#e6edc9">쿠션 {Math.round(bounce.x * 100)}%</text></svg><small>길을 이해하기 위한 단순한 그림이에요. 실제 공의 크기와 회전은 뺐어요. 공을 맞히는 정확한 위치는 연습 화면에서 확인하세요.</small></div>
        <div className="system-controls"><label htmlFor="mirror-x"><span>목표점 가로 위치 <b>{targetX}%</b></span><input id="mirror-x" type="range" min="20" max="85" step="1" value={targetX} onChange={e => setTargetX(Number(e.target.value))}/></label><label htmlFor="mirror-y"><span>목표점 세로 위치 <b>{targetY}%</b></span><input id="mirror-y" type="range" min="20" max="80" step="1" value={targetY} onChange={e => setTargetY(Number(e.target.value))}/></label></div>
        <div className="mirror-formula"><span>쿠션의 왼쪽 끝에서</span><strong>{(bounce.x * 100).toFixed(1)}<small>%</small></strong><p>내 공 → 벽의 이 지점 → 목표점</p></div>
        <ol className="system-steps"><li><span>1</span><div><strong>목표점을 벽 너머에 똑같이 옮겨보세요</strong><p>쿠션까지의 거리만큼 반대쪽에 가상의 목표점을 찍어요.</p></div></li><li><span>2</span><div><strong>내 공에서 옮긴 목표점까지 선을 그어보세요</strong><p>이 직선이 쿠션과 만나는 곳이 이상적인 반사 지점이에요. 이 단순한 그림에서는 벽으로 들어가는 각도와 튕겨 나오는 각도가 같아요.</p></div></li><li><span>3</span><div><strong>실제로 칠 때는 공 크기와 회전도 살펴보세요</strong><p>목적구를 맞힐 때는 두 공이 접촉하는 수구 중심 위치를 목표로 잡아야 해요. 현실의 쿠션은 공 중심이 반지름만큼 안쪽에서 반사하고, 옆회전·속도에 따라 출사각도 바뀌어요.</p></div></li></ol>
        <details className="system-math"><summary>더 알아보기: 그림의 계산식<ChevronRight size={14}/></summary><p>가로·세로를 각각 0~1로 놓고 아래 쿠션을 y=1로 잡아요. 수구를 (xₛ, yₛ), 목표점을 (xₜ, yₜ)라고 하면:</p><code>대칭 목표점 = (xₜ, 2 − yₜ)<br/>t = (1 − yₛ) / (2 − yₜ − yₛ)<br/>쿠션 위치 x = xₛ + (xₜ − xₛ) × t</code><p>수구 (0.25, 0.30), 목표점 ({target.x.toFixed(2)}, {target.y.toFixed(2)}) → 쿠션 x={bounce.x.toFixed(3)}.</p></details>
        <div className="system-scale-note"><Lightbulb size={19}/><div><strong>처음에는 공의 좌우 가운데를 겨냥해보세요.</strong><p>공의 왼쪽이나 오른쪽을 치면 벽에서 나가는 방향이 달라질 수 있어요. 이 그림은 시스템의 기본 개념을 설명하며 메인 테이블의 공을 바꾸지는 않아요.</p></div></div>
      </>}
    </div>
    <button className="system-reset" onClick={() => { setDeparture(50); setArrival(20); setAnswer(null); setTargetX(75); setTargetY(40); }}><RotateCcw size={13}/>예제 처음으로</button>
  </div>;
}
