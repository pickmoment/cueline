import { useEffect, useRef, useState } from 'react';
import BilliardAudio from './BilliardAudio';

export default function useBilliardAudio(playing: boolean) {
  const engine = useRef<BilliardAudio | null>(null);
  if (!engine.current) engine.current = new BilliardAudio();
  const [enabled, setEnabled] = useState(() => { try { return localStorage.getItem('cueline-sound') !== 'off'; } catch { return true; } });
  useEffect(() => {
    const audio = engine.current!;
    audio.setEnabled(enabled);
    const unlock = () => audio.unlock();
    window.addEventListener('pointerdown', unlock, true); window.addEventListener('keydown', unlock, true);
    return () => { window.removeEventListener('pointerdown', unlock, true); window.removeEventListener('keydown', unlock, true); };
  }, [enabled]);
  useEffect(() => { if (!playing) engine.current!.stop(); }, [playing]);
  useEffect(() => () => engine.current?.dispose(), []);
  const toggle = () => {
    const next = !enabled;
    engine.current!.setEnabled(next);
    if (next) engine.current!.unlock();
    setEnabled(next);
    try { localStorage.setItem('cueline-sound', next ? 'on' : 'off'); } catch { /* Session preference remains available. */ }
  };
  return { soundEnabled: enabled, toggleSound: toggle, audio: engine.current };
}
