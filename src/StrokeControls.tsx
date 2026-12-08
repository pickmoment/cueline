import type { ShotSettings } from './simulation';
import { setStrokeBias, strokeBias, strokeLabel } from './strokes';
import FineAdjustControl from './FineAdjustControl';
type Props = { settings: ShotSettings; disabled: boolean; onChange: (settings: ShotSettings) => void };
export default function StrokeControls({ settings, disabled, onChange }: Props) {
  return <FineAdjustControl id="stroke-bias" label="스트로크" inputLabel="스트로크 성향" value={strokeBias(settings)} min={-100} max={100} step={1} hint={strokeLabel(settings)} decreaseLabel="스트로크 성향 1 감소" increaseLabel="스트로크 성향 1 증가" disabled={disabled} onChange={value => onChange(setStrokeBias(settings, value))} onReset={() => onChange(setStrokeBias(settings, 0))} resetLabel="스트로크 중립으로" resetDisabled={strokeBias(settings) === 0}/>;
}
