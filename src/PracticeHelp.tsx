import { ChevronDown, Hand, Maximize2, MousePointer2, Move, PanelBottomClose, Volume2, type LucideIcon } from 'lucide-react';
import BilliardBasics from './BilliardBasics';

type HelpItem = { label: string; description: string; icon?: LucideIcon };
const topics: { title: string; items: HelpItem[] }[] = [
  {
    title: '2인 대전은 어떻게 하나요?',
    items: [
      { label: '같은 기기에서 시작', description: '트로피 아이콘 또는 더보기의 ‘게임 모드’에서 ‘2인 대전’을 선택해요. 플레이어별 이름과 각자의 1~100점 목표 점수, 두 사람에게 공통으로 적용할 도움 사용 여부를 정해요. 플레이어 1은 흰 공으로 먼저 치고, 플레이어 2는 노란 공을 사용해요.' },
      { label: '득점과 차례', description: '득점하면 1점을 얻고 같은 사람이 이어서 쳐요. 실패·파울이면 점수 차감 없이 차례가 끝나요. 모든 공이 멈춘 뒤 ‘차례 넘기기’를 누르면 최종 공 배치를 유지하고 다음 사람의 수구로 바뀌어요. 점수판에서 현재 차례와 각자의 점수/목표 점수를 확인해요.' },
      { label: '승리와 다시 하기', description: '자신의 목표 점수에 먼저 도달하면 즉시 승리하며 후공의 마지막 공격은 없어요. 결과 화면에서 각자의 점수·최고 연속·샷 수를 확인하고 같은 설정으로 다시 시작할 수 있어요. 대전 기록은 혼자 도전 순위에 포함하지 않으며 새로고침·종료 시 저장하지 않아요.' },
    ],
  },
  {
    title: '혼자 도전은 어떻게 하나요?',
    items: [
      { label: '게임 시작', description: '상단 트로피 아이콘이나 더보기의 ‘게임 모드’를 누르고 ‘혼자 도전’을 선택하세요. 5·10·20이닝을 고르거나 1~100이닝을 직접 입력해요. 선택한 3구·4구 종목의 초구에서 시작해요.' },
      { label: '점수와 이닝', description: '득점하면 1점을 얻고 같은 이닝에서 계속 쳐요. 실패나 파울이면 다음 이닝으로 넘어가고, 마지막 이닝에서 실패하면 종료해요. 모든 공이 멈추면 점수를 집계하고 ‘이어서 치기’ 또는 ‘다음 이닝’을 눌러 진행해요.' },
      { label: '도움과 기록', description: '시작 전에 추천 길·궤적 도움 사용 여부를 정해요. 완료한 게임은 종목·이닝 수·도움 사용 여부별로 상위 10개를 이 브라우저에 저장해요. 게임 메뉴에서 점수·완료 일시·최고 연속·샷 수를 보고, 동점일 때는 최근 기록을 먼저 확인해요. 재생을 다시 봐도 점수가 늘지 않아요.' },
      { label: '게임 중 조작', description: '조준·당점·힘·스트로크는 조절할 수 있어요. 공 이동·수구 변경·원위치·재생 위치 탐색·테이블 설정 변경은 잠겨요. 계산 한계가 있는 샷은 집계하지 않고 다시 시도해요.' },
      { label: '다시 시작과 나가기', description: '점수판의 트로피를 누르면 게임 메뉴가 열려요. 같은 설정으로 다시 도전하거나 연습으로 돌아갈 수 있어요. 진행 중인 게임은 새로고침하거나 나가면 저장되지 않아요.' },
    ],
  },
  {
    title: '방향·당점·힘은 어떻게 조절하나요?',
    items: [
      { label: '조준 방향', description: '큐대 중간이나 앞쪽 동그란 조준점을 끌어 방향을 바꿔요. 하단의 조준 미세조정으로 각도를 맞출 수도 있어요.' },
      { label: '치기 버튼으로 조절', description: '큐대 근처의 원형 버튼을 누른 채 좌우로 끌면 조준 방향, 상하로 끌면 힘을 미세하게 바꿔요. 드래그가 시작된 뒤 조준은 약 1px에 0.1도, 힘은 8px에 1씩 조절돼요. 위로 끌면 힘이 커지고 아래로 끌면 줄어요. 처음 끈 방향에 따라 조절 항목이 고정돼요. 드래그 후 손을 떼면 설정만 적용하고, 짧게 눌렀을 때만 쳐요.' },
      { label: '당점 · 큐로 칠 위치', description: '내 공을 길게 누른 채 움직이거나 하단의 확대된 공을 눌러 정해요. 위는 앞으로, 아래는 뒤로 도는 회전이고 왼쪽·오른쪽은 옆회전이에요.' },
      { label: '힘', description: '큐대의 금색 끝을 뒤로 당기거나 하단의 힘 조절을 사용해요. 숫자가 클수록 강하게 쳐요. 75를 넘으면 강타 범위이며, 100은 목적구에 힘을 거의 넘기지 않을 때 네 면을 약 세 바퀴 도는 수준을 기준으로 맞췄어요. 실제 이동 거리는 방향·당점·공 충돌에 따라 달라져요. 치기 버튼 테두리도 힘에 비례해 위에서부터 시계 방향으로 채워져요.' },
      { label: '타구점 · 처음 닿을 곳', description: '내 공이 처음 맞힐 공과 얼마나 겹치는지 보여줘요. 앞에 공이 없으면 벽의 어느 지점에 닿을지 보여줘요. 조준·당점을 움직이는 동안에도 갱신돼요.' },
      { label: '스트로크', description: '큐대 끝의 금색 파워 조절점을 길게 누른 뒤 위로 끌면 밀기, 아래로 끌면 끊기로 조절해요. 손을 놓으면 완료하고, 바로 끌면 기존처럼 힘을 바꿔요. 치기 버튼의 힘 수치 아래에서 현재 스트로크 값을 볼 수 있어요. 하단 스트로크 입력으로도 조절할 수 있어요. 공의 회전은 당점으로 정해요. 이 연습실에서는 당점과 힘이 같으면 스트로크만 바꿔도 공의 길은 같아요.' },
      { label: '미세조정', description: '하단의 ± 버튼이나 숫자 입력을 사용해요. 조준은 0.1도, 힘과 스트로크는 1씩 조절돼요.' },
    ],
  },
  {
    title: '추천 길은 어떻게 사용하나요?',
    items: [
      { label: '당구대만 보기에서도', description: '우측 상단 반짝임 아이콘으로 추천 길을 열어요. 큐를 가리지 않게 넓은 화면에서는 옆쪽, 작은 화면에서는 아래쪽에 열려요. Esc를 누르면 추천 길부터 닫혀요.' },
      { label: '경로 미리보기', description: '상단 ‘추천 길’을 열고 카드를 누르면 당구대에 점선 경로와 접촉 순서 번호가 보여요. 현재 조준은 바뀌지 않아요. 선택한 행의 ‘치는 방법과 접촉 순서’를 열면 자세한 설명을 볼 수 있어요.' },
      { label: '키스 구분', description: '추천 카드에 ‘키스 없음·키스 있음·득점 후 키스’를 표시해요. 수구가 목적구에 다시 닿거나 목적구끼리 부딪히면 키스로 봐요. 카드를 펼쳐 ‘충돌 확인’을 열면 시간과 부딪히는 공을 볼 수 있어요. 키스가 없는 길을 먼저 보여주지만 키스가 있는 길도 실제 득점을 검증해요.' },
      { label: '조준 적용', description: '카드 오른쪽 ‘조준’을 누르면 추천하는 방향·당점·힘이 함께 설정되고 목록이 닫혀요. 당구대의 경로는 실선으로 표시돼요. 설정을 확인한 다음 직접 ‘치기’를 누르세요.' },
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
      { label: '당구대만 보기', icon: PanelBottomClose, description: '둘째 줄의 아래 패널을 접는 아이콘이에요. 헤더와 하단 컨트롤러를 숨겨 당구대를 크게 봐요. 우측 상단의 반투명 눈 아이콘으로 당점·타구점뷰를, 슬라이더 아이콘으로 조준·힘·스트로크 정밀 조절을 따로 켜고 끌 수 있어요. 패널을 여는 아이콘이나 Esc 키로 나와요. 네 모서리 화살표는 전체 화면 버튼이에요.' },
      { label: '소리', icon: Volume2, description: '첫째 줄의 스피커를 눌러 큐 타격·공 충돌·구르는 소리를 켜거나 꺼요.' },
      { label: '궤적·배치', description: '둘째 줄에서 궤적을 켜고 끄거나, 공 배치 이동을 실행 취소할 수 있어요. 배치 초기화는 기본 연습 배치를 다시 불러와요.' },
      { label: '랜덤 배치', description: '교차하는 화살표 아이콘을 누르면 공끼리 겹치지 않는 새로운 배치를 만들어요. 현재 3구·4구 종목과 내 공 색상, 당점·힘은 유지돼요. 일반 보기의 배치 실행 취소로 이전 배치로 돌아갈 수 있어요. 당구대만 보기에서도 사용할 수 있어요.' },
      { label: '저장·불러오기·공유', description: '첫째 줄의 점 세 개 ‘더보기’에서 찾아요. 배치 저장은 현재 브라우저에 공 위치를 저장해요. 공유는 공 배치가 담긴 링크를 복사해요.' },
    ],
  },
  {
    title: 'PC에서 키보드로도 조작할 수 있나요?',
    items: [
      { label: '공 선택·이동', description: 'Tab으로 공에 초점을 맞춘 뒤 방향키로 옮겨요. 흰 공이나 노란 공에서 Enter 또는 스페이스를 누르면 내 공으로 선택돼요.' },
      { label: '큐 방향', description: '큐대나 조준 핸들에 초점을 맞춘 뒤 좌우 방향키로 1도씩 조절해요. Shift와 함께 누르면 0.1도씩 바뀌어요.' },
      { label: '파워 조절점의 스트로크', description: '큐대 끝의 파워 조절점에 초점을 맞춘 뒤 Shift+위·아래 방향키로 스트로크를 1씩 조절해요. 위는 밀기, 아래는 끊기예요.' },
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
      <li><span>3</span><div><strong>‘치기’를 누르세요</strong><p>큐대 근처의 반투명한 원형 버튼이에요. 다시 해보려면 ‘원위치’, 다음 샷은 ‘이어서 치기’예요.</p></div></li>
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
