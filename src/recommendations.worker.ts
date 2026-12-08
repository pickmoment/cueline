import { findRecommendedShots } from './recommendations';
import type { Ball, Mode } from './engine';
import type { ShotSettings } from './simulation';
self.onmessage = (event: MessageEvent<{ balls: Ball[]; mode: Mode; settings: ShotSettings }>) => {
  const { balls, mode, settings } = event.data;
  try {
    const result = findRecommendedShots(balls, mode, settings, { onProgress: progress => self.postMessage({ type: 'progress', ...progress }) });
    self.postMessage({ type: 'complete', ...result });
  } catch { self.postMessage({ type: 'error', error: '추천 길 계산을 완료하지 못했어요. 다시 찾아보세요.' }); }
};
