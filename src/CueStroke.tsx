import { R, W, type Ball } from './engine';
import { TABLE_LENGTH } from './physics';
import type { ShotSettings } from './simulation';
import { cueLayout } from './cueLayout';
import { sampleStroke, type StrokeMotion } from './strokes';
export default function CueStroke({ balls, settings, motion }: { balls: Ball[]; settings: ShotSettings; motion: StrokeMotion }) {
  const { cue, angle, butt } = cueLayout(balls, settings), sample = sampleStroke(motion.profile, motion.elapsed);
  const offset = sample.offset / TABLE_LENGTH * W;
  return <g className="cue-stroke" pointerEvents="none" role="img" aria-label={`스트로크 ${sample.phase === 'backswing' ? '백스윙' : sample.phase === 'forward' ? '전진 가속' : '팔로스루'}`} data-phase={sample.phase} data-elapsed={motion.elapsed} data-impact-at={motion.profile.impactAt} data-speed={sample.speed} data-offset={sample.offset}>
    <defs><clipPath id="cue-stroke-bounds"><rect x="-63" y="-63" width="1126" height="626"/></clipPath></defs>
    <g clipPath="url(#cue-stroke-bounds)"><g opacity={sample.opacity} transform={`translate(${cue.x} ${cue.y}) rotate(${angle}) translate(${offset} 0)`}>
      <path d={`M${-butt} 0H${-R - 9}`} stroke="#bc925b" strokeWidth="8" strokeLinecap="round"/>
      <path d={`M${-butt} -1H${-R - 10}`} stroke="#ebce96" strokeWidth="2" strokeLinecap="round" opacity=".8"/>
      <path d={`M${-R - 18} 0H${-R - 8}`} stroke="#f2efda" strokeWidth="6"/><path d={`M${-R - 8} 0h3`} stroke="#8cc6c3" strokeWidth="6"/>
    </g></g>
  </g>;
}
