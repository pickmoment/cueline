export type Point = { x: number; y: number };
export type Ball = Point & { id: string; color: string; label: string };
export type Mode = '3' | '4';
export type Route = { id: string; points: Point[]; cushions: string[]; first: string; thickness: number; cutSide: number; spin: number; follow: number; power: number; distance: number; score: number };
export const W = 1000, H = 500, R = 1000 * (.0615 / 2) / 2.84;
const add = (a: Point, b: Point, t = 1): Point => ({ x: a.x + b.x * t, y: a.y + b.y * t });
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y;
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
function hit(origin: Point, dir: Point, ball: Point) {
  const rel = { x: ball.x - origin.x, y: ball.y - origin.y };
  const along = dot(rel, dir), perp2 = dot(rel, rel) - along * along;
  if (perp2 > 4 * R * R || along < 0) return Infinity;
  const near = along - Math.sqrt(Math.max(0, 4 * R * R - perp2));
  return near > .05 ? near : Infinity;
}
export function validBalls(value: unknown, mode: Mode): value is Ball[] {
  if (!Array.isArray(value) || value.length !== (mode === '3' ? 3 : 4)) return false;
  const ids = mode === '3' ? ['cue', 'red', 'yellow'] : ['cue', 'red', 'red2', 'white'];
  return value.every((b, i) => b && b.id === ids[i] && Number.isFinite(b.x) && Number.isFinite(b.y) && b.x >= R && b.x <= W - R && b.y >= R && b.y <= H - R) && value.every((a, i) => value.every((b, j) => i === j || distance(a, b) >= 2 * R));
}
export function findRoutes(balls: Ball[], mode: Mode): Route[] {
  if (!validBalls(balls, mode)) return [];
  const cue = balls[0], targets = balls.filter(b => mode === '3' ? b.id !== 'cue' : b.id.startsWith('red'));
  const obstacle = balls.find(b => b.id === 'white');
  const candidates: Route[] = [];
  for (const first of targets) {
    const second = targets.find(b => b.id !== first.id)!;
    const dist = distance(cue, first), base = Math.atan2(first.y - cue.y, first.x - cue.x);
    for (let k = -490; k <= 490; k++) {
      const offset = k / 500;
      const angle = base + Math.asin(2 * R * offset / dist);
      const initial = { x: Math.cos(angle), y: Math.sin(angle) };
      const toFirst = hit(cue, initial, first);
      if (!Number.isFinite(toFirst) || hit(cue, initial, second) < toFirst || (obstacle && hit(cue, initial, obstacle) < toFirst)) continue;
      const contact = add(cue, initial, toFirst);
      // Equal-mass, frictionless ball collision, with a small teaching approximation for follow/draw.
      const normal = { x: (first.x - contact.x) / (2 * R), y: (first.y - contact.y) / (2 * R) };
      const projection = dot(initial, normal);
      for (const follow of [0, .24, -.24]) for (const spin of [0, -.65, .65]) {
        let outgoing = add(initial, normal, -projection);
        outgoing = add(outgoing, initial, follow * projection);
        const speed = Math.hypot(outgoing.x, outgoing.y);
        if (speed < .08) continue;
        let dir = { x: outgoing.x / speed, y: outgoing.y / speed };
        let pos = contact, length = 0, loss = 1;
        const points: Point[] = [cue, contact], cushions: string[] = [];
        for (let step = 0; step < 8; step++) {
          const tx = dir.x > 1e-8 ? (W - R - pos.x) / dir.x : dir.x < -1e-8 ? (R - pos.x) / dir.x : Infinity;
          const ty = dir.y > 1e-8 ? (H - R - pos.y) / dir.y : dir.y < -1e-8 ? (R - pos.y) / dir.y : Infinity;
          const wallDist = Math.min(tx, ty);
          const targetDist = hit(pos, dir, second);
          if (obstacle && hit(pos, dir, obstacle) < Math.min(wallDist, targetDist)) break;
          // Avoid candidates that hit the first ball again: its subsequent movement is outside this model.
          if (step > 0 && hit(pos, dir, first) < Math.min(wallDist, targetDist)) break;
          if (targetDist < wallDist) {
            if (mode === '3' && cushions.length < 3) break;
            length += targetDist / loss;
            const required = toFirst + length / (speed * speed);
            const power = required < 3000 ? 1 : required < 6000 ? 2 : 3;
            if (required > 10000) break;
            points.push(add(pos, dir, targetDist));
            const score = cushions.length * (mode === '3' ? 12 : 30) + Math.abs(offset) * 18 + Math.abs(spin) * 10 + Math.abs(follow) * 15 + required / 500;
            candidates.push({ id: `${first.id}-${k}-${spin}-${follow}`, points, cushions, first: first.id, thickness: 1 - Math.abs(offset), cutSide: Math.sign(offset), spin, follow, power, distance: toFirst + length, score });
            break;
          }
          if (!Number.isFinite(wallDist) || wallDist < .001) break;
          pos = add(pos, dir, wallDist); points.push(pos); length += wallDist / loss;
          if (tx < ty) {
            cushions.push(dir.x > 0 ? '오른쪽' : '왼쪽');
            dir = { x: -dir.x, y: dir.y + spin * .15 * Math.abs(dir.x) };
          } else {
            cushions.push(dir.y > 0 ? '아래' : '위');
            dir = { x: dir.x - spin * .15 * Math.abs(dir.y), y: -dir.y };
          }
          const magnitude = Math.hypot(dir.x, dir.y); dir = { x: dir.x / magnitude, y: dir.y / magnitude };
          loss *= .88;
        }
      }
    }
  }
  candidates.sort((a, b) => a.score - b.score);
  const chosen: Route[] = [];
  for (const candidate of candidates) {
    if (chosen.some(r => r.first === candidate.first && r.cushions.join() === candidate.cushions.join() && Math.abs(r.thickness - candidate.thickness) < .25)) continue;
    chosen.push(candidate); if (chosen.length === 3) break;
  }
  return chosen;
}
// Break spots on the 2.84 m table; the shooter starts 18.25 cm beside the head spot.
const breakCueY = H / 2 + W * .1825 / 2.84;
export const presets: Record<Mode, { name: string; caption: string; balls: Ball[] }[]> = {
  '3': [
    { name: '3구 초구 배치', caption: '기본 초구 배치', balls: [{ id: 'cue', x: 250, y: breakCueY, color: '#fffdf0', label: '내 공' }, { id: 'red', x: 750, y: 250, color: '#ee6558', label: '빨간 공' }, { id: 'yellow', x: 250, y: 250, color: '#f2c950', label: '노란 공' }] },
    { name: '반대편으로 길게', caption: '응용 배치', balls: [{ id: 'cue', x: 220, y: 150, color: '#fffdf0', label: '내 공' }, { id: 'red', x: 670, y: 170, color: '#ee6558', label: '빨간 공' }, { id: 'yellow', x: 400, y: 360, color: '#f2c950', label: '노란 공' }] },
    { name: '모서리에서 시작', caption: '도전 배치', balls: [{ id: 'cue', x: 150, y: 400, color: '#fffdf0', label: '내 공' }, { id: 'red', x: 420, y: 260, color: '#ee6558', label: '빨간 공' }, { id: 'yellow', x: 800, y: 340, color: '#f2c950', label: '노란 공' }] }
  ],
  '4': [
    { name: '4구 초구 배치', caption: '기본 초구 배치', balls: [{ id: 'cue', x: 250, y: breakCueY, color: '#fffdf0', label: '내 공' }, { id: 'red', x: 250, y: 250, color: '#ee6558', label: '빨간 공 A' }, { id: 'red2', x: 750, y: 250, color: '#d94c43', label: '빨간 공 B' }, { id: 'white', x: 875, y: 250, color: '#f2c950', label: '상대 공' }] },
    { name: '쿠션을 활용하기', caption: '응용 배치', balls: [{ id: 'cue', x: 240, y: 170, color: '#f2c950', label: '내 공' }, { id: 'red', x: 600, y: 190, color: '#ee6558', label: '빨간 공 A' }, { id: 'red2', x: 380, y: 380, color: '#d94c43', label: '빨간 공 B' }, { id: 'white', x: 820, y: 320, color: '#fffdf0', label: '상대 공' }] },
    { name: '가까운 공 연결하기', caption: '도전 배치', balls: [{ id: 'cue', x: 280, y: 340, color: '#f2c950', label: '내 공' }, { id: 'red', x: 480, y: 260, color: '#ee6558', label: '빨간 공 A' }, { id: 'red2', x: 620, y: 320, color: '#d94c43', label: '빨간 공 B' }, { id: 'white', x: 790, y: 170, color: '#fffdf0', label: '상대 공' }] }
  ]
};
