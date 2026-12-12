import { kissLabel } from './kisses';
import type { RecommendedShot } from './recommendations';
import { recommendationLesson } from './routeLesson';
import { beginnerRouteSteps, cueTipName, overlapDescription } from './billiardLanguage';
export default function RecommendationLesson({ shot, onTheory }: { shot: RecommendedShot; onTheory: () => void }) {
  const lesson = recommendationLesson(shot), steps = beginnerRouteSteps(shot);
  return <div className="recommendation-lesson"><h3>이 길은 이렇게 쳐보세요</h3>
    <details className="recommendation-system-details recommendation-kisses"><summary>{kissLabel(shot.kiss.kind)} · 충돌 확인</summary>
      {shot.kiss.kind === 'none' ? <p>시뮬레이션이 끝날 때까지 수구의 목적구 재접촉이나 목적구끼리의 충돌이 없어요.</p> : <>
        {[{ title: '득점 전 키스', events: shot.kiss.beforeScore }, { title: '득점 후 키스', events: shot.kiss.afterScore }].filter(group => group.events.length).map(group => <section key={group.title}><h4>{group.title}</h4><ul>{group.events.map((event, index) => <li key={index}>{event.time.toFixed(2)}초 · {event.labels.join(' ↔ ')}</li>)}</ul></section>)}
        {shot.kiss.kind === 'after-score' && <p>득점까지는 키스가 없고, 득점한 뒤 공이 다시 부딪혀요.</p>}
      </>}
      <p className="beginner-note">수구가 각 목적구에 처음 닿는 접촉은 정상 타격으로 봐요. 키스는 수구의 재접촉과 목적구끼리의 충돌을 구분한 것으로, 이 길은 키스까지 계산해 득점을 확인했어요.</p>
    </details>
    <ol className="beginner-shot-steps">
      <li><strong>1. 내 공이 움직일 순서를 보세요</strong><p>먼저 맞힐 곳은 <b>{steps[0]?.kind === 'ball' ? steps[0].label : '테두리 벽'}</b>입니다. 아래 순서대로 공과 벽을 거쳐 두 번째 공에 닿는 길이에요.</p><ol className="beginner-contact-order" aria-label="추천 길 접촉 순서">{steps.map(step => <li key={step.number} className={step.kind}><b>{step.number}</b>{step.label}</li>)}</ol><p className="beginner-note">당구대에 표시된 경로의 같은 번호를 따라가며 확인하세요.</p></li>
      <li><strong>2. 내 공의 칠 위치와 힘을 확인하세요</strong><p>큐로 칠 곳은 <b>{cueTipName(shot.settings.tipX, shot.settings.tipY)}</b>, 힘은 <b>100 중 {shot.settings.power}</b>예요. 타구점 화면에서는 {overlapDescription(shot.actualThickness)} 맞힐 예정이에요. 예상 겹침은 <b>{Math.round(shot.actualThickness * 100)}%</b>예요.</p></li>
      <li><strong>3. 설정을 적용하고 움직임을 보세요</strong><p>카드 오른쪽 <b>‘조준’</b>을 누르면 방향·당점·힘이 함께 설정돼요. 당구대 위 <b>‘치기’</b>를 눌러 보세요. 한 번 본 뒤에는 힘이나 칠 위치를 하나씩 바꿔 비교해 보세요.</p></li>
    </ol>
    <details className="recommendation-stroke-details"><summary>위·아래를 치는 것과 길게 미는 동작은 어떻게 다른가요?</summary><p>당점은 <b>내 공의 어디를 치는지</b>, 스트로크는 <b>큐를 어떻게 움직이는지</b>예요. 공의 위쪽을 치면 앞으로 구르는 회전, 아래쪽을 치면 뒤로 도는 회전을 줘요. 다른 공을 맞힌 뒤 얼마나 밀리거나 끌리는지는 힘과 이동 거리에도 달려 있어요.</p><p>이 연습실의 스트로크 슬라이더는 큐를 뒤로 빼고 앞으로 보내는 동작을 바꿔요. 당점과 힘이 같으면 스트로크만 바꿔도 공의 경로는 같아요.</p></details>
    <details className="recommendation-system-details"><summary>조준한 두께와 예상 겹침은 왜 다른가요?</summary><p>큐 방향만으로 겨냥한 겹침은 {Math.round(shot.settings.thickness * 100)}%, 회전과 움직임을 계산한 첫 접촉의 겹침은 {Math.round(shot.actualThickness * 100)}%예요. 공의 옆쪽을 치면 처음 나가는 방향이 큐 방향에서 조금 벗어날 수 있어요. 이 추천은 그 효과도 계산했으므로, 처음에는 추천 설정 그대로 쳐보세요.</p></details>
    <details className="recommendation-system-details"><summary>더 알아보기: 벽의 눈금과 길 계산법</summary><h3>{lesson.title}</h3><p>당구대 테두리의 점과 숫자는 벽의 어느 지점을 겨냥할지 찾는 표시예요. 아래 숫자는 공의 진행선을 테두리 바깥의 눈금까지 늘려 읽은 값이에요. 공이 실제 벽에 닿는 곳과는 조금 달라요.</p>
      {!!lesson.readings.length && <div className="recommendation-rail-readings">{lesson.readings.map((r, i) => <span key={i}>{r.label}<b>{r.number}</b></span>)}</div>}
      <p>일반 눈금은 긴 변이 0–80, 짧은 변이 0–40이에요. ‘파이브 앤드 하프’라는 길 계산법은 별도의 번호표를 써요. 두 번호표를 섞어 계산하면 안 돼요.</p>
      <p>이 계산법에서 D는 출발 방향을 뒤로 연장해 읽는 숫자, F는 첫 번째 벽을 겨냥하는 숫자, T는 세 번째 벽의 도착 숫자예요. 같은 번호표에서 <b>F = D − T</b>로 겨냥할 곳을 찾아요.</p>
      {lesson.numbers ? <><div className="recommendation-system-formula">출발 D {lesson.numbers.departure.toFixed(1)} − 기준 도착 T ({lesson.numbers.reference.toFixed(1)}) = 첫 조준 F {lesson.numbers.first.toFixed(1)}</div><p>같은 번호표로 읽은 이번 계산의 세 번째 벽 도착값은 {lesson.numbers.third.toFixed(1)}예요. 회전과 속도가 기준 조건과 다르면 공식의 도착값과 차이가 생길 수 있어요.</p></> : <p>{lesson.cornerPattern ? '이번 길은 이 번호표로 읽을 수 있는 범위를 벗어나요. 숫자 공식보다 당구대의 접촉 순서를 먼저 살펴보세요.' : '이번 길은 이 계산법의 기본 경로와 달라요. 먼저 공과 벽을 맞는 순서를 익혀보세요.'}</p>}
      <button className="recommendation-theory-link" onClick={onTheory}>그림으로 길의 원리 배우기 →</button>
    </details>
  </div>;
}
