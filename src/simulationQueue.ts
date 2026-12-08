/** Keep one worker task in flight and replace any waiting task with the latest input. */
export class LatestSimulationQueue<T extends { request: number }> {
  private running: T | null = null;
  private queued: T | null = null;
  constructor(private send: (job: T) => void) {}
  enqueue(job: T) {
    this.queued = job;
    this.pump();
  }
  complete(request: number) {
    if (this.running?.request !== request) return;
    this.running = null;
    this.pump();
  }
  clearPending() { this.queued = null; }
  private pump() {
    if (this.running || !this.queued) return;
    const job = this.queued;
    this.queued = null; this.running = job;
    this.send(job);
  }
  dispose() { this.queued = null; this.running = null; }
}
