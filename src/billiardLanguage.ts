import type { RecommendedShot } from './recommendations';
export function cueTipName(x: number, y: number) {
  const horizontal = Math.abs(x) < .05 ? '' : x < 0 ? '왼쪽' : '오른쪽';
  const vertical = Math.abs(y) < .05 ? '' : y > 0 ? '위' : '아래';
  return [horizontal, vertical].filter(Boolean).join(' ') || '가운데';
}
export function overlapDescription(thickness: number) {
  return thickness >= .85 ? '두 공이 거의 포개져 보이게' : thickness >= .6 ? '공 너비의 절반보다 많이 겹쳐 보이게' : thickness >= .4 ? '공 너비의 절반쯤 겹쳐 보이게' : thickness >= .15 ? '공 가장자리 쪽이 조금 겹쳐 보이게' : '공 가장자리가 살짝 겹쳐 보이게';
}
export function beginnerRouteSteps(shot: RecommendedShot) {
  let cushions = 0;
  return shot.contacts.map((contact, index) => ({ number: index + 1, kind: contact.kind, label: contact.kind === 'ball' ? contact.label : `벽 ${++cushions}번째` }));
}
