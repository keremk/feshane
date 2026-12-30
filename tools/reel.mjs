// Fixed-step export from the development preview. See docs/CAMERA.md.
// The interval is [first, end). File numbers always refer to the full edit.
import { batchSize, finishBatch } from '../src/render/exposure.ts';

export async function exportSequence({
  width = 1920, samples = 3, focusSamples = samples, first = 0, end,
  format = 'png', prefix = 'feshane-' + Date.now(), signal,
} = {}) {
  const f = window.feshane;
  if (!f || !document.querySelector('#loading.away')) throw new Error('Wait for the development preview to load.');
  if (f.hold.pause || f.playing()) throw new Error('Stop playback before rendering.');
  if (!/^[a-z0-9-]+$/.test(prefix) || !['png', 'jpg'].includes(format)) throw new Error('Use a lowercase file prefix and png or jpg.');
  if (![samples, focusSamples].every(v => Number.isInteger(v) && v >= 1 && v <= 64)) throw new RangeError('Choose 1 to 64 shutter samples.');
  if (!Number.isInteger(width) || width % 2 || width < 320 || width > 3840) throw new RangeError('Use an even width between 320 and 3840.');
  end ??= f.totalFrames;
  if (![first, end].every(Number.isInteger) || first < 0 || first >= end || end > f.totalFrames) throw new RangeError('Choose a frame range inside the edit.');
  signal?.throwIfAborted();

  const height = 2 * Math.round(width / 2.39 / 2);
  const old = { ...f.hold, scale: f.info().scale, samples: f.film.samples };
  const frame = Object.assign(document.createElement('canvas'), { width, height });
  const image = frame.getContext('2d', { alpha: false });
  const gl = f.gl.getContext();
  const type = format === 'jpg' ? 'image/jpeg' : 'image/png';
  const start = performance.now();
  try {
    Object.assign(f.hold, { on: true, pause: true, output: [width, height] });
    f.fix(1);
    f.preview(true, first);
    let last;
    for (let i = first; i < end; ++i) {
      signal?.throwIfAborted();
      if (!f.playing()) throw new Error('Stopped at frame ' + i);
      const take = f.takeAt(i);
      const count = take.setup.aperture ? focusSamples : samples;
      // Enough rays to integrate the lens, light and motion in linear space.
      // Short previews use the interactive lens and temporal reconstruction.
      const optical = count >= 8;
      f.film.samples = count;
      for (let k = 0; k < count; ++k) {
        f.film.gathered = optical ? k + 1 : 0;
        // A 180-degree shutter followed by half a frame with the shutter closed.
        const portion = count === 1 ? 1 : k + 1 === count ? .5 : .5 / (count - 1);
        f.advance(portion / 30);
        if (!optical && !k && last !== take)
          for (let j = 0; j < 12; ++j) f.draw(null, undefined, false);
        if (!optical || k + 1 === count) {
          image.globalAlpha = optical ? 1 : 1 / (k + 1);
          image.drawImage(f.gl.domElement, 0, 0);
        } else if ((k + 1) % batchSize === 0) {
          await finishBatch(gl, signal);
          if (!f.playing()) throw new Error('Stopped at frame ' + i);
        }
      }
      f.film.gathered = 0;
      last = take;
      if (gl.isContextLost()) throw new Error('Graphics context lost on frame ' + i);
      const body = await new Promise(resolve => frame.toBlob(resolve, type, .99));
      if (!body) throw new Error('Encoding failed on frame ' + i);
      // Context loss can arrive while the browser is reading back the
      // canvas. Reject that frame before it overwrites an earlier take.
      if (gl.isContextLost() || image.isContextLost?.()) throw new Error('Graphics context lost on frame ' + i);
      if (!f.playing()) throw new Error('Stopped at frame ' + i);
      const name = prefix + '-' + String(i).padStart(4, '0') + '.' + format;
      const response = await fetch('/keep/' + name, { method: 'POST', body, signal });
      if (!response.ok) throw new Error('Saving ' + name + ' failed (' + response.status + ')');
      if ((i + 1 - first) % 30 === 0 || i + 1 === end) console.info('Saved', i + 1 - first, 'of', end - first, 'frames');
    }
    return { prefix, format, width, height, fps: 30, first, frames: end - first, secondsToRender: (performance.now() - start) / 1000 };
  } finally {
    f.film.gathered = 0;
    f.film.samples = old.samples;
    f.preview(false);
    f.fix(old.scale);
    Object.assign(f.hold, { on: old.on, pause: old.pause, output: old.output });
    f.advance(0);
  }
}
