import { useId } from 'react';
import { describeTip, TIP_DISPLAY_LIMIT } from './tipDisplay';

/** Shared artwork keeps the dock and the long-press picker on the same scale. */
export default function CueTipDiagram({ x, y, color }: { x: number; y: number; color: string }) {
  const gradient = useId(), tip = describeTip(x, y), limit = 46 * TIP_DISPLAY_LIMIT;
  return <g className="cue-tip-diagram" data-level={tip.level}>
    <defs><radialGradient id={gradient} cx="32%" cy="24%"><stop stopColor="#fff"/><stop offset="1" stopColor={color}/></radialGradient></defs>
    <circle cx="70" cy="62" r="46" fill={`url(#${gradient})`} stroke="#c3cbb1"/>
    <path d="M70 16V108M24 62H116" stroke="#9daa86" strokeDasharray="2 4"/>
    <circle className="tip-midpoint-ring" cx="70" cy="62" r={limit / 2} fill="none" stroke="#718b73" strokeOpacity=".55" strokeDasharray="1 3"/>
    <circle className="tip-maximum-ring" cx="70" cy="62" r={limit} fill="none" stroke="#526e55" strokeWidth="1.1" strokeDasharray="3 3"/>
    <path d={`M${70 + limit + 2} 62H113`} stroke="#61765d" strokeWidth=".8"/>
    <text className="tip-maximum-label" x="117" y="65">최대</text>
    {tip.percent > 0 && <path d={`M70 62L${70 + tip.x * 46} ${62 - tip.y * 46}`} stroke="#af624a" strokeWidth="1.3"/>}
    <circle className="tip-contact-dot" cx={70 + tip.x * 46} cy={62 - tip.y * 46} r="5" fill="#cf5946" stroke="white" strokeWidth="1.8"/>
    <text x="70" y="10" textAnchor="middle">밀기</text><text x="70" y="121" textAnchor="middle">끌기</text>
  </g>;
}
