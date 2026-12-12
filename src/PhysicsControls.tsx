import { ChevronRight, RotateCcw } from 'lucide-react';
import { defaultPhysics, physicsParams, type PhysicsParams } from './physics';
const controls: { key: keyof PhysicsParams; label: string; min: number; max: number; step: number; digits: number; unit?: string; hint: string }[] = [
  { key: 'rollingFriction', label: '굴러가는 공이 멈추는 정도', hint: '낮출수록 더 오래 굴러가요. · 구름 저항', min: .004, max: .035, step: .001, digits: 3 },
  { key: 'slidingFriction', label: '공의 미끄러짐을 잡는 정도', hint: '클수록 미끄러짐에서 구름으로 더 빨리 바뀌어요. · 미끄럼 마찰', min: .08, max: .4, step: .01, digits: 2 },
  { key: 'cushionRestitution', label: '벽에서 튕겨 나오는 힘', hint: '클수록 벽에 맞은 뒤 속도가 더 많이 남아요. · 쿠션 반발계수', min: .6, max: .95, step: .01, digits: 2 },
  { key: 'cushionFriction', label: '벽과 공이 맞닿을 때의 마찰', hint: '회전하는 공이 벽에서 튕기는 방향과 속도에 영향을 줘요.', min: 0, max: .35, step: .01, digits: 2 },
  { key: 'spinDeceleration', label: '옆회전이 줄어드는 빠르기', hint: '클수록 옆회전이 더 빨리 줄어요.', min: 3, max: 25, step: .5, digits: 1, unit: 'rad/s²' },
  { key: 'cueEndMass', label: '큐 끝부분의 특성', hint: '옆당점으로 칠 때 공의 시작 방향이 얼마나 빗나가는지에 영향을 줘요.', min: 0, max: .02, step: .001, digits: 3, unit: 'kg' },
];
export default function PhysicsControls({ value, onChange }: { value?: PhysicsParams; onChange: (value: PhysicsParams) => void }) {
  const params = physicsParams(value);
  const standard = (Object.keys(defaultPhysics) as (keyof PhysicsParams)[]).every(key => Math.abs(params[key] - defaultPhysics[key]) < 1e-9);
  return <details className="physics-controls" open><summary><span>테이블 기준 · {standard ? '잘 관리됨 · 빠른 천' : '사용자 조정'}</span><ChevronRight size={14}/></summary><p>기본은 공이 잘 구르는 빠른 천을 가정해요. 더 오래 굴리려면 구름 저항을 낮추고, 빨리 멈추게 하려면 높여 보세요. 실제 구장을 측정한 값은 아니에요.</p>{controls.map(control => <label key={control.key}><span>{control.label}<b>{params[control.key].toFixed(control.digits)} {control.unit}</b></span><small className="physics-control-hint">{control.hint}</small><input aria-label={control.label} type="range" min={control.min} max={control.max} step={control.step} value={params[control.key]} onChange={e => onChange({ ...params, [control.key]: Number(e.target.value) })}/></label>)}<details className="physics-model-info"><summary>계산 방식과 전문 용어 보기</summary><strong>표준 큰 당구대를 기준으로 계산해요</strong><p>테이블 2.84 × 1.42 m, 공 지름 61.5 mm, 무게 210 g을 사용해요.</p><p>미끄럼·구름 전환, 3축 회전, 공 사이의 마찰·회전 전달, Han(2005) 쿠션 모델과 조준 편향을 계산해요. 큐는 수평이고 공 중심은 천 위 평면에 머무는 조건이에요. 점프·마세·미스큐·천의 불균일함은 포함하지 않아요.</p><p>{params.solverHz.toLocaleString()} Hz 적분 + 연속 충돌 시점 탐색. 공 반발계수 {params.ballRestitution}, 쿠션 접촉 높이 {(params.cushionHeightRatio / 2 * 100).toFixed(1)}% 지름.</p></details><button className="physics-reset" onClick={() => onChange({ ...defaultPhysics })}><RotateCcw size={12}/>기본값으로 되돌리기</button><a href="https://ekiefl.github.io/2020/04/24/pooltool-theory/" target="_blank" rel="noreferrer">물리 모델 참고 자료 ↗</a><a href={`${import.meta.env.BASE_URL}licenses/pooltool-Apache-2.0.txt`} target="_blank" rel="noreferrer">pooltool 수식 이식 · Apache-2.0</a></details>;
}
