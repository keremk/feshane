// Measure completed animation frames. GPU timer queries can include several queued
// frames on Metal, or be absent altogether. Neither tells us the playback rate.
export class Cadence {
  fps = 0;
  scale = 1;
  private frames = 0;
  private elapsed = 0;
  private fast = 0;
  private settling = 0;

  reset() {
    this.elapsed = this.frames = this.fast = 0;
    // Let shader compilation, camera cuts and buffer allocation pass.
    this.settling = 8;
  }

  sample(ms: number, automatic: boolean) {
    if (ms > 250 || ms <= 0) {
      this.reset();
      return;
    }
    if (this.settling > 0) {
      --this.settling;
      return;
    }
    this.elapsed += ms;
    ++this.frames;
    if (this.elapsed < 1250) return;
    this.fps = this.frames * 1000 / this.elapsed;
    this.frames = this.elapsed = 0;
    // Keep detail through brief dips. Only buy more pixels with sustained headroom.
    this.fast = automatic && this.fps > 35 ? this.fast + 1 : 0;
    if (!automatic) return;
    const change = this.fps < 22 ? -2 : this.fps < 27 ? -1 : this.fast >= 2 ? 1 : 0;
    const next = Math.min(1, Math.max(0.6, Math.round((this.scale + change * 0.05) * 20) / 20));
    if (next !== this.scale) {
      this.scale = next;
      this.reset();
    }
  }
}
