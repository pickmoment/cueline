import { useEffect, useMemo, useRef, useState } from 'react';
import type { Ball, Mode } from './engine';
import { physicalShotSettings } from './strokes';
import type { ShotSettings, ShotSimulation } from './simulation';
import { simulateFirstContact } from './firstContact';
import type { SimulationJob } from './simulation.worker';
import { LatestSimulationQueue } from './simulationQueue';

type Resolved = { key: string; result: ShotSimulation | null; error: string };
export default function useShotSimulation(balls: Ball[], mode: Mode, settings: ShotSettings, adjusting: boolean) {
  const queue = useRef<LatestSimulationQueue<SimulationJob> | null>(null), request = useRef(0);
  const [full, setFull] = useState<Resolved>({ key: '', result: null, error: '' });
  const inputKey = useMemo(() => JSON.stringify([balls, mode, physicalShotSettings(settings)]), [balls, mode, settings]);
  // A first-contact solve has at most a sliding phase and a rolling phase: cheap enough
  // to update in the same render, without waiting for a worker or using stale feedback.
  const preview = useMemo(() => {
    try { return simulateFirstContact(balls, mode, settings); }
    catch { return null; }
  }, [inputKey]);
  useEffect(() => {
    const instance = new Worker(new URL('./simulation.worker.ts', import.meta.url), { type: 'module' });
    const jobs = new LatestSimulationQueue<SimulationJob>(job => instance.postMessage(job));
    queue.current = jobs;
    instance.onmessage = event => {
      const data = event.data;
      if (data.request === request.current) setFull({ key: data.key, result: data.result ?? null, error: data.error ?? '' });
      jobs.complete(data.request);
    };
    instance.onerror = () => {
      jobs.dispose();
      setFull({ key: '', result: null, error: '시뮬레이션을 불러오지 못했어요. 새로고침해 주세요.' });
    };
    return () => { jobs.dispose(); instance.terminate(); queue.current = null; };
  }, []);
  useEffect(() => {
    const id = ++request.current;
    if (adjusting) { queue.current?.clearPending(); return; }
    queue.current?.enqueue({ request: id, key: inputKey, balls, mode, settings: physicalShotSettings(settings) });
  }, [adjusting, inputKey]);
  const fatal = full.key === '' && !!full.error;
  return {
    result: full.key === inputKey ? full.result : null,
    preview,
    pending: !adjusting && full.key !== inputKey && !fatal,
    error: fatal || full.key === inputKey ? full.error : '',
  };
}
