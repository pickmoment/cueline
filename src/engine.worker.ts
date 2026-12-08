import { findRoutes, type Ball, type Mode } from './engine';
self.onmessage = (event: MessageEvent<{ balls: Ball[]; mode: Mode; request: number }>) => {
  const { balls, mode, request } = event.data;
  self.postMessage({ routes: findRoutes(balls, mode), request });
};
