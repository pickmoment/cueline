import { BALL_RADIUS } from './physics';

export const TIP_DISPLAY_LIMIT = .55;
export type TipLevel = 'center' | 'weak' | 'medium' | 'strong';

/** Display the radial tip offset, never a prediction of the ball's resulting spin. */
export function describeTip(x: number, y: number) {
  const inputRadius = Math.hypot(x, y);
  const radius = Math.min(TIP_DISPLAY_LIMIT, inputRadius);
  const fraction = radius / TIP_DISPLAY_LIMIT;
  const centered = radius < 1e-9;
  const percent = centered ? 0 : Math.max(1, Math.round(fraction * 100));
  const level: TipLevel = centered ? 'center' : fraction <= 1 / 3 ? 'weak' : fraction <= 2 / 3 ? 'medium' : 'strong';
  const strength = { center: '중앙', weak: '약', medium: '중간', strong: '강' }[level];
  // Ignore tiny orthogonal components when describing a nearly axial position.
  const horizontal = !centered && Math.abs(x) >= inputRadius * .25 ? x < 0 ? '왼쪽' : '오른쪽' : '';
  const vertical = !centered && Math.abs(y) >= inputRadius * .25 ? y > 0 ? '위' : '아래' : '';
  const direction = [horizontal, vertical].filter(Boolean).join(' ') || '중앙';
  const label = centered ? '중앙' : `${direction} · ${strength}`;
  const millimetres = radius * BALL_RADIUS * 1000;
  const scale = inputRadius > TIP_DISPLAY_LIMIT ? TIP_DISPLAY_LIMIT / inputRadius : 1;
  return { x: x * scale, y: y * scale, percent, level, strength, direction, label, millimetres,
    description: `${label} ${percent}%. 중심에서 ${millimetres.toFixed(1)}mm. 최대 당점 범위 기준이며 실제 회전량의 비율은 아니에요.` };
}
