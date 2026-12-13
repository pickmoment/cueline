import { useRef } from 'react';
import useFloatingPanels from './useFloatingPanels';
import type { Ball, Mode } from './engine';
import type { CueBallColor } from './cueBall';
import { normalizeCueAngle } from './cueControls';
import { shotDirection, type ShotSettings, type ShotSimulation } from './simulation';
import TableSight from './TableSight';
import StrokeControls from './StrokeControls';
import FineAdjustControl from './FineAdjustControl';
import ShotReplayController from './ShotReplayController';
import type { GameRules } from './gameRules';
import type { FirstContactPreview } from './firstContact';

type Props = {
  gameRules?: GameRules; gameActive?: boolean; nextDisabled?: boolean; nextLabel?: string;
  preview: FirstContactPreview | null; mode: Mode; balls: Ball[]; settings: ShotSettings; result: ShotSimulation | null;
  pending: boolean; adjusting: boolean; locked: boolean; hasShot: boolean;
  playing: boolean; preparing: boolean; playable: boolean; progress: number; speed: number;
  onChange: (change: Partial<ShotSettings>) => void; onAdjusting: (active: boolean) => void;
  onCueSelect: (color: CueBallColor) => void; onReset: () => void;
  onNext: () => void; onTogglePlayback: () => void; onSeek: (progress: number) => void;
  onSpeed: (speed: number) => void;
};
export default function ShotController(p: Props) {
  const { dir } = shotDirection(p.balls, p.settings);
  const angle = normalizeCueAngle(Math.atan2(dir.y, dir.x) * 180 / Math.PI);
  const aim = (value: number) => p.onChange({ aimMode: 'free', cueAngle: normalizeCueAngle(value) });
  const replaying = p.hasShot || p.preparing;
  const ref = useRef<HTMLElement>(null);
  useFloatingPanels(ref, p.balls, p.settings, replaying);
  return <section ref={ref} className={`shot-controller ${replaying ? 'is-playing' : ''}`} aria-label="샷 컨트롤러">
    <TableSight cueSelectionDisabled={p.gameActive} preview={p.preview} adjusting={p.adjusting} onAdjustingChange={p.onAdjusting} onCueSelect={p.onCueSelect} balls={p.balls} settings={p.settings} simulation={p.result} pending={p.pending} hasShot={p.locked} onChange={p.onChange}/>
    {replaying && <ShotReplayController gameRules={p.gameRules} gameActive={p.gameActive} nextDisabled={p.nextDisabled} nextLabel={p.nextLabel} mode={p.mode} result={p.result} hasShot={p.hasShot} playing={p.playing} playable={p.playable} progress={p.progress} speed={p.speed} onReset={p.onReset} onNext={p.onNext} onTogglePlayback={p.onTogglePlayback} onSeek={p.onSeek} onSpeed={p.onSpeed}/>}
    <div id="precision-controls" className="controller-inputs" role="group" aria-label="정밀 조절">
      <FineAdjustControl id="cue-angle" label="조준" inputLabel="조준 각도" value={+angle.toFixed(1)} min={-180} max={180} step={.1} suffix="°" hint="0.1°씩" wrap decreaseLabel="조준 각도 0.1도 감소" increaseLabel="조준 각도 0.1도 증가" disabled={p.locked || p.adjusting} onChange={aim}/>
      <FineAdjustControl id="shot-power" label="힘" inputLabel="타격 힘" value={p.settings.power} min={5} max={100} step={1} hint="1씩" decreaseLabel="타격 힘 1 감소" increaseLabel="타격 힘 1 증가" disabled={p.locked || p.adjusting} onChange={power => p.onChange({ power })}/>
      <StrokeControls settings={p.settings} disabled={p.locked || p.adjusting} onChange={settings => p.onChange({ strokeBias: settings.strokeBias })}/>
    </div>
  </section>;
}
