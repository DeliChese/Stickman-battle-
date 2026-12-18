export const STEP_SECONDS = 1 / 60;
const STEP_MS = STEP_SECONDS * 1000;
const MAX_STEPS = 15;
const MAX_BACKLOG_MS = 1000;
const SAMPLE_MS = 1000;
const TIMESTAMP_TOLERANCE_MS = 0.5;

// A short stall creates debt. Pay it in bounded batches so a suspended tab
// cannot force minutes of physics, attacks and network traffic on resume.
export class FrameClock {
  private debtMs = 0;

  advance(elapsedMs: number): number {
    if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return 0;
    this.debtMs = Math.min(MAX_BACKLOG_MS, this.debtMs + elapsedMs);
    // Allow for browser timestamp rounding (16.6 / 16.7 ms). Keep the
    // fractional remainder, including any borrowed fraction, for next time.
    const steps = Math.min(MAX_STEPS, Math.floor((this.debtMs + TIMESTAMP_TOLERANCE_MS) / STEP_MS));
    this.debtMs -= steps * STEP_MS;
    return steps;
  }
}

export interface FrameStats {
  fps: number;
  meanMs: number;
  p95Ms: number;
  heapMiB: number | null;
  resolution: number;
}

export const INITIAL_FRAME_STATS: FrameStats = {
  fps: 0, meanMs: 0, p95Ms: 0, heapMiB: null, resolution: 1,
};

export class FrameMonitor {
  private samples: number[] = [];
  private elapsed = 0;
  private slowWindows = 0;
  private fastWindows = 0;
  stats = INITIAL_FRAME_STATS;

  // Count actual draws, never simulation ticks.
  record(frameMs: number, resolution: number): boolean {
    if (!Number.isFinite(frameMs) || frameMs <= 0) return false;
    this.samples.push(frameMs);
    this.elapsed += frameMs;
    if (this.elapsed < SAMPLE_MS - TIMESTAMP_TOLERANCE_MS) return false;

    const memory = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
    const n = this.samples.length;
    this.samples.sort((a, b) => a - b);
    this.stats = {
      fps: Math.round(n * 1000 / this.elapsed),
      meanMs: this.elapsed / n,
      p95Ms: this.samples[Math.ceil(n * 0.95) - 1],
      heapMiB: memory ? Math.round(memory.usedJSHeapSize / 1048576) : null,
      resolution,
    };
    this.samples.length = 0;
    this.elapsed = 0;
    return true;
  }

  // Only resize after sustained pressure. A longer recovery period avoids
  // oscillating at the threshold or resizing after one expensive spell.
  nextResolution(current: number, preferred: number, adaptive: boolean): number {
    if (!adaptive) {
      this.slowWindows = this.fastWindows = 0;
      return preferred;
    }
    this.slowWindows = this.stats.meanMs > 23 ? this.slowWindows + 1 : 0;
    this.fastWindows = this.stats.meanMs < 17.5 ? this.fastWindows + 1 : 0;
    if (this.slowWindows >= 2) {
      this.slowWindows = 0;
      // Reserve the lowest scale for severe stalls. Keep 30 Hz devices sharp.
      const floor = this.stats.meanMs > 40 ? 0.6 : 0.9;
      return Math.min(current, Math.max(floor, Math.round(current * 0.75 * 10) / 10));
    }
    if (this.fastWindows >= 10) {
      this.fastWindows = 0;
      return Math.min(preferred, Math.round((current + 0.1) * 10) / 10);
    }
    return current;
  }
}
