import type { Ball, Mode } from './engine';
export type CueBallColor = 'white' | 'yellow';
export const selectedCueColor = (balls: Ball[]): CueBallColor => balls[0].color === '#f2c950' ? 'yellow' : 'white';
/** Reassign roles without moving or recoloring the physical balls. Slot zero remains the shooter. */
export function selectCueBall(balls: Ball[], mode: Mode, color: CueBallColor): Ball[] {
  const next = balls.map(ball => ({ ...ball }));
  if (selectedCueColor(balls) === color) return next;
  const otherId = mode === '3' ? 'yellow' : 'white';
  const index = balls.findIndex(ball => ball.id === otherId);
  const cue = balls[0], other = balls[index];
  next[0] = { ...other, id: 'cue', label: '내 공' };
  next[index] = { ...cue, id: otherId, label: mode === '4' ? '상대 공' : cue.color === '#f2c950' ? '노란 공' : '흰 공' };
  return next;
}
