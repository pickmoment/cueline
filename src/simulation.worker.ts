import { simulateShot, type ShotSettings } from './simulation';
import type { Ball, Mode } from './engine';
export type SimulationJob = { request: number; key: string; balls: Ball[]; mode: Mode; settings: ShotSettings };
self.onmessage = (event: MessageEvent<SimulationJob>) => {
  const { request, key, balls, mode, settings } = event.data;
  try { self.postMessage({ request, key, result: simulateShot(balls, mode, settings) }); }
  catch { self.postMessage({ request, key, error: '공이 겹치지 않도록 배치를 확인해 주세요.' }); }
};
