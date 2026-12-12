import type { Point } from './engine';
import type { ShotSettings } from './simulation';
import CueTipDiagram from './CueTipDiagram';
import TipStrength from './TipStrength';
import { describeTip } from './tipDisplay';

export default function TableTipPicker({ position, color, settings }: { position: Point; color: string; settings: ShotSettings }) {
  const tip = describeTip(settings.tipX, settings.tipY);
  return <div className="table-tip-picker" style={{ left: position.x, top: position.y }} role="img" aria-label={`당점 조절. ${tip.description}`}>
    <header><span>당점</span><output>중심 {tip.millimetres.toFixed(1)}mm</output></header>
    <svg viewBox="0 0 140 124" aria-hidden="true"><CueTipDiagram x={settings.tipX} y={settings.tipY} color={color}/></svg>
    <TipStrength x={settings.tipX} y={settings.tipY}/>
  </div>;
}
