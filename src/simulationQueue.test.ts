import { describe, expect, it, vi } from 'vitest';
import { LatestSimulationQueue } from './simulationQueue';

describe('latest simulation worker queue', () => {
  it('runs one job at a time and replaces obsolete waiting inputs', () => {
    const send = vi.fn(), queue = new LatestSimulationQueue<{ request: number }>(send);
    queue.enqueue({ request: 1 }); queue.enqueue({ request: 2 }); queue.enqueue({ request: 3 });
    expect(send.mock.calls.map(([job]) => job.request)).toEqual([1]);
    queue.complete(1);
    expect(send.mock.calls.map(([job]) => job.request)).toEqual([1, 3]);
  });
  it('drops queued full-path calculations when dragging starts', () => {
    const send = vi.fn(), queue = new LatestSimulationQueue<{ request: number }>(send);
    queue.enqueue({ request: 1 }); queue.enqueue({ request: 2 }); queue.clearPending();
    queue.complete(1);
    expect(send).toHaveBeenCalledTimes(1);
    queue.enqueue({ request: 3 });
    expect(send).toHaveBeenLastCalledWith({ request: 3 });
  });
  it('ignores unrelated responses and discards pending work when disposed', () => {
    const send = vi.fn(), queue = new LatestSimulationQueue<{ request: number }>(send);
    queue.enqueue({ request: 1 }); queue.enqueue({ request: 2 }); queue.complete(99);
    expect(send).toHaveBeenCalledTimes(1);
    queue.dispose(); queue.complete(1);
    expect(send).toHaveBeenCalledTimes(1);
  });
});
