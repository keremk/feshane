import { quality } from './quality.ts';

export const resolutions = {
  auto: { label: 'Automatic · target 30 fps', scale: quality.startScale, edge: 0 },
  low: { label: '70% preview', scale: .7, edge: 0 },
  medium: { label: '85% preview', scale: .85, edge: 0 },
  full: { label: 'Full preview', scale: 1, edge: 0 },
  hd: { label: '1080p · 1920 × 1080 at 16∶9', scale: 1, edge: 1920 },
  qhd: { label: '1440p · 2560 × 1440 at 16∶9', scale: 1, edge: 2560 },
  uhd: { label: '4K · 3840 × 2160 at 16∶9', scale: 1, edge: 3840 },
};
export type Resolution = keyof typeof resolutions;

// Keep the window's framing. Fixed formats can supersample small screens,
// but even a square window stays within the selected format's pixel budget.
export function previewSize(w: number, h: number, density: number, mode: Resolution) {
  const { edge } = resolutions[mode];
  const k = edge
    ? Math.min(edge / Math.max(w, h), Math.sqrt(edge * edge * 9 / 16 / (w * h)))
    : Math.min(density, 2, Math.sqrt(quality.previewPixels / (w * h)));
  return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))] as const;
}

// Measure completed animation frames. GPU timer queries can include several queued
// frames on Metal, or be absent altogether. Neither tells us the playback rate.
export class Cadence {
  fps = 0;
  scale = resolutions.auto.scale;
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
