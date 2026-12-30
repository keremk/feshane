import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Cadence, previewSize } from '../src/render/cadence.ts';
import { seesPlane } from '../src/render/mirror.ts';
import { frameAt, takes, totalFrames } from '../src/sequence.ts';
import { finishBatch } from '../src/render/exposure.ts';
import { qualityFor } from '../src/render/quality.ts';
import { Lamps } from '../src/render/lamps.ts';
import { Walk } from '../src/render/walk.ts';

test('walking and looking have independent fingers and a cancelled drag stops movement', t => {
  const win = new EventTarget();
  const originals = { document: globalThis.document, addEventListener: globalThis.addEventListener };
  globalThis.document = new EventTarget();
  globalThis.addEventListener = win.addEventListener.bind(win);
  t.after(() => {
    for (const [k, v] of Object.entries(originals)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  });
  const canvas = Object.assign(new EventTarget(), { setPointerCapture() {}, focus() {} });
  const pad = Object.assign(new EventTarget(), {
    setPointerCapture() {},
    classList: { add() {}, remove() {} },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 110, height: 110 }),
    querySelector: () => ({ offsetWidth: 46, style: {} }),
  });
  const walk = new Walk(new T.PerspectiveCamera(), canvas, () => 0);
  walk.bindStick(pad);
  const finger = (target, type, pointerId, clientX, clientY) =>
    target.dispatchEvent(Object.assign(new Event(type), { pointerId, clientX, clientY }));
  finger(pad, 'pointerdown', 1, 55, 55);
  walk.tick(.05);
  assert.equal(walk.at.z, 20);
  finger(pad, 'pointermove', 1, 55, 0);
  finger(canvas, 'pointerdown', 2, 300, 200);
  finger(canvas, 'pointermove', 2, 305, 200);
  walk.tick(.05);
  assert.ok(walk.at.z < 20 && walk.yaw < 0);
  const yaw = walk.yaw;
  finger(pad, 'pointerup', 1);
  finger(canvas, 'pointermove', 2, 310, 200);
  assert.ok(walk.yaw < yaw);
  finger(pad, 'pointerdown', 3, 110, 55);
  finger(canvas, 'pointerup', 2);
  walk.tick(.05);
  assert.ok(walk.at.x > 0);
  finger(pad, 'pointercancel', 3);
  for (let i = 0; i < 40; ++i) walk.tick(.05);
  const settled = walk.at.clone();
  walk.tick(.05);
  assert.ok(walk.at.distanceTo(settled) < 1e-6);
});

test('mobile budgets apply before the first frame across browsers and desktop-mode iPads', () => {
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
  const desktop = qualityFor(mac + ' Chrome/135.0 Safari/537.36', 0);
  assert.equal(qualityFor(mac + ' Version/18.0 Safari/605.1.15', 0).mobile, false);
  assert.equal(desktop.surface, 4096);
  assert.equal(desktop.lampTile, 512);
  assert.equal(desktop.startScale, 1);
  for (const [ua, touch] of [
    ['(iPhone; CPU iPhone OS 18_0) Mobile Safari', 5],
    ['(iPhone; CPU iPhone OS 18_0) CriOS/135.0 Mobile', 5],
    ['(iPad; CPU OS 18_0)', 0], [mac, 5], ['(Linux; Android 15) Chrome/135.0', 5],
  ]) {
    const q = qualityFor(ua, touch);
    assert.ok(q.mobile);
    assert.ok(q.surface <= 512 && q.lampTile * 16 <= 2048);
    assert.ok(q.key <= 2048 && q.roof <= 1024 && q.headlights <= 1024);
    assert.ok(q.previewPixels * q.startScale ** 2 <= 360000);
  }
});

test('lighting yields between batches and finishes every face of every local lamp', async () => {
  const lamps = new Lamps();
  for (let i = 0; i < 9; ++i) lamps.add([i, 1, 0]);
  lamps.add([500, 1, 0]); // Beyond the atlas.
  let faces = 0, target = null;
  const scene = new T.Scene();
  const renderer = {
    getRenderTarget: () => target,
    setRenderTarget: value => { target = value; },
    clear() {},
    render() { ++faces; },
  };
  const checkpoints = [];
  await lamps.cast(renderer, scene, async fraction => {
    await Promise.resolve();
    assert.equal(target, null);
    assert.equal(scene.overrideMaterial, null);
    checkpoints.push([faces, fraction]);
  });
  assert.deepEqual(checkpoints, [[24, 4 / 9], [48, 8 / 9], [54, 1]]);
});

test('the preview tolerates short dips and camera cuts, then recovers detail', () => {
  const meter = new Cadence();
  const play = (frames, fps) => {
    for (let i = 0; i < frames; ++i) meter.sample(1000 / fps, true);
  };
  meter.scale = 1;
  meter.reset();
  play(8, 8);
  play(67, 28);
  assert.equal(meter.scale, 1);
  meter.sample(1300, true);
  play(30, 30);
  assert.equal(meter.scale, 1);
  play(90, 20);
  assert.ok(meter.scale < 1);
  play(800, 14);
  assert.equal(meter.scale, .6);
  play(1400, 60);
  assert.equal(meter.scale, 1);
  assert.ok(Math.abs(meter.fps - 60) < .001);
});

test('fixed formats exceed the preview cap and keep the window framing', () => {
  assert.deepEqual(previewSize(1280, 720, 1, 'hd'), [1920, 1080]);
  assert.deepEqual(previewSize(1280, 720, 2, 'qhd'), [2560, 1440]);
  assert.deepEqual(previewSize(1920, 1080, 1, 'uhd'), [3840, 2160]);
  assert.deepEqual(previewSize(720, 1280, 3, 'uhd'), [2160, 3840]);
  assert.deepEqual(previewSize(2560, 1080, 1, 'uhd'), [3840, 1620]);
  assert.deepEqual(previewSize(1024, 1024, 2, 'uhd'), [2880, 2880]);
});

test('automatic and standard previews retain the original density and pixel limits', () => {
  assert.deepEqual(previewSize(640, 360, 3, 'full'), [1280, 720]);
  assert.deepEqual(previewSize(1920, 1080, 1, 'auto'), [1920, 1080]);
  assert.deepEqual(previewSize(1920, 1080, 2, 'auto'), [2271, 1277]);
});

test('manual resolution stays locked even when the frame rate changes', () => {
  const meter = new Cadence();
  meter.scale = .7;
  for (const ms of [19, 30, 58, 8, 240])
    for (let i = 0; i < 500; ++i) meter.sample(ms, false);
  assert.equal(meter.scale, .7);
});

function camera(y, z, yaw, pitch, aspect = 2.39) {
  const eye = new T.PerspectiveCamera(42, aspect, .08, 7000);
  eye.position.set(0, y, z);
  eye.rotation.set(pitch, yaw, 0, 'YXZ');
  eye.updateMatrixWorld();
  return eye;
}

test('the Golden Horn remains visible through the portal and at the horizon', () => {
  const sea = eye => seesPlane(eye, -1.25, 31, 1);
  assert.ok(sea(camera(1.7, -23, Math.PI, 0)));
  const sliver = 21 * Math.PI / 180 - .00062;
  assert.ok(sea(camera(.3, 73, Math.PI, sliver)));
  assert.ok(!sea(camera(.3, 73, 0, sliver))); // Beyond the quay, inland.
  assert.ok(!sea(camera(.3, 73, 0, .45)));
  assert.ok(!sea(camera(1.7, 28, 0, 0)));
  assert.ok(!seesPlane(camera(1, 200, 0, 0), 0, 34, -1, 150));
});

test('frustum slices retain the parts hit by screen rays, including wide and portrait lenses', () => {
  const ray = new T.Vector3();
  for (const aspect of [.68, 1.777, 2.39]) {
    for (let i = 0; i < 140; ++i) {
      const eye = camera(.25 + 40 * ((i * 13) % 29) / 29, i % 92 - 31, i * .381, Math.sin(i * 11) * 1.42, aspect);
      const p = eye.position;
      for (const [level, z, side, range] of [[-1.25, 31, 1, 7000], [0, 34, -1, 150]]) {
        if (seesPlane(eye, level, z, side, range)) continue;
        for (let x = -8; x <= 8; ++x) for (let y = -8; y <= 8; ++y) {
          ray.set(x / 8, y / 8, 1).unproject(eye).sub(p);
          const t = (level - p.y) / ray.y;
          if (t <= 0 || t > range / eye.far) continue;
          assert.ok((p.z + ray.z * t - z) * side < 0);
        }
      }
    }
  }
});

test('the rehearsal has a defined pose and focus for every editorial frame', () => {
  assert.equal(totalFrames, 36 * 30);
  let frame = 0;
  for (const take of takes) {
    for (let i = 0; i < take.frames; ++i, ++frame) {
      const next = frameAt(frame);
      assert.equal(next.take, take);
      const { x, y, z, yaw, pitch, lens, aperture, focus, ride } = next.pose;
      assert.ok([x, y, z, yaw, pitch, lens].every(Number.isFinite));
      if (aperture) assert.ok(focus > lens / 1000);
      if (ride) assert.deepEqual(ride, [x, z]);
      if (i === 0) assert.deepEqual([x, y, z, yaw, pitch], take.from);
    }
  }
  assert.equal(frameAt(frame), undefined);
});

test('exposure batches wait for the GPU and release the fence on errors and cancellation', async () => {
  const completed = [], statuses = [1, 1, 2, 0];
  const context = {
    SYNC_GPU_COMMANDS_COMPLETE: 9, WAIT_FAILED: 0, TIMEOUT_EXPIRED: 1,
    fenceSync: () => ({}), flush() {}, isContextLost: () => false,
    clientWaitSync: () => statuses.shift(), deleteSync: fence => completed.push(fence),
  };
  await finishBatch(context);
  assert.deepEqual(statuses, [0]);
  await assert.rejects(finishBatch(context), /did not finish/);
  await assert.rejects(finishBatch(context, AbortSignal.abort()), { name: 'AbortError' });
  context.isContextLost = () => true;
  await assert.rejects(finishBatch(context), /context lost/);
  assert.equal(new Set(completed).size, 4);
});

// Exercise the capture loop independently of GPU speed. The browser test
// covers the rendering itself. Here the exact shutter times and cut matter.
test('a resumed render samples both sides of a cut and restores the live view on failure', async t => {
  const { exportSequence } = await import('./reel.mjs');
  const originals = { document: globalThis.document, window: globalThis.window, fetch: globalThis.fetch };
  t.after(() => {
    for (const [k, v] of Object.entries(originals)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  });
  const image = { drawImage() {} };
  const canvas = { getContext: () => image, toBlob: cb => cb(new Blob()) };
  globalThis.document = { querySelector: () => true, createElement: () => canvas };
  const events = [], files = [];
  let running = false, frame = 0, scale = .85;
  const film = { samples: 64, gathered: 0 };
  const hold = { pause: false, on: false, output: undefined };
  const batches = [];
  globalThis.window = { feshane: {
    info: () => ({ scale }), fix: v => { scale = v; },
    playing: () => running, preview: (play, first) => { running = play; frame = first; },
    gl: { getContext: () => ({
      isContextLost: () => false, fenceSync: () => ({}), flush() {},
      clientWaitSync: () => 1, deleteSync: () => batches.push(film.gathered),
    }) },
    film, hold, totalFrames, takeAt: i => frameAt(i)?.take,
    advance(dt) {
      if (!running) return;
      events.push([frame, film.gathered]);
      frame += dt * 30;
    },
  } };
  globalThis.fetch = async (path, req) => {
    assert.equal(req.method, 'POST');
    assert.ok(req.body instanceof Blob);
    files.push(path);
    return { ok: files.length === 1, status: 507 };
  };
  await assert.rejects(exportSequence({
    first: 395, end: 398, width: 3840, samples: 12, focusSamples: 32, prefix: 'lamp',
  }), /lamp-0396.png failed/);
  assert.deepEqual(files, ['/keep/lamp-0395.png', '/keep/lamp-0396.png']);
  assert.deepEqual([canvas.width, canvas.height], [3840, 1606]);
  assert.equal(events.length, 44);
  assert.deepEqual(batches, [8, 8, 16, 24]);
  for (const [start, count, number] of [[0, 12, 395], [12, 32, 396]])
    for (let k = 0; k < count; ++k) {
      const [position, gathered] = events[start + k];
      assert.ok(Math.abs(position - (number + k * .5 / (count - 1))) < 1e-8);
      assert.equal(gathered, k + 1);
    }
  assert.equal(running, false);
  assert.equal(scale, .85);
  assert.deepEqual(film, { samples: 64, gathered: 0 });
  assert.deepEqual(hold, { pause: false, on: false, output: undefined });
  await assert.rejects(exportSequence({ width: 1281 }), RangeError);
  await assert.rejects(exportSequence({ first: totalFrames }), RangeError);
  await assert.rejects(exportSequence({ prefix: '../escape' }), /prefix/);
  // A context loss delivered while toBlob is pending must leave the
  // previous take on disk, even if encoding returned a valid PNG.
  canvas.toBlob = cb => {
    image.isContextLost = () => true;
    cb(new Blob());
  };
  await assert.rejects(exportSequence({ samples: 8, first: 397, end: 398, prefix: 'lamp' }), /context lost on frame 397/);
  assert.equal(files.length, 2);
  assert.equal(hold.pause, false);
});
