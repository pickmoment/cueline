import { H, W, type Point } from './engine';
import type { RecommendedShot } from './recommendations';
export function recommendationLesson(shot: RecommendedShot) {
  const firstObject = shot.contacts.findIndex(c => c.kind === 'ball');
  const rails = shot.contacts.slice(firstObject + 1).filter(c => c.kind === 'cushion');
  const long = (name: string) => name === '위' || name === '아래';
  const cornerPattern = rails.length >= 3 && long(rails[0].label) && !long(rails[1].label) && long(rails[2].label) && rails[0].label !== rails[2].label;
  const readings = shot.contacts.filter(c => c.kind === 'cushion').map((c, index) => {
    const number = (long(c.label) ? c.railPoint?.x ?? c.point.x : c.railPoint?.y ?? c.point.y) / 12.5;
    return { label: `${index + 1}쿠션 ${c.label}`, number: number < 0 || number > (long(c.label) ? 80 : 40) ? '코너 밖' : number.toFixed(1) };
  });
  let numbers: { departure: number; first: number; third: number; reference: number } | null = null;
  if (cornerPattern && rails[0].railPoint && rails[2].railPoint) {
    const transform = (p: Point) => ({ x: rails[1].label === '왼쪽' ? W - p.x : p.x, y: rails[0].label === '위' ? H - p.y : p.y });
    const p = transform(rails[0].point), f = transform(rails[0].railPoint), t = transform(rails[2].railPoint);
    const dx = f.x - p.x, dy = f.y - p.y;
    const top = dy > 1e-8 ? (-30 - p.y) / dy : -Infinity;
    const left = dx > 1e-8 ? (-30 - p.x) / dx : -Infinity;
    const back = Math.max(top, left), d = { x: p.x + dx * back, y: p.y + dy * back };
    const departure = top >= left ? 50 - d.x / 25 : 50 + d.y / 12.5;
    const first = (W - f.x) / 12.5, third = (W - t.x) / 12.5;
    const validDeparture = top >= left ? d.x >= -1e-6 && d.x <= 500 : d.y >= 0 && d.y <= 375;
    if (validDeparture && Number.isFinite(departure) && departure >= 30 && departure <= 80 && first >= 10 && first <= 60 && third >= 10 && third <= 50) numbers = { departure, first, third, reference: departure - first };
  }
  return { cornerPattern, readings, numbers, title: cornerPattern ? '장·단·장 3쿠션과 파이브 앤드 하프' : shot.cushionCount >= 3 ? '쿠션 순서와 회전 보정' : shot.cushionCount ? '쿠션 반사와 두께 조절' : '두께와 분리각으로 연결하기' };
}
