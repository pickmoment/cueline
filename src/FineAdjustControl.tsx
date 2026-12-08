import { useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';

type Props = {
  id: string; label: string; inputLabel: string; value: number; min: number; max: number; step: number;
  decreaseLabel: string; increaseLabel: string; disabled: boolean; onChange: (value: number) => void;
  suffix?: string; hint?: string; wrap?: boolean; onReset?: () => void; resetLabel?: string; resetDisabled?: boolean;
};
export default function FineAdjustControl(p: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const adjust = (value: number) => {
    setDraft(null);
    p.onChange(p.wrap ? value : Math.max(p.min, Math.min(p.max, value)));
  };
  return <div className="fine-adjust-control">
    <label className="fine-label" htmlFor={p.id}><span>{p.label}</span>{p.hint && <small>{p.hint}</small>}</label>
    <div className="fine-stepper">
      <button className="square-button" aria-label={p.decreaseLabel} disabled={p.disabled || (!p.wrap && p.value <= p.min)} onClick={() => adjust(p.value - p.step)}><Minus size={16}/></button>
      <div className="fine-value"><input id={p.id} aria-label={p.inputLabel} type="number" min={p.min} max={p.max} step={p.step} value={draft ?? p.value} disabled={p.disabled} onFocus={e => setDraft(e.target.value)} onBlur={() => setDraft(null)} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} onChange={e => {
        setDraft(e.target.value);
        if (e.target.value !== '' && Number.isFinite(e.target.valueAsNumber)) p.onChange(Math.max(p.min, Math.min(p.max, e.target.valueAsNumber)));
      }}/>{p.suffix && <span>{p.suffix}</span>}</div>
      <button className="square-button" aria-label={p.increaseLabel} disabled={p.disabled || (!p.wrap && p.value >= p.max)} onClick={() => adjust(p.value + p.step)}><Plus size={16}/></button>
    </div>
    {p.onReset ? <button className="fine-reset" disabled={p.disabled || p.resetDisabled} aria-label={p.resetLabel} title={p.resetLabel} onClick={() => { setDraft(null); p.onReset?.(); }}><RotateCcw size={14}/></button> : <span className="fine-reset-space" aria-hidden="true"/>}
  </div>;
}
