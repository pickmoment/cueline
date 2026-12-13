import { GameRulesSummary } from './GameRulesControls';
import { gameRecordKey, type GameRecords, type GameCategory } from './game';

export default function SoloGameRecords({ records, category, currentId }: {
  records: GameRecords; category: GameCategory; currentId?: string;
}) {
  const validInnings = Number.isInteger(category.innings) && category.innings >= 1 && category.innings <= 100;
  const entries = records[gameRecordKey(category)] ?? [];
  return <section className="solo-records" aria-label="혼자 도전 상위 10위 기록">
    <h3>상위 10위 기록</h3>
    <p className="solo-note">{category.mode}구 · {validInnings ? `${category.innings}이닝` : '이닝 미선택'} · 도움 {category.assisted ? '켬' : '끔'}</p>
    {category.rules && <GameRulesSummary mode={category.mode} rules={category.rules}/>}
    {!validInnings ? <p className="solo-records-empty">1~100이닝을 입력하면 기록을 볼 수 있어요.</p> : entries.length ? <>
      <ol className="solo-record-list">{entries.map((record, index) => <li key={record.id} className={record.id === currentId ? 'is-current' : undefined}>
        <span className="solo-record-rank">{index + 1}<small>위</small></span>
        <div className="solo-record-detail"><strong>{record.score}점{record.id === currentId && <small>이번 도전</small>}</strong>
          <span>{record.completedAt === null ? '이전 최고 기록 · 상세 정보 없음' : <>
            <time dateTime={new Date(record.completedAt).toISOString()}>{new Date(record.completedAt).toLocaleString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })}</time>
            {record.bestRun !== null && <> · 최고 연속 {record.bestRun}점</>}{record.shots !== null && <> · {record.shots}샷</>}
          </>}</span>
        </div>
      </li>)}</ol>
      <p className="solo-note">완료한 도전의 점수순으로 최대 10개를 저장해요. 동점은 최근 기록이 먼저예요.</p>
    </> : <p className="solo-records-empty">아직 완료한 도전이 없어요. 첫 기록을 남겨 보세요.</p>}
    <p className="solo-note">기록은 이 브라우저에 저장돼요.</p>
  </section>;
}
