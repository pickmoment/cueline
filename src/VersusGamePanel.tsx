import { Trophy } from 'lucide-react';
import type { VersusGame } from './versus';

export default function VersusGamePanel({ game, onMenu }: { game: VersusGame; onMenu: () => void }) {
  return <section className="solo-scoreboard versus-scoreboard" aria-label="2인 대전 점수판">
    <button className="solo-game-title" onClick={onMenu} aria-label="게임 메뉴"><Trophy size={17}/><span>{game.finished ? '대전 완료' : '2인 대전'}<small>{game.mode}구 · 도움 {game.assisted ? '켬' : '끔'}</small></span></button>
    <div className="versus-players">{game.players.map((player, index) => <div key={index} className={`versus-player ${index === game.currentPlayer ? 'is-active' : ''}`}>
      <span className={`versus-ball ${index === 0 ? 'white' : 'yellow'}`} aria-label={index === 0 ? '흰 공' : '노란 공'}/>
      <span className="versus-player-name">{player.name}<small>{game.finished ? index === game.currentPlayer ? '승리' : '대전 종료' : index === game.currentPlayer ? game.turnEnded ? '차례 종료' : '치는 중' : '대기'}</small></span>
      <b aria-label={`${player.score}점, 목표 ${player.targetScore}점`}>{player.score}<small>/{player.targetScore}</small></b>
    </div>)}</div>
  </section>;
}
