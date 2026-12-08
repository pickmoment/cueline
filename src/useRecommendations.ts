import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Ball, Mode } from './engine';
import type { ShotSettings } from './simulation';
import type { RecommendedShot } from './recommendations';
type State = { key: string; pending: boolean; searched: boolean; checked: number; shots: RecommendedShot[]; error: string };
const empty = (key: string): State => ({ key, pending: false, searched: false, checked: 0, shots: [], error: '' });
export default function useRecommendations(balls: Ball[], mode: Mode, settings: ShotSettings) {
  const key = useMemo(() => JSON.stringify([balls, mode, settings.physics]), [balls, mode, settings.physics]);
  const worker = useRef<Worker | null>(null);
  const [state, setState] = useState<State>(() => empty(key));
  useEffect(() => { worker.current?.terminate(); worker.current = null; setState(empty(key)); return () => { worker.current?.terminate(); worker.current = null; }; }, [key]);
  const start = useCallback(() => {
    worker.current?.terminate();
    const instance = new Worker(new URL('./recommendations.worker.ts', import.meta.url), { type: 'module' });
    worker.current = instance; setState({ ...empty(key), pending: true });
    instance.onmessage = event => {
      if (worker.current !== instance) return;
      const data = event.data;
      setState({ key, pending: data.type === 'progress', searched: data.type !== 'progress', checked: data.checked ?? 0, shots: data.shots ?? [], error: data.error ?? '' });
      if (data.type !== 'progress') { instance.terminate(); worker.current = null; }
    };
    instance.onerror = () => { if (worker.current !== instance) return; setState({ ...empty(key), searched: true, error: '추천 길을 불러오지 못했어요. 다시 찾아보세요.' }); instance.terminate(); worker.current = null; };
    instance.postMessage({ balls, mode, settings });
  }, [balls, mode, settings, key]);
  const cancel = () => { worker.current?.terminate(); worker.current = null; setState(old => ({ ...old, pending: false, searched: true })); };
  return { ...(state.key === key ? state : empty(key)), start, cancel };
}
