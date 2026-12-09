import { ChevronDown, Hand, Maximize2, MousePointer2, Move, PanelBottomClose, Volume2, type LucideIcon } from 'lucide-react';
import BilliardBasics from './BilliardBasics';

type HelpItem = { label: string; description: string; icon?: LucideIcon };
const topics: { title: string; items: HelpItem[] }[] = [
  {
    title: '방향·당점·힘은 어떻게 조절하나요?',
    items: [
      { label: '조준 방향', description: '큐대 중간이나 앞쪽 동그란 조준점을 끌어 방향을 바꿔요. 당구대 위 패널의 ‘방향’을 좌우로 끌어도 돼요.' },
      { label: '당점 · 큐로 칠 위치', description: '내 공을 길게 누른 채 움직이거나 하단의 확대된 공을 눌러 정해요. 위는 앞으로, 아래는 뒤로 도는 회전이고 왼쪽·오른쪽은 옆회전이에요.' },
      { label: '힘', description: '큐대의 금색 끝을 뒤로 당기거나 패널의 힘 슬라이더를 움직여요. 숫자가 클수록 강하게 쳐요.' },
      { label: '타구점 · 처음 닿을 곳', description: '내 공이 처음 맞힐 공과 얼마나 겹치는지 보여줘요. 앞에 공이 없으면 벽의 어느 지점에 닿을지 보여줘요. 조준·당점을 움직이는 동안에도 갱신돼요.' },
      { label: '스트로크', description: '‘끊기 ↔ 밀기’로 큐를 내미는 동작을 바꿔요. 공의 회전은 당점으로 정해요. 이 연습실에서는 당점과 힘이 같으면 스트로크만 바꿔도 공의 길은 같아요.' },
      { label: '미세조정', description: '하단의 ± 버튼이나 숫자 입력을 사용해요. 조준은 0.1도, 힘과 스트로크는 1씩 조절돼요.' },
      { label: '패널 접기·펼치기', description: '샷 패널 오른쪽 화살표를 누르면 치기 버튼과 작은 펼치기 화살표만 남아요. 펼치기 화살표를 누르면 방향·힘·스트로크가 다시 보여요.' },
    ],
  },
  {
    title: '추천 길은 어떻게 사용하나요?',
    items: [
      { label: '설명 먼저 읽기', description: '상단 ‘추천 길’을 열고 카드를 누르면 설명이 펼쳐져요. 카드를 누르기만 해서는 조준이 바뀌지 않아요.' },
      { label: '이 길로 조준', description: '설명을 읽은 뒤 ‘이 길로 조준’을 눌러요. 추천하는 방향·당점·힘이 함께 설정돼요. 설정을 확인한 다음 직접 ‘치기’를 누르세요.' },
      { label: '선택 해제', description: '추천 길의 선택 표시를 지워요. 지금 맞춰 둔 방향·당점·힘은 유지돼요.' },
    ],
  },
  {
    title: '친 다음에는 무엇을 할 수 있나요?',
    items: [
      { label: '재생 조절', description: '일시정지·재생 버튼으로 움직임을 멈추거나 이어 봐요. 재생 막대를 움직이면 원하는 시점으로 이동해요. 1×는 실제 시간대로 보는 속도예요.' },
      { label: '샷 정보', description: '쿠션에 닿은 횟수와 맞힌 목적구 수를 보여줘요. ‘접촉 기록’을 누르면 최근에 맞힌 공과 쿠션의 순서를 볼 수 있어요.' },
      { label: '이어서 치기', description: '지금 보이는 공 위치에서 멈추고 다음 샷을 준비해요.' },
      { label: '원위치', description: '방금 샷을 시작했던 공 배치로 돌아가요.' },
      { label: '당구대만 보기에서도', description: '작은 재생·이어서 치기·원위치 버튼을 사용할 수 있어요. 자세한 샷 정보는 당구대 전용 보기를 닫으면 다시 보여요.' },
    ],
  },
  {
    title: '화면·소리·공 배치를 바꾸고 싶어요',
    items: [
      { label: '자동·가로·세로', description: '첫째 줄에서 당구대 방향을 골라요. ‘자동’은 화면의 남은 공간에 맞추고, ‘가로·세로’는 선택한 방향을 유지해요. 공 배치와 샷 설정은 바뀌지 않아요.' },
      { label: '전체 화면', icon: Maximize2, description: '첫째 줄의 모서리가 벌어진 아이콘이에요. 헤더와 하단 컨트롤러까지 포함해 전체 화면으로 봐요. 브라우저가 전체 화면을 지원할 때 사용할 수 있어요.' },
      { label: '당구대만 보기', icon: PanelBottomClose, description: '둘째 줄의 아래 패널을 접는 아이콘이에요. 헤더와 하단 컨트롤러를 숨겨 당구대를 크게 봐요. 우측 상단의 되돌리기 아이콘이나 Esc 키로 나와요.' },
      { label: '소리', icon: Volume2, description: '첫째 줄의 스피커를 눌러 큐 타격·공 충돌·구르는 소리를 켜거나 꺼요.' },
      { label: '궤적·배치', description: '둘째 줄에서 궤적을 켜고 끄거나, 공 배치 이동을 실행 취소할 수 있어요. 배치 초기화는 기본 연습 배치를 다시 불러와요.' },
      { label: '저장·불러오기·공유', description: '첫째 줄의 점 세 개 ‘더보기’에서 찾아요. 배치 저장은 현재 브라우저에 공 위치를 저장해요. 공유는 공 배치가 담긴 링크를 복사해요.' },
    ],
  },
  {
    title: 'PC에서 키보드로도 조작할 수 있나요?',
    items: [
      { label: '공 선택·이동', description: 'Tab으로 공에 초점을 맞춘 뒤 방향키로 옮겨요. 흰 공이나 노란 공에서 Enter 또는 스페이스를 누르면 내 공으로 선택돼요.' },
      { label: '큐 방향', description: '큐대나 조준 핸들에 초점을 맞춘 뒤 좌우 방향키로 1도씩 조절해요. Shift와 함께 누르면 0.1도씩 바뀌어요.' },
      { label: '당점', description: '하단의 당점 화면에 초점을 맞춘 뒤 방향키로 조절해요. Home을 누르면 중앙 당점으로 돌아와요.' },
    ],
  },
];
const gestures = [
  { icon: MousePointer2, label: '짧게 누르기', description: '흰 공·노란 공을 내 공으로 선택' },
  { icon: Move, label: '바로 끌기', description: '공 위치 옮기기' },
  { icon: Hand, label: '내 공을 길게 누르고 움직이기', description: '확대된 공을 보며 당점 조절 · 손을 놓으면 완료' },
];

export default function PracticeHelp({ onClose }: { onClose: () => void }) {
  return <div className="guide-content studio-help usage-guide">
    <p className="usage-intro">처음에는 이 순서대로 한 번 쳐보세요.</p>
    <ol className="usage-start">
      <li><span>1</span><div><strong>내 공을 고르세요</strong><p>당구대의 흰 공이나 노란 공을 짧게 눌러요.</p></div></li>
      <li><span>2</span><div><strong>방향과 힘을 맞추세요</strong><p>큐대를 끌거나 당구대 위 조절 패널을 사용해요.</p></div></li>
      <li><span>3</span><div><strong>‘치기’를 누르세요</strong><p>다시 해보려면 ‘원위치’, 다음 샷은 ‘이어서 치기’예요.</p></div></li>
    </ol>
    <section className="usage-gesture-section" aria-label="당구대에서 직접 조작하기">
      <h3>누르는 방식에 따라 달라요</h3>
      <dl className="usage-gestures">{gestures.map(({ icon: Icon, label, description }) => <div key={label}><dt><Icon size={18} aria-hidden="true"/>{label}</dt><dd>{description}</dd></div>)}</dl>
    </section>
    <div className="usage-topics">{topics.map(topic => <details className="usage-topic" key={topic.title}>
      <summary>{topic.title}<ChevronDown size={16} aria-hidden="true"/></summary>
      <dl>{topic.items.map(({ label, description, icon: Icon }) => <div key={label}><dt>{Icon && <Icon size={15} aria-hidden="true"/>}{label}</dt><dd>{description}</dd></div>)}</dl>
    </details>)}</div>
    <section className="usage-rules"><h3>3구·4구는 어떻게 다른가요?</h3><p><b>3구:</b> 내 공으로 다른 공 두 개를 맞혀요. 두 번째 공에 닿기 전에 쿠션에 총 세 번 이상 닿아야 해요.</p><p><b>4구:</b> 내 공으로 빨간 공 두 개를 맞혀요. 내 공으로 고르지 않은 흰 공 또는 노란 공은 상대 공이니 피하세요.</p></section>
    <BilliardBasics/>
    <details className="help-more"><summary>계산 방식과 연습 범위</summary><p>공의 회전·마찰·충돌을 계산하지만 실제 당구대와 완전히 같지는 않아요. 큐를 세워 치는 마세, 점프, 큐 끝이 미끄러지는 미스큐는 계산하지 않아요. 테이블 상태는 더보기의 ‘샷 · 테이블 설정’에서 조절해요.</p><a href={`${import.meta.env.BASE_URL}licenses/pooltool-Apache-2.0.txt`} target="_blank" rel="noreferrer">물리 계산 참고 구현 · pooltool 라이선스</a></details>
    <button className="usage-return" onClick={onClose}>연습으로 돌아가기</button>
  </div>;
}
