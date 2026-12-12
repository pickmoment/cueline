import { SlidersHorizontal } from 'lucide-react';
import { describeTip } from './tipDisplay';
import './tipStrength.css';

export default function TipStrength({ x, y, onAdjust, disabled = false }: { x: number; y: number; onAdjust?: () => void; disabled?: boolean }) {
  const tip = describeTip(x, y);
  const label = <><span className="tip-strength-label">{tip.label}</span><b>{tip.percent}%</b></>;
  return <div className="tip-strength" data-level={tip.level}>
    {onAdjust ? <button className="tip-strength-control" type="button" disabled={disabled} onClick={onAdjust} aria-label={`당점 미세 조절 열기. ${tip.label} ${tip.percent}%`} title={`${tip.description} 눌러 미세 조절`}>
      {label}<SlidersHorizontal size={11} aria-hidden="true"/><span className="tip-fine-hint">미세</span>
    </button> : <div className="tip-strength-readout" title={tip.description}>{label}</div>}
    <div className="tip-strength-meter" role="meter" aria-label="당점 세기" aria-valuemin={0} aria-valuemax={100} aria-valuenow={tip.percent} aria-valuetext={tip.description}>
      <span style={{ width: `${tip.percent}%` }}/><i/>
    </div>
  </div>;
}
