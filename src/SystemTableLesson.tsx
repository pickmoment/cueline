import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Crosshair, Lightbulb, Pause, Play, RotateCcw } from 'lucide-react';
import { localAimCorrection, systemTableLayout } from './systems';

const stages = ['배치 보기', '시작 숫자 읽기', '첫 벽 겨냥하기', '세 번째 벽 보기', '직접 쳐보기'];
export default function SystemTableLesson({ departure, arrival, setDeparture, setArrival, onPractice }: { departure: number; arrival: number; setDeparture: (n: number) => void; setArrival: (n: number) => void; onPractice: (points: { x: number; y: number }[], tipX: number) => void }) {
  const [stage, setStage] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [measured, setMeasured] = useState('');
  const layout = systemTableLayout(departure, arrival, flipped);
  const px = (x: number) => flipped ? 1000 - x : x;
  const spin = flipped ? '오른쪽 위' : '왼쪽 위';
  useEffect(() => { setPlaying(false); setProgress(0); setMeasured(''); }, [departure, arrival, flipped]);
  useEffect(() => {
    if (!playing) return;
    let previous = 0, value = progress, frame = 0;
    const tick = (now: number) => {
      if (!previous) previous = now;
      value = Math.min(1, value + (now - previous) / 2400); previous = now; setProgress(value);
      if (value >= 1) { setPlaying(false); return; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame);
  }, [playing]);
  const lengths = layout.points.slice(1).map((p, i) => Math.hypot(p.x - layout.points[i].x, p.y - layout.points[i].y));
  let remaining = lengths.reduce((a, b) => a + b, 0) * progress;
  let moving = layout.cue;
  for (let i = 0; i < lengths.length; i++) {
    if (remaining <= lengths[i] || i === lengths.length - 1) { const t = remaining / lengths[i]; moving = { x: layout.points[i].x + (layout.points[i + 1].x - layout.points[i].x) * t, y: layout.points[i].y + (layout.points[i + 1].y - layout.points[i].y) * t }; break; }
    remaining -= lengths[i];
  }
  const info = [
    ['다른 공 없이, 내 공의 길부터 보세요', '먼저 내 공 하나가 긴 벽 → 짧은 벽 → 반대편 긴 벽으로 움직이는 순서를 보세요. 다른 공을 맞히는 단계는 나중에 연습해요.'],
    [`파란 출발수 ${departure}를 찾아보세요`, '내 공에서 겨냥한 선을 뒤로 늘려 파란 눈금과 만나는 곳을 읽어요. 이 숫자를 출발수 D라고 불러요. 분홍 도착 눈금과는 읽는 방법이 달라요.'],
    [`${departure} − ${arrival} = ${layout.aim}, 노란 숫자를 겨냥해요`, '테두리의 작은 점을 향해 겨냥해요. 테두리에서 겨냥한 곳과 공이 실제 벽에 닿는 곳은 조금 다르니 그림을 비교해 보세요.'],
    [`세 번째 쿠션의 분홍 ${arrival}로 돌아오는 길`, '① 긴 벽 → ② 짧은 벽 → ③ 반대편 긴 벽이에요. 도착수 T는 다른 공의 위치가 아니라, 세 번째 벽의 기준 번호예요.'],
    [`이 방향은 ${spin} 순회전으로`, '배치를 좌우로 뒤집으면 칠 위치의 좌우도 바뀌어요. 그림처럼 내 공의 위쪽과 옆쪽을 함께 겨냥하고, 실제 테이블에서 어디로 가는지 확인해 보세요.'],
  ][stage];
  const measuredValid = measured !== '' && Number.isFinite(Number(measured)) && Number(measured) >= 0 && Number(measured) <= 80;
  const corrected = measuredValid ? localAimCorrection(departure, arrival, Number(measured)) : null;
  return <>
    <div className="classroom-heading"><div><span className="eyebrow">응용 · 파이브 앤드 하프</span><h3>숫자를 외우기 전에, 길부터 보세요.</h3><p>파랑은 출발, 노랑은 첫 쿠션, 분홍은 세 번째 쿠션. 한 단계씩 따라가 보세요.</p></div><button className="classroom-flip" onClick={() => setFlipped(f => !f)}><RotateCcw size={14}/>좌우 뒤집기</button></div>
    <div className="classroom-stages" aria-label="수업 단계">{stages.map((name, i) => <button key={name} aria-pressed={stage === i} className={stage === i ? 'active' : ''} onClick={() => { setStage(i); setPlaying(false); setProgress(0); }}><span>{stage > i ? <Check size={11}/> : i + 1}</span>{name}</button>)}</div>
    <div className="classroom-grid">
      <div className="classroom-board-column">
        <div className="classroom-board"><div className="classroom-board-heading"><span>이 계산법에서 쓰는 번호표</span><span>벽을 세 번 거치는 기준 길</span></div>
          <svg viewBox="-110 -125 1220 775" role="img" aria-label={`출발수 ${departure}, 첫 쿠션 조준수 ${layout.aim}, 세 번째 쿠션 도착수 ${arrival}. ${flipped ? '오른쪽' : '왼쪽'} 위 순회전 기준 경로`}>
            <defs><radialGradient id="lesson-felt"><stop stopColor="#3a8065"/><stop offset="1" stopColor="#245b47"/></radialGradient><marker id="lesson-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M1 1L8 5L1 9" fill="none" stroke="#e5ebbc" strokeWidth="1.6"/></marker></defs>
            <rect x="-44" y="-44" width="1088" height="588" rx="15" fill="#2c4436" stroke="#69755f" strokeWidth="2"/><rect x="-11" y="-11" width="1022" height="522" fill="#163f2c"/><rect width="1000" height="500" fill="url(#lesson-felt)"/>
            {Array.from({ length: 7 }, (_, i) => { const x = (i + 1) * 125; return <g key={i}><path d={`M${x} -29l3 4-3 4-3-4zM${x} 521l3 4-3 4-3-4z`} fill="#acbb95"/><text x={px(x)} y="-51" textAnchor="middle" fill="#d9867f" fontSize="18" opacity={stage === 1 ? .45 : 1}>T{(7 - i) * 10}</text><text x={px(x)} y="578" textAnchor="middle" fill="#9d813c" fontSize="18">F{(7 - i) * 10}</text></g>; })}
            {[30, 35, 40, 45, 50].map(d => <text key={d} x={px((50 - d) * 25)} y="-88" textAnchor="middle" fill="#5f9db4" fontSize="18" fontWeight={d === departure ? 700 : 400}>D{d}</text>)}
            {[60, 70, 80].map(d => <g key={d}><text x={px(-77)} y={(d - 50) * 12.5 + 6} textAnchor="middle" fill="#5f9db4" fontSize="18">D{d}</text><path d={`M${px(-29)} ${(d - 50) * 12.5}l4 -3 4 3-4 3z`} fill="#acbb95"/></g>)}
            <text x="500" y="247" textAnchor="middle" fill="#9ec3a6" opacity=".16" fontSize="30" letterSpacing="7">cueline</text><text x="500" y="272" textAnchor="middle" fill="#9ec3a6" opacity=".2" fontSize="10" letterSpacing="3">SYSTEMS CLASSROOM</text>
            {layout.valid && <>
              <path d={`M${layout.departurePoint.x} ${layout.departurePoint.y}L${layout.aimPoint.x} ${layout.aimPoint.y}`} fill="none" stroke="#91c7dc" strokeWidth={stage === 1 ? 3 : 1.5} strokeDasharray="6 6" opacity={stage <= 2 ? .85 : .35}/>
              {layout.points.slice(1).map((p, i) => <path key={i} d={`M${layout.points[i].x} ${layout.points[i].y}L${p.x} ${p.y}`} fill="none" stroke={i === 0 ? '#eed68d' : '#e5ebbc'} strokeWidth={stage === 2 && i === 0 ? 4 : 3} strokeDasharray={i === 0 ? undefined : '9 7'} opacity={stage >= 3 || i === 0 && stage >= 2 ? 1 : .18} markerEnd="url(#lesson-arrow)"/>)}
              <circle cx={layout.departurePoint.x} cy={layout.departurePoint.y} r="18" fill="#add9e9" stroke="#2e6378" strokeWidth="2"/><text x={layout.departurePoint.x} y={layout.departurePoint.y + 5} textAnchor="middle" fill="#2e6378" fontSize="15" fontWeight="700">D</text>
              <circle cx={layout.aimPoint.x} cy={layout.aimPoint.y} r="19" fill="#eed794" stroke="#9f833e" strokeWidth="2"/><text x={layout.aimPoint.x} y={layout.aimPoint.y + 5} textAnchor="middle" fill="#6f591f" fontSize="14" fontWeight="700">{layout.aim}</text>
              {layout.points.slice(1).map((p, i) => <g key={i} opacity={stage >= 3 || i === 0 && stage >= 2 ? 1 : .35}><circle cx={p.x} cy={Math.max(18, Math.min(482, p.y))} r="15" fill={i === 2 ? '#e3aaa0' : '#e2e8bc'} stroke="#264c35" strokeWidth="2"/><text x={p.x} y={Math.max(18, Math.min(482, p.y)) + 5} textAnchor="middle" fontSize="15" fontWeight="700" fill="#315239">{i + 1}</text></g>)}
              <circle cx={layout.cue.x} cy={layout.cue.y} r="13" fill="#fffbea" opacity={progress > 0 ? .2 : 1}/><text x={layout.cue.x} y={layout.cue.y - 25} textAnchor="middle" fill="#f0efd1" fontSize="16">수구</text>
              {progress > 0 && <circle cx={moving.x} cy={moving.y} r="13" fill="#fffbea"/>}
              <circle cx={layout.points[3].x} cy="-30" r="20" fill="none" stroke="#dc8f83" strokeWidth="2"/><text x={layout.points[3].x} y="-27" textAnchor="middle" fill="#f2c7ba" fontSize="14">{arrival}</text>
            </>}
            <text x="500" y="625" textAnchor="middle" fill="#8a9977" fontSize="13">D 출발수 − T 도착수 = F 첫 쿠션 조준수</text>
          </svg>
          {!layout.valid && <div className="classroom-range-note">이 조합은 표시 범위 밖이에요.<br/>조준수 F가 10~60이 되는 숫자로 바꿔보세요.</div>}
          <div className="classroom-board-legend"><span><i style={{ background: '#87b6cc' }}/>출발 D</span><span><i style={{ background: '#d4b569' }}/>첫 조준 F</span><span><i style={{ background: '#cd8d81' }}/>3쿠션 도착 T</span></div>
        </div>
        <div className="classroom-player"><button disabled={!layout.valid} onClick={() => { setStage(3); if (progress >= 1) setProgress(0); setPlaying(p => !p); }}>{playing ? <Pause size={15}/> : <Play size={15}/>} {playing ? '잠시 멈추기' : '내 공의 길 따라가기'}</button><span>약 2.4초 · 기준 경로 설명</span><button aria-label="수업 경로 처음으로" onClick={() => { setPlaying(false); setProgress(0); }}><RotateCcw size={14}/></button></div>
        <div className="classroom-equation"><span className="departure-number">D {departure}</span><b>−</b><span className="arrival-number">T {arrival}</span><b>=</b><strong>F {layout.aim}</strong></div>
        <div className="system-controls"><label htmlFor="departure-number"><span>출발수 D <b>{departure}</b></span><input id="departure-number" type="range" min="30" max="70" step="5" value={departure} onChange={e => setDeparture(Number(e.target.value))}/></label><label htmlFor="arrival-number"><span>3쿠션 도착수 T <b>{arrival}</b></span><input id="arrival-number" type="range" min="10" max="50" step="5" value={arrival} onChange={e => setArrival(Number(e.target.value))}/></label></div>
        <div className="classroom-examples"><span>예제 배치</span>{[[50, 20], [60, 20], [50, 25]].map(([d, t]) => <button key={`${d}-${t}`} className={departure === d && arrival === t ? 'active' : ''} onClick={() => { setDeparture(d); setArrival(t); }}>{d} − {t} = {d - t}</button>)}</div>
        <p className="classroom-model-note">Corner-5 기준표를 10배 숫자로 옮긴 학습 도식이에요. 연결 경로는 순서를 설명하는 기준선이며, 실측 궤적이 아니에요. 캐롬 테이블에서는 회전·속도와 실제 도착점을 보정해야 해요.</p>
      </div>
      <aside className="classroom-coach"><span className="eyebrow">STEP 0{stage + 1} / 05</span><h4>{info[0]}</h4><p>{info[1]}</p>
        <button className="primary-button classroom-practice-button" disabled={!layout.valid} onClick={() => onPractice(layout.points, flipped ? .6 : -.6)}><Crosshair size={14}/>이 길을 연습 화면에서 쳐보기</button><div className="classroom-step-navigation"><button disabled={stage === 0} aria-label="이전 수업 단계" onClick={() => setStage(s => s - 1)}><ArrowLeft size={15}/></button><span>{stage + 1} / 5</span><button disabled={stage === 4} aria-label="다음 수업 단계" onClick={() => setStage(s => s + 1)}><ArrowRight size={15}/></button></div>
        <div className="practical-tip"><div><Crosshair size={15}/><strong>이 배치에서 칠 위치</strong></div><div className="practical-tip-face"><svg viewBox="0 0 110 110" role="img" aria-label={`${spin} 순회전 예시 당점`}><circle cx="55" cy="55" r="43" fill="#fffbed" stroke="#d9dfcb"/><path d="M55 9V101M9 55H101" stroke="#d0d9c2" strokeDasharray="3 4"/><circle cx={flipped ? 70 : 40} cy="40" r="8" fill="#568052" stroke="white" strokeWidth="2"/></svg><span><strong>{spin}</strong><small>위쪽 당점과 옆회전을 함께<br/>테이블 상태에 따라 달라져요</small></span></div><ul><li>큐는 가능한 수평으로 놓으세요.</li><li>중간 속도에서 시작해 일정하게 밀어 보내세요.</li><li>다른 공을 맞히기 전에, 내 공 하나의 길부터 반복해 보세요.</li></ul></div>
        <div className="classroom-calibration"><h5><Lightbulb size={14}/>내 테이블에서 보정하기</h5><p>같은 출발수·당점·속도로 쳤을 때 실제 제3쿠션 도착수를 기록해보세요.</p><label htmlFor="measured-arrival">실제 도착수<input id="measured-arrival" type="number" min="0" max="80" step="0.5" placeholder={`목표 ${arrival}`} value={measured} onChange={e => setMeasured(e.target.value)}/></label>{corrected !== null ? <div role="status">{Number(measured) === arrival ? <><strong>기준점에 도착했어요.</strong>같은 타격을 반복해 감각을 기억하세요.</> : <><strong>1차 보정 조준수 ≈ {corrected.toFixed(1)}</strong>F {layout.aim}에서 {Number(measured) > arrival ? '큰' : '작은'} 번호 쪽으로 조금 옮겨 확인하세요. 조준선이 바뀌면 출발수도 다시 읽으세요.</>}</div> : measured !== '' ? <div role="status">0~80 범위의 도착수를 입력하세요.</div> : null}<small>동일 조건을 가정한 국소 보정이에요. 큰 오차는 자세·회전·눈금 읽기부터 확인하세요.</small></div>
      </aside>
    </div>
  </>;
}
