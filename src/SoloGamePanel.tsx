import { Trophy } from 'lucide-react';
import { gameRecordKey, type GameRecords, type SoloGame } from './game';

export default function SoloGamePanel({ game, records, onMenu }: {
  game: SoloGame; records: GameRecords; onMenu: () => void;
}) {
  return <section className="solo-scoreboard" aria-label="게임 점수판">
    <button className="solo-game-title" onClick={onMenu} aria-label="게임 메뉴"><Trophy size={17}/><span>{game.finished ? '도전 완료' : '혼자 도전'}<small>{game.mode}구 · {game.assisted ? '도움 켬' : '도움 끔'}</small></span></button>
    <div className="solo-stats"><span>점수 <b>{game.score}</b></span><span>이닝 <b>{game.inning}<small>/{game.innings}</small></b></span><span>최고 연속 <b>{game.bestRun}</b></span><span>최고 기록 <b>{records[gameRecordKey(game)] ?? 0}</b></span></div>
  </section>;
}
