// Dev-server camera test. In the console of a freshly loaded, visible tab:
//   const { playback } = await import('/tools/playback.mjs')
//   await playback({ scale: 1 })
// Use scale 0 for automatic resolution. No screenshots or GPU readbacks
// during the run. The clock comes from the actual animation callbacks.
export async function playback({ seconds = 8, warmup = 1.25, scale = 0, shots } = {}) {
  const f = window.feshane;
  if (!f || !document.querySelector('#loading.away')) throw new Error('Wait for the development scene to finish loading.');
  if (f.hold.pause) throw new Error('Resume the preview before testing.');
  if (f.playing?.()) throw new Error('Finish the camera sequence before testing.');
  if (scale && (scale < .6 || scale > 1)) throw new Error('Use 0 for automatic or a fixed scale from .6 to 1.');
  const { walk, film, state, hold } = f;
  const previous = {
    ...f.mark(),
    focus: film.look.focus, aperture: film.look.aperture, lens: film.look.lens,
    state: { ...state }, fixed: hold.on, scale: f.info().scale,
  };
  // Each camera runs over the same metres in the same real time.
  // Pose is [x, y, z, yaw, pitch] in metres and radians.
  const paths = [
    { name: 'Quay', lens: 17, a: [14.11, 1.58, 28.1, .605, .19], b: [9.42, 1.64, 25.8, .429, .21] },
    { name: 'Porch', lens: 21, a: [1.32, 1.46, 14.8, .096, .128], b: [.14, 1.64, 5.94, .012, .04] },
    { name: 'Hall', lens: 21, a: [.35, 1.51, -1.65, .021, .04], b: [-.39, 1.69, -11.31, -.034, .018] },
    { name: 'Rifles', lens: 35, focus: 3.9, aperture: 2.8, a: [6.22, 1.31, -6.6, .063, -.075], b: [6.39, 1.39, -7.78, .121, -.104] },
    { name: 'Lantern', lens: 50, focus: 2.46, aperture: 2, a: [6.67, 1.53, -7.88, .156, -.14], b: [6.53, 1.39, -8.13, .112, -.091] },
    { name: 'River', lens: 27, a: [-9, .36, 76, -.13, .059], b: [4, .14, 67, .065, .061] },
    { name: 'Crane', lens: 21, a: [74, 26, 78, .72, -.16], b: [49, 23, 80, .505, -.143] },
    { name: 'Launch', lens: 25, ride: [-23, -10], a: [0, .65, 0, .057, .043] },
  ];
  const frame = () => new Promise(requestAnimationFrame);
  const fmt = n => +n.toFixed(2);
  const lines = [];
  let hidden = false;
  const lost = () => { if (document.hidden) hidden = true; };
  document.addEventListener('visibilitychange', lost);
  try {
    hold.on = scale > 0;
    if (scale) f.fix(scale);
    Object.assign(state, { running: false, day: 21, hour: 23.4, mood: 'record', moonbox: 0 });
    f.apply();
    for (const { a, b, name, ...s } of paths) {
      if (shots && !shots.includes(name)) continue;
      const [x, y, z, yaw, pitch] = a;
      f.go({ name, x, y, z, yaw, pitch, ...s });
      const cut = await frame();
      let t = cut;
      while (t - cut < warmup * 1000) t = await frame();
      // This also catches a shadow cached before the light was positioned
      // during loading. Timing an unshadowed hall gives a misleading result.
      if (f.key.shadow.camera.position.distanceTo(f.key.position) > .00001)
        throw new Error('The light and its shadow camera disagree in ' + name);
      const start = t, timing = [], scales = [], tris = [], calls = [];
      while (t - start < seconds * 1000) {
        if (hidden || document.hidden) throw new Error('Keep the tab visible throughout the camera test.');
        if (b) {
          const u = (t - start) / (seconds * 1000);
          const [x, y, z, yaw, pitch] = a.map((v, i) => v + (b[i] - v) * u);
          walk.set(x, z, yaw, pitch, y);
        }
        const now = await frame();
        timing.push(now - t);
        t = now;
        const info = f.info();
        scales.push(info.scale);
        tris.push(info.tris);
        calls.push(info.calls);
      }
      timing.sort((a, b) => a - b);
      const n = timing.length, mean = v => v.reduce((a, b) => a + b, 0) / n;
      const line = { name, fps: fmt(1000 * n / (t - start)), frames: n, seconds: fmt((t - start) / 1000),
        medianMs: fmt(timing[Math.floor(n * .5)]), p95Ms: fmt(timing[Math.ceil(n * .95) - 1]),
        minScale: fmt(Math.min(...scales)), maxScale: fmt(Math.max(...scales)), meanScale: fmt(mean(scales)),
        triangles: Math.round(mean(tris)), drawCalls: Math.round(mean(calls)) };
      lines.push(line);
      console.log(JSON.stringify(line));
    }
    console.table(lines);
    return { width: f.gl.domElement.width, height: f.gl.domElement.height, scale, seconds, warmup, lines };
  } finally {
    document.removeEventListener('visibilitychange', lost);
    Object.assign(state, previous.state);
    hold.on = previous.fixed;
    f.fix(previous.scale);
    f.go(previous);
    f.apply();
  }
}
