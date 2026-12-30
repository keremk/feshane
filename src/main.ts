import * as T from 'three';
import { quality } from './render/quality.ts';
import { Film } from './render/film.ts';
import { Cadence, previewSize, resolutions, type Resolution } from './render/cadence.ts';
import { castNorth, north } from './render/northlight.ts';
import { casts, Lamps } from './render/lamps.ts';
import { countLamps, loadScans, openWorkshop, shared } from './render/materials.ts';
import { Probes } from './render/probes.ts';
import { dropModelPictures, loadModels, sortCrowds } from './render/models.ts';
import { Rain } from './render/rain.ts';
import { Sky } from './render/sky.ts';
import { Walk } from './render/walk.ts';
import { Water } from './render/water.ts';
import { Mirror, seesPlane } from './render/mirror.ts';
import { report, type Mood, type Report } from './weather.ts';
import { inHall, waterLevel } from './site.ts';
import { landAt } from './build/ground.ts';
import { steps, type Context } from './world.ts';
import { shots, type Shot } from './shots.ts';
import { frameAt, totalFrames, type takes } from './sequence.ts';
import { batchSize, finishBatch } from './render/exposure.ts';
import { interfaceOf } from './interface.ts';
import { Sound } from './sound.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!,
  gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
gl.outputColorSpace = T.SRGBColorSpace;
gl.toneMapping = T.NoToneMapping;
gl.shadowMap.enabled = true;
gl.shadowMap.type = T.PCFSoftShadowMap;
gl.shadowMap.autoUpdate = true;
gl.info.autoReset = false;

const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(40, 1, 0.08, 7000),
  sky = new Sky(gl),
  lamps = new Lamps(),
  probes = new Probes(),
  film = new Film(gl, lamps, sky.uniforms.uNoise.value!),
  water = new Water(sky, lamps),
  walk = new Walk(camera, canvas, (x, z) => Math.max(waterLevel + .24, landAt(x, z) + .16)),
  rain = new Rain(lamps, film.airUniforms.uAmb, film.airUniforms.uKeyCol),
  yard = new Mirror(0, 0.5, true),
  key = new T.DirectionalLight(0xffffff, 1);
openWorkshop(gl, lamps, probes);
key.castShadow = true;
key.shadow.mapSize.setScalar(quality.key);
key.shadow.camera.left = key.shadow.camera.bottom = -112;
key.shadow.camera.right = key.shadow.camera.top = 112;
key.shadow.camera.near = 10;
key.shadow.camera.far = 520;
key.shadow.bias = -0.00009;
key.shadow.normalBias = 0.038;
key.shadow.autoUpdate = false;
key.layers.enable(1);
key.target.position.set(-30, 0, -5);
rain.roof(0, -65.5, 65.5, -63, 0);
scene.matrixWorldAutoUpdate = false;
scene.add(sky.group, water.mesh, rain.mesh, key, key.target);

export interface State {
  day: number;
  hour: number;
  mood: Mood;
  // Extra moonlight for the camera, which the real night didn't have
  moonbox: number;
  running: boolean;
}
export const state: State = { day: 21, hour: 23.4, mood: 'record', moonbox: 0, running: false };
export let weather: Report = report(state.day, state.hour);
const ctx: Context = {
  scene, lamps, rain, gl, ticks: [], views: [], noise: sky.uniforms.uNoise.value!, air: film.airUniforms,
  loud: new T.Vector3(), launch: film.launch, bow: 0, still: [], boats: water.uniforms.uBoat.value, trail: water.uniforms.uTrail.value,
  spots: [0, 1].map((i) => ({ pos: film.airUniforms.uSpotPos.value[i], dir: film.airUniforms.uSpotDir.value[i], col: film.airUniforms.uSpotCol.value[i] })),
};

const keyDir = new T.Vector3(),
  keyCol = new T.Color(),
  amb = new T.Color(),
  cadence = new Cadence();
let exposure = 5, lit: State | undefined;
export function apply() {
  const { day, hour, mood, moonbox } = state;
  // A camera move or starting the rehearsal at the default time needs
  // neither a new filtered sky nor a new light map.
  if (lit && day === lit.day && hour === lit.hour && mood === lit.mood && moonbox === lit.moonbox) return;
  sky.set(day, hour);
  const w = (weather = report(day, hour, mood)),
    u = sky.uniforms,
    n = sky.now;
  u.uCloud.value = w.cloud;
  u.uHaze.value = Math.min(1, 0.35 + w.haze * 0.6);
  shared.wet.value = w.wet;
  shared.rain.value = w.rain;
  shared.wind.value.set(...w.vector);
  const sun = T.MathUtils.smoothstep(n.sunAlt, -2, 8),
    moonUp = T.MathUtils.smoothstep(n.moonAlt, -1, 7) * (1 - sun),
    veil = 1 - w.cloud * 0.62;
  if (moonbox > 0 && sun < 0.05 && n.moonAlt < 6) {
    // A lamp on a crane, high behind the roofs
    keyDir.set(-0.42, 0.62, -0.66).normalize();
    keyCol.setRGB(0.5, 0.62, 0.86).multiplyScalar(0.34 * moonbox);
  } else if (sun > 0.02) {
    keyDir.set(...n.sun);
    const low = 1 - T.MathUtils.smoothstep(n.sunAlt, 0, 26);
    keyCol.setRGB(1, 0.92 - low * 0.32, 0.8 - low * 0.55).multiplyScalar(19 * sun * veil * veil);
  } else {
    keyDir.set(...n.moon);
    const low = 1 - T.MathUtils.smoothstep(n.moonAlt, 0, 18);
    keyCol.setRGB(0.55 + low * 0.35, 0.66 + low * 0.1, 0.9 - low * 0.25).multiplyScalar(0.62 * Math.pow(n.moonLit, 1.1) * moonUp * veil * (1 + moonbox));
  }
  if (keyDir.y < 0.05) keyDir.y = 0.05;
  keyDir.normalize();
  key.position.copy(key.target.position).addScaledVector(keyDir, 260);
  // World transforms are manual. An offscreen draw can cache the new
  // shadows before the next animation frame updates the rest of the set.
  key.updateMatrixWorld();
  key.color.copy(keyCol);
  key.intensity = 1;
  key.visible = true;
  key.shadow.needsUpdate = true;
  const day1 = T.MathUtils.smoothstep(n.sunAlt, -7, 10),
    dusk = T.MathUtils.smoothstep(n.sunAlt, -15, -3) * (1 - T.MathUtils.smoothstep(n.sunAlt, 4, 16)),
    moon = Math.max(Math.sin(n.moonAlt * 0.01745), 0) * n.moonLit;
  amb.setRGB(0.0085 + moon * 0.022, 0.0118 + moon * 0.03, 0.0175 + moon * 0.043);
  amb.r += day1 * 0.42 + dusk * 0.09;
  amb.g += day1 * 0.52 + dusk * 0.09;
  amb.b += day1 * 0.62 + dusk * 0.14;
  for (const o of [film.airUniforms, water.uniforms]) {
    o.uKeyDir.value.copy(keyDir);
    o.uKeyCol.value.copy(keyCol).multiplyScalar(sun > 0.02 ? 0.22 : 0.65);
    o.uAmb.value.copy(amb);
  }
  const calm = 1 - Math.min(1, w.wind / 7);
  // Diffuse sky through the north-facing glass. Keep a little blue in
  // the ironwork among the warmer pools from the hurricane lamps.
  north.uNorthCol.value.setRGB(.38 + day1 * .37, .65 + day1 * .21, 1)
    .multiplyScalar((.19 + moon * .38 + day1 * 1.65 + dusk * .15) * (1.1 - w.cloud * .36));
  film.airUniforms.uFog.value = (0.0011 + w.haze * 0.0019 + w.rain * 0.0035) * (1 - day1 * 0.45);
  film.airUniforms.uMist.value = 0.055 * calm * calm * w.haze * (1 - day1 * 0.7) * (1 - w.rain * 0.7);
  exposure = T.MathUtils.lerp(T.MathUtils.lerp(5.6, 4.6, Math.min(1, moon * 2)), 0.8, Math.max(day1, dusk * 0.55));
  scene.environment = sky.environment();
  // The eye at night sees more than the light meter: film gets the same from a sky lit a little stronger
  scene.environmentIntensity = T.MathUtils.lerp(3.2, 1, Math.max(day1, dusk));
  lit = { ...state };
  yard.invalidate();
  water.mirror.invalidate();
}

// Resize only on a real change. Even assigning a canvas its current dimensions
// resets its backing store on some browsers.
let resolution: Resolution = 'auto';
const output = new T.Vector2();
function fit() {
  const w = canvas.clientWidth || innerWidth,
    h = canvas.clientHeight || innerHeight;
  const capture = import.meta.env.DEV && hold.output;
  const [W, H] = capture || previewSize(w, h, devicePixelRatio, resolution);
  if (W !== output.x || H !== output.y) {
    gl.setSize(W, H, false);
    output.set(W, H);
  }
  const s = cadence.scale;
  film.resize(Math.round(W * s), Math.round(H * s), W, H);
  water.resize(film.size.x, film.size.y);
  yard.resize(film.size.x, film.size.y);
  camera.aspect = capture ? W / H : w / h;
}
export function lens() {
  // Super 35 gate: 24.9 mm wide; a taller window shows more above and below
  const wide = 2 * Math.atan(24.9 / 2 / film.look.lens),
    ref = 2.39;
  camera.fov = (2 * Math.atan(Math.tan(wide / 2) / Math.max(1.2, Math.min(camera.aspect, ref))) * 180) / Math.PI;
  camera.updateProjectionMatrix();
}
// The camera boat beside Avniye: it keeps its place while she turns, and the operator can still look and move
let riding = false;
let refreshLamps = true;
function ride(dt: number) {
  const was = ctx.loud.clone(),
    bow = ctx.bow;
  for (const f of ctx.ticks) f(time, dt);
  if (!riding) return;
  if (!walk.fly) return void (riding = false);
  const d = ctx.bow - bow,
    x = walk.at.x - was.x,
    z = walk.at.z - was.z;
  walk.at.set(ctx.loud.x + x * Math.cos(d) + z * Math.sin(d), walk.at.y, ctx.loud.z - x * Math.sin(d) + z * Math.cos(d));
  walk.yaw += d;
}
function pose(s: Shot) {
  riding = !!s.ride;
  if (s.ride) {
    const [right, ahead] = s.ride,
      f = [Math.sin(ctx.bow), Math.cos(ctx.bow)],
      x = ctx.loud.x - f[1] * right + f[0] * ahead,
      z = ctx.loud.z + f[0] * right + f[1] * ahead;
    s = { ...s, x, z, yaw: Math.atan2(x - ctx.loud.x, z - ctx.loud.z) + s.yaw };
  }
  walk.set(s.x, s.z, s.yaw, s.pitch ?? 0, s.y);
  if (s.lens) film.look.lens = s.lens;
  film.look.focus = s.focus ?? 8;
  film.look.aperture = s.aperture ?? 0;
}
export function go(s: Shot) {
  pose(s);
  refreshLamps = true;
  film.cut();
  cadence.reset();
  water.mirror.invalidate();
  yard.invalidate();
  if (s.day) state.day = s.day;
  if (s.hour !== undefined) state.hour = s.hour;
  if (s.day || s.hour !== undefined) apply();
}
// Remember a tracking camera in the launch's own frame. Restoring a world
// position after a rehearsal would leave the camera behind in the water.
function mark(): Shot {
  const { lens, focus, aperture } = film.look;
  const { x, y, z } = walk.at;
  const s: Shot = { name: '', note: '', x, y: walk.fly ? y : undefined, z, yaw: walk.yaw, pitch: walk.pitch, lens, focus, aperture };
  if (riding && walk.fly) {
    const dx = x - ctx.loud.x, dz = z - ctx.loud.z;
    const a = Math.sin(ctx.bow), b = Math.cos(ctx.bow);
    s.ride = [-b * dx + a * dz, a * dx + b * dz];
    s.yaw -= Math.atan2(dx, dz);
  }
  return s;
}

let rehearsal: { frame: number; take?: typeof takes[number]; restore: () => void } | undefined;
function preview(play: boolean, start = 0) {
  if (!play) {
    rehearsal?.restore();
    rehearsal = undefined;
    return;
  }
  if (rehearsal) return;
  const drift = sky.uniforms.uDrift.value;
  const old = { camera: mark(), state: { ...state }, bars: film.look.bars, iris, time, drift: drift.clone() };
  rehearsal = {
    frame: start,
    restore() {
      Object.assign(state, old.state);
      film.look.bars = old.bars;
      iris = old.iris;
      drift.copy(old.drift);
      time = shared.time.value = old.time;
      ride(0);
      go(old.camera);
      apply();
      document.body.classList.remove('screening');
    },
  };
  document.body.classList.add('screening');
  film.look.bars = 1;
  drift.set(0, 0);
  time = shared.time.value = 0;
  Object.assign(state, { day: 21, hour: 23.4, running: false, mood: 'record', moonbox: 0 });
  apply();
  // Resume a partial export with the same cloud drift as the complete cut.
  if (start > 0) sky.tick(0, start / 30, Math.hypot(...weather.vector), film.size.y / 900);
}
function playFrame(dt: number) {
  if (!rehearsal) return;
  const next = frameAt(rehearsal.frame + 1e-7);
  if (!next) return preview(false);
  if (rehearsal.take !== next.take) {
    go(next.pose);
    rehearsal.take = next.take;
    iris = adaptation();
  } else pose(next.pose);
  rehearsal.frame += dt * 30;
}
function adaptation() {
  return inHall(walk.at.x, walk.at.y, walk.at.z)
    ? T.MathUtils.lerp(1.5, 6, T.MathUtils.smoothstep(sky.now.sunAlt, -8, 8)) : 1;
}
// The eye opens under a roof
let iris = 1;
let time = 0,
  last = 0,
  ready = false;
let turn = 0;
// The shadows of moon and headlights are drawn when they have changed, from the coarse copies that throw them
const drawer = new T.PerspectiveCamera(1, 1, 0.01, 0.02),
  nothing = new T.WebGLRenderTarget(1, 1);
drawer.position.y = -500;
drawer.layers.enable(casts);
function moonlight() {
  if (!key.shadow.needsUpdate && !ctx.still.some((l) => l.shadow.needsUpdate)) return;
  for (const show of ctx.views) show();
  drawer.updateMatrixWorld();
  gl.setRenderTarget(nothing);
  gl.render(scene, drawer);
  water.uniforms.tMoon.value = key.shadow.map?.texture ?? null;
  water.uniforms.uMoonMat.value.copy(key.shadow.matrix);
}
export function draw(to: T.WebGLRenderTarget | null = null, screen?: T.Vector2, both = true) {
  gl.info.reset();
  lens();
  camera.updateMatrixWorld();
  moonlight();
  for (const show of ctx.views) show(camera);
  // Cull against the stable lens before sub-pixel jitter changes the matrix.
  // Keep the high-detail models farther into the frame for large negatives.
  // A change to live resolution must not make objects switch shape.
  const detail = film.gathered ? T.MathUtils.clamp(Math.sqrt(film.size.x / 1920), 1, 1.5) : 1;
  sortCrowds(camera, film.look.focus, film.blur(camera, 1920), detail);
  film.aim(camera);
  shared.camera.value.copy(camera.matrixWorld);
  const p = camera.position,
    inside = inHall(p.x, p.y, p.z);
  const wet = shared.wet.value > .12 && !inside && p.y > .1 && p.y < 14 && p.z < 60 && seesPlane(camera, 0, 34, -1, 150);
  // Include wave crests, the far shoreline and the view back through the
  // gate. A camera inside the hall can still look across the water.
  const bank = Math.abs(p.x) < 230 ? 31 : 12;
  const sea = seesPlane(camera, waterLevel + .14, bank, 1) || seesPlane(camera, waterLevel - .14, bank, 1);
  shared.poolOn.value = 0;
  shared.pool.value = null;
  ++turn;
  const frozen = film.gathered > 1;
  if (sea && !frozen) water.waves.update(gl);
  const reflectSea = sea && !frozen && (both || water.mirror.due(camera, turn, 3));
  const reflectYard = wet && !frozen && (both || yard.due(camera, turn, 8));
  // Alternate only when both need work. After a cut, fill both targets at once.
  const alternate = !both && reflectSea && reflectYard && !water.mirror.empty && !yard.empty;
  if (reflectSea && (!alternate || turn % 2))
    water.draw(gl, scene, camera, turn);
  if (wet) {
    if (reflectYard && (!alternate || !(turn % 2))) {
      water.mesh.visible = false;
      yard.draw(gl, scene, camera, turn);
      water.mesh.visible = true;
    }
    shared.pool.value = yard.target.texture;
    shared.poolMat.value.copy(yard.matrix);
    shared.poolOn.value = 1;
  }
  gl.setRenderTarget(film.scene);
  water.mesh.visible = sea;
  gl.render(scene, camera);
  water.mesh.visible = true;
  film.look.exposure = exposure * iris * Math.pow(2, stops.value);
  film.develop(camera, key, to, screen ?? output);
}
const sound = new Sound();
walk.onStep = (v) => sound.step(v, camera.position);
// A still at the width asked for, in the shape of the window or of the film frame
export async function still(wide: number) {
  if (hold.pause) throw new Error('Finish the current capture before taking a still.');
  const ratio = film.look.bars ? 2.39 : canvas.clientWidth / canvas.clientHeight,
    tall = Math.round(wide / Math.max(1, ratio)),
    w = Math.round(wide * Math.min(1, ratio)),
    was = { aspect: camera.aspect, bars: film.look.bars, position: camera.position.clone(), samples: film.samples },
    screen = new T.Vector2(w, tall),
    px = new Uint8ClampedArray(w * tall * 4),
    to = new T.WebGLRenderTarget(w, tall, { type: T.UnsignedByteType, depthBuffer: false });
  try {
    hold.pause = true;
    film.look.bars = 0;
    camera.aspect = ratio;
    film.resize(w, tall);
    water.resize(w, tall);
    yard.resize(w, tall);
    film.samples = film.look.aperture ? 64 : 32;
    for (film.gathered = 1; film.gathered <= film.samples; ++film.gathered) {
      camera.position.copy(was.position);
      draw(to, screen);
      if (film.gathered < film.samples && film.gathered % batchSize === 0)
        await finishBatch(gl.getContext() as WebGL2RenderingContext);
    }
    gl.readRenderTargetPixels(to, 0, 0, w, tall, px);
    if (gl.getContext().isContextLost()) throw new Error('The WebGL context was lost during capture.');
  } finally {
    hold.pause = false;
    film.gathered = 0;
    film.samples = was.samples;
    gl.setRenderTarget(null);
    to.dispose();
    film.look.bars = was.bars;
    camera.position.copy(was.position);
    camera.aspect = was.aspect;
    camera.updateMatrixWorld();
    film.cut();
    fit();
    lens();
    yard.invalidate();
    water.mirror.invalidate();
    cadence.reset();
  }
  const c = document.createElement('canvas'),
    flipped = new ImageData(w, tall);
  c.width = w;
  c.height = tall;
  for (let y = 0; y < tall; ++y) flipped.data.set(px.subarray(y * w * 4, (y + 1) * w * 4), (tall - 1 - y) * w * 4);
  for (let i = 3; i < flipped.data.length; i += 4) flipped.data[i] = 255;
  c.getContext('2d')!.putImageData(flipped, 0, 0);
  const blob = await new Promise<Blob>((resolve, reject) => c.toBlob((b) => b ? resolve(b) : reject(new Error('PNG encoding failed')), 'image/png')),
    a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `feshane-${state.day}-october-1920-${Math.floor(state.hour)}h${String(Math.round((state.hour % 1) * 60)).padStart(2, '0')}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export const stops = { value: 0 };
export const hold = { on: false, pause: false, output: undefined as [number, number] | undefined };
// Time on the graphics card, where the browser tells it
const clock = import.meta.env.DEV ? (() => {
  const g = gl.getContext() as WebGL2RenderingContext,
    ext = g.getExtension('EXT_disjoint_timer_query_webgl2');
  let open: WebGLQuery | null = null,
    waiting: WebGLQuery | null = null,
    value = 0;
  return {
    begin() {
      if (!ext || waiting) return;
      open = g.createQuery();
      g.beginQuery(ext.TIME_ELAPSED_EXT, open!);
    },
    end() {
      if (!open) return;
      g.endQuery(ext.TIME_ELAPSED_EXT);
      waiting = open;
      open = null;
    },
    ms() {
      if (!waiting || !g.getQueryParameter(waiting, g.QUERY_RESULT_AVAILABLE)) return 0;
      value = g.getQueryParameter(waiting, g.QUERY_RESULT) / 1e6;
      g.deleteQuery(waiting);
      waiting = null;
      return value;
    },
    get last() {
      return value;
    },
  };
})() : undefined;
function tick(now: number) {
  requestAnimationFrame(tick);
  if (ready && !document.hidden && !hold.pause) step(now, (now - last) / 1000);
  last = now;
}
function step(now: number, raw: number) {
  const dt = Math.min(0.05, raw);
  time = rehearsal ? rehearsal.frame / 30 : time + dt;
  shared.time.value = time;
  if (state.running) {
    state.hour += dt / 60;
    if (state.hour >= 24) {
      state.hour -= 24;
      state.day = Math.min(31, state.day + 1);
    }
    // A real second advances a simulated minute. Rebuild the environment and
    // shadow map periodically, keeping the clock and the light in step.
    if (!lit || state.day !== lit.day || Math.abs(state.hour - lit.hour) >= 1 / 60) apply();
  }
  ride(dt);
  playFrame(dt);
  // The lens is on the dolly during a take, independent of movement keys.
  walk.tick(rehearsal ? 0 : dt);
  scene.updateMatrixWorld();
  lamps.tick(time, camera.position);
  lamps.renew(gl, scene, camera.position, refreshLamps);
  refreshLamps = false;
  lamps.launch(gl, scene, ctx.launch, keyDir);
  sky.tick(time, dt, Math.hypot(...weather.vector), film.size.y / 900);
  rain.tick();
  sound.tick(camera, ctx.loud, weather, dt);
  const under = adaptation();
  iris *= Math.pow(under / iris, 1 - Math.exp(-dt * 1.6));
  fit();
  clock?.begin();
  draw(null, undefined, film.gathered === 1);
  clock?.end();
  clock?.ms();
  cadence.sample(raw * 1000, !hold.on);
  if (!rehearsal && !hold.pause && Math.floor(now / 1000) !== Math.floor((now - raw * 1000) / 1000)) keep();
}
const place = 'feshane.place';
function keep() {
  sessionStorage.setItem(place, JSON.stringify({ ...mark(), day: state.day, hour: state.hour, mood: state.mood, moonbox: state.moonbox }));
}
// The initial view faces inland. Prepare the wave field and the distant
// skyline under the loading screen so the first water and dawn cuts run
// on time. Use the actual light of each shot, including daylight-only birds.
function warmViews() {
  const saved = mark(), light = { ...state }, size = new T.Vector2(320, 134);
  try {
    camera.aspect = size.x / size.y;
    film.resize(size.x, size.y);
    water.resize(size.x, size.y);
    yard.resize(size.x, size.y);
    for (const shot of [shots[3], shots[11]]) {
      go(shot);
      walk.tick(0);
      lamps.tick(time, camera.position);
      draw(nothing, size);
    }
  } finally {
    gl.setRenderTarget(null);
    Object.assign(state, light);
    apply();
    go(saved);
    walk.tick(0);
    fit();
  }
}
const loading = document.querySelector('#loading')!,
  said = document.querySelector('#step')!,
  bar = document.querySelector<HTMLProgressElement>('#done')!;
let failed = false;
function fail(message: string) {
  if (failed) return;
  failed = true;
  ready = false;
  loading.classList.remove('away');
  document.body.classList.remove('screening');
  document.body.classList.add('clean');
  said.textContent = message;
  const retry = document.createElement('a');
  retry.href = location.href;
  retry.textContent = 'Reload scene';
  bar.replaceWith(retry);
}
canvas.addEventListener('webglcontextlost', () => fail('The browser lost the graphics connection.'));

async function open() {
  const pause = async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
    if (failed || gl.getContext().isContextLost()) throw new Error('Graphics context lost during loading.');
  };
  await loadScans((k) => ((said.textContent = 'Unpacking stone, wood and iron'), (bar.value = k * 0.3)));
  await loadModels((k) => ((said.textContent = 'Fetching the arms and the stores'), (bar.value = 0.3 + k * 0.1)));
  await pause();
  for (const [i, [name, build]] of steps.entries()) {
    said.textContent = name;
    bar.value = 0.4 + (0.35 * i) / steps.length;
    await pause();
    const t = performance.now();
    await build(ctx);
    if (import.meta.env.DEV) console.info(name, Math.round(performance.now() - t), 'ms');
  }
  dropModelPictures();
  said.textContent = 'Setting the sky';
  bar.value = .75;
  await pause();
  // The boats are modelled around (0,0,0). Moor them before baking the
  // stationary lanterns or their hulls cast giant shadows through the gate.
  ride(0);
  scene.updateMatrixWorld();
  const light = probes.load(`${import.meta.env.BASE_URL}light.bin`);
  const was = sessionStorage.getItem(place);
  if (was) {
    const s = JSON.parse(was);
    Object.assign(state, { mood: s.mood ?? 'record', moonbox: s.moonbox ?? 0 });
    go(s);
  } else {
    go(shots[0]);
    apply();
  }
  // Compile for the same offscreen colour space as draw(). Compiling for
  // the canvas instead creates a second set of unused shader programs.
  gl.setRenderTarget(nothing);
  const programs = gl.compileAsync(scene, camera);
  gl.setRenderTarget(null);
  castNorth(gl, scene);
  said.textContent = 'Lighting the lamps';
  await lamps.cast(gl, scene, async fraction => {
    bar.value = .78 + .14 * fraction;
    if (quality.mobile) await finishBatch(gl.getContext() as WebGL2RenderingContext);
    else await pause();
  });
  said.textContent = 'Preparing the camera';
  bar.value = .93;
  await Promise.all([light, programs]);
  await pause();
  // On mobile, leave the two extra camera angles until they are visited.
  if (quality.mobile) fit();
  else warmViews();
  said.textContent = 'Developing the first frame';
  bar.value = .97;
  await pause();
  step(performance.now(), 0);
  await finishBatch(gl.getContext() as WebGL2RenderingContext);
  if (failed) return;
  interfaceOf({
    walk, film, canvas, state, stops, sound, weather: () => weather, apply, go, still, preview,
    playing: () => !!rehearsal,
    pullFocus: (x, y) => film.pullFocus(camera, x, y),
    playback: () => cadence.fps,
    resolution: (mode) => {
      resolution = mode;
      hold.on = mode !== 'auto';
      cadence.scale = resolutions[mode].scale;
      cadence.reset();
      fit();
    },
  });
  bar.value = 1;
  ready = true;
  last = performance.now();
  loading.classList.add('away');
}
// Measures the bounced light again, after walls or lamps have moved. The result belongs in public/light.bin
async function measure(bounces = 3) {
  const was = {
    env: scene.environmentIntensity, pause: hold.pause, sky: north.uNorthCol.value.clone(),
    probe: probes.uniforms.uProbe.value, levels: lamps.all.map(l => l.level),
    pool: shared.poolOn.value, time: shared.time.value,
  };
  hold.pause = true;
  try {
    for (const show of ctx.views) show();
    // Only the steady component is stored. The sky, the moving lights
    // and their fluctuations are evaluated again at playback.
    scene.environmentIntensity = 0;
    north.uNorthCol.value.setScalar(0);
    probes.uniforms.uProbe.value = 0;
    shared.poolOn.value = 0;
    shared.time.value = 0;
    lamps.all.forEach(l => l.level = l.on ? 0 : 1);
    countLamps(true);
    const out = await probes.measure(gl, scene, lamps, bounces, (s) => console.info(s));
    if (import.meta.env.DEV) {
      const result = await fetch('/keep/light.bin', { method: 'POST', body: new Blob([out]) });
      if (!result.ok) throw new Error(`Saving light.bin failed (${result.status})`);
    }
    return out.length;
  } finally {
    countLamps(false);
    scene.environmentIntensity = was.env;
    north.uNorthCol.value.copy(was.sky);
    probes.uniforms.uProbe.value = was.probe;
    shared.poolOn.value = was.pool;
    shared.time.value = was.time;
    lamps.all.forEach((l, i) => l.level = was.levels[i]);
    lamps.gather(camera.position);
    for (const show of ctx.views) show(camera);
    hold.pause = was.pause;
    film.cut();
    cadence.reset();
  }
}
requestAnimationFrame(tick);
void open().catch(error => {
  console.error(error);
  fail('Could not open the scene.');
});
if (import.meta.env.DEV) Object.assign(window, { feshane: {
  walk, film, sound, still, ctx, probes, countLamps, measure, state, apply, go, shots, stops,
  gl, scene, camera, lamps, water, key, sky, draw, hold, mark, preview, totalFrames,
  playing: () => !!rehearsal, takeAt: (frame: number) => frameAt(frame)?.take,
  advance: (dt = 1 / 30) => step(performance.now(), dt),
  run: (n = 30) => { for (let i = 0; i < n; ++i) step(performance.now(), .05); return ready; },
  fix: (v: number) => { cadence.scale = v; },
  info: () => ({ calls: gl.info.render.calls, tris: gl.info.render.triangles, size: film.size.toArray(), scale: cadence.scale, fps: cadence.fps, gpu: clock?.last ?? 0 }),
} });
