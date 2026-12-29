import * as T from 'three';
import { Film } from './render/film.ts';
import { casts, Lamps } from './render/lamps.ts';
import { countLamps, dropScans, layGround, loadScans, openWorkshop, shared } from './render/materials.ts';
import { Probes } from './render/probes.ts';
import { loadModels, sortCrowds } from './render/models.ts';
import { Rain } from './render/rain.ts';
import { Sky } from './render/sky.ts';
import { Walk } from './render/walk.ts';
import { Water } from './render/water.ts';
import { Mirror } from './render/mirror.ts';
import { report, type Mood, type Report } from './weather.ts';
import { inHall, waterLevel } from './site.ts';
import { steps, type Context } from './world.ts';
import { shots, type Shot } from './shots.ts';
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
  walk = new Walk(camera, canvas),
  rain = new Rain(lamps, film.airUniforms.uAmb, film.airUniforms.uKeyCol),
  yard = new Mirror(0, 0.5, true),
  key = new T.DirectionalLight(0xffffff, 1);
openWorkshop(gl, lamps, probes);
key.castShadow = true;
key.shadow.mapSize.set(4096, 4096);
key.shadow.camera.left = key.shadow.camera.bottom = -112;
key.shadow.camera.right = key.shadow.camera.top = 112;
key.shadow.camera.near = 10;
key.shadow.camera.far = 520;
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.05;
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
const ctx: Context = { scene, lamps, rain, gl, ticks: [], noise: sky.uniforms.uNoise.value!, air: film.airUniforms, loud: new T.Vector3(), bow: 0, still: [], boats: water.uniforms.uBoat.value, spots: [0, 1].map((i) => ({ pos: film.airUniforms.uSpotPos.value[i], dir: film.airUniforms.uSpotDir.value[i], col: film.airUniforms.uSpotCol.value[i] })) };

const keyDir = new T.Vector3(),
  keyCol = new T.Color(),
  amb = new T.Color();
let exposure = 5;
export function apply() {
  const { day, hour, mood, moonbox } = state;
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
  film.airUniforms.uFog.value = (0.0011 + w.haze * 0.0019 + w.rain * 0.0035) * (1 - day1 * 0.45);
  film.airUniforms.uMist.value = 0.055 * calm * calm * w.haze * (1 - day1 * 0.7) * (1 - w.rain * 0.7);
  exposure = T.MathUtils.lerp(T.MathUtils.lerp(5.6, 4.6, Math.min(1, moon * 2)), 0.8, Math.max(day1, dusk * 0.55));
  scene.environment = sky.environment();
  // The eye at night sees more than the light meter: film gets the same from a sky lit a little stronger
  scene.environmentIntensity = T.MathUtils.lerp(3.2, 1, Math.max(day1, dusk));
  for (const l of ctx.still) l.shadow.needsUpdate = true;
}

// The picture holds its rate: resolution follows the time a frame takes
let scale = 0.75,
  slow = 0,
  quick = 0;
const cap = 2900000;
function fit() {
  const w = canvas.clientWidth || innerWidth,
    h = canvas.clientHeight || innerHeight,
    ratio = Math.min(devicePixelRatio, 2),
    k = Math.min(1, Math.sqrt(cap / (w * h * ratio * ratio))) * ratio;
  gl.setSize(Math.round(w * k), Math.round(h * k), false);
  const s = scale;
  film.resize(Math.round(w * k * s), Math.round(h * k * s), Math.round(w * k), Math.round(h * k));
  water.resize(film.size.x, film.size.y);
  yard.resize(film.size.x, film.size.y);
  camera.aspect = w / h;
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
export function go(s: Shot) {
  riding = !!s.ride;
  if (s.ride) {
    const [right, ahead] = s.ride,
      f = [Math.sin(ctx.bow), Math.cos(ctx.bow)],
      x = ctx.loud.x - f[1] * right + f[0] * ahead,
      z = ctx.loud.z + f[0] * right + f[1] * ahead;
    s = { ...s, x, z, yaw: Math.atan2(x - ctx.loud.x, z - ctx.loud.z) + s.yaw };
  }
  walk.set(s.x, s.z, s.yaw, s.pitch ?? 0, s.y);
  film.cut();
  if (s.lens) film.look.lens = s.lens;
  if (s.day) state.day = s.day;
  if (s.hour !== undefined) state.hour = s.hour;
  if (s.day || s.hour !== undefined) apply();
}
// The eye opens under a roof
let iris = 1;
let time = 0,
  last = 0,
  ready = false;
let turn = 0;
// Whether a level plane shows in the picture, on the side of the quay where it lies
const ray = new T.Vector3();
function shows(level: number, there: (x: number, z: number) => boolean) {
  const p = camera.position;
  for (let i = 0; i <= 10; ++i)
    for (let j = 0; j <= 8; ++j) {
      ray.set(i / 5 - 1, j / 4 - 1, 0.5).unproject(camera).sub(p).normalize();
      if (Math.abs(ray.y) < 1e-5 || (level - p.y) / ray.y < 0) continue;
      const t = Math.min(4000, (level - p.y) / ray.y);
      if (there(p.x + ray.x * t, p.z + ray.z * t)) return true;
    }
  return false;
}
// The shadows of moon and headlights are drawn when they have changed, from the coarse copies that throw them
const drawer = new T.PerspectiveCamera(1, 1, 0.01, 0.02),
  nothing = new T.WebGLRenderTarget(1, 1);
drawer.position.y = -500;
drawer.layers.enable(casts);
function moonlight() {
  if (!key.shadow.needsUpdate && !ctx.still.some((l) => l.shadow.needsUpdate)) return;
  drawer.updateMatrixWorld();
  gl.setRenderTarget(nothing);
  gl.render(scene, drawer);
}
export function draw(to: T.WebGLRenderTarget | null = null, screen?: T.Vector2, both = true) {
  gl.info.reset();
  lens();
  camera.updateMatrixWorld();
  film.aim(camera);
  shared.camera.value.copy(camera.matrixWorld);
  sortCrowds(camera);
  moonlight();
  const p = camera.position,
    inside = inHall(p.x, p.y, p.z);
  const wet = !inside && p.y > 0.1 && p.y < 14 && p.z < 60 && shows(0, (x, z) => z < 34 && Math.hypot(x - p.x, z - p.z) < 150),
    sea = (!inside || p.z > -3) && shows(waterLevel, (x, z) => z > 31 || Math.abs(x) > 250);
  shared.poolOn.value = 0;
  shared.pool.value = null;
  // Two mirrors, drawn by turns: each is one frame old at most
  turn ^= 1;
  if (sea && (both || turn)) water.draw(gl, scene, camera);
  if (wet) {
    if (both || !turn) {
      water.mesh.visible = false;
      yard.draw(gl, scene, camera);
      water.mesh.visible = true;
    }
    shared.pool.value = yard.target.texture;
    shared.poolMat.value.copy(yard.matrix);
    shared.poolOn.value = 1;
  }
  gl.setRenderTarget(film.scene);
  gl.clear();
  gl.render(scene, camera);
  film.look.exposure = exposure * iris * Math.pow(2, stops.value);
  film.develop(camera, key, to, screen ?? gl.getDrawingBufferSize(new T.Vector2()));
}
const sound = new Sound();
walk.onStep = (v) => sound.step(v, camera.position);
// A still at the width asked for, in the shape of the window or of the film frame
export async function still(wide: number) {
  const ratio = film.look.bars ? 2.39 : canvas.clientWidth / canvas.clientHeight,
    tall = Math.round(wide / Math.max(1, ratio)),
    w = Math.round(tall * ratio),
    was = { aspect: camera.aspect, bars: film.look.bars },
    to = new T.WebGLRenderTarget(w, tall, { type: T.UnsignedByteType, depthBuffer: false });
  film.look.bars = 0;
  camera.aspect = ratio;
  film.resize(w, tall);
  water.resize(w, tall);
  yard.resize(w, tall);
  for (film.gathered = 1; film.gathered <= 32; ++film.gathered) draw(to, new T.Vector2(w, tall));
  film.gathered = 0;
  film.cut();
  const px = new Uint8ClampedArray(w * tall * 4);
  gl.readRenderTargetPixels(to, 0, 0, w, tall, px);
  to.dispose();
  gl.setRenderTarget(null);
  film.look.bars = was.bars;
  camera.aspect = was.aspect;
  const c = document.createElement('canvas'),
    flipped = new ImageData(w, tall);
  c.width = w;
  c.height = tall;
  for (let y = 0; y < tall; ++y) flipped.data.set(px.subarray(y * w * 4, (y + 1) * w * 4), (tall - 1 - y) * w * 4);
  for (let i = 3; i < flipped.data.length; i += 4) flipped.data[i] = 255;
  c.getContext('2d')!.putImageData(flipped, 0, 0);
  const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png')),
    a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `feshane-${state.day}-october-1920-${Math.floor(state.hour)}h${String(Math.round((state.hour % 1) * 60)).padStart(2, '0')}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export const stops = { value: 0 };
export const hold = { on: false, pause: false };
// Time on the graphics card, where the browser tells it
const clock = (() => {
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
})();
function tick(now: number) {
  requestAnimationFrame(tick);
  if (ready && !document.hidden && !hold.pause) step(now, (now - last) / 1000);
  last = now;
}
function step(now: number, raw: number) {
  const dt = Math.min(0.05, raw);
  time += dt;
  shared.time.value = time;
  if (state.running) {
    state.hour += dt / 60;
    if (state.hour >= 24) {
      state.hour -= 24;
      state.day = Math.min(31, state.day + 1);
    }
  }
  ride(dt);
  walk.tick(dt);
  scene.updateMatrixWorld();
  lamps.tick(time, camera.position);
  lamps.renew(gl, scene, camera.position);
  sky.tick(time, dt, Math.hypot(...weather.vector), film.size.y / 900);
  rain.tick();
  sound.tick(camera, ctx.loud, weather, dt);
  const under = inHall(...camera.position.toArray()) ? T.MathUtils.lerp(1.5, 6, T.MathUtils.smoothstep(sky.now.sunAlt, -8, 8)) : 1;
  iris *= Math.pow(under / iris, 1 - Math.exp(-dt * 1.6));
  fit();
  clock.begin();
  draw(null, undefined, false);
  clock.end();
  // Resolution follows the time the graphics card needs, not the rate of the window
  const ms = clock.ms();
  if (ms && !hold.on) {
    slow = ms > 34 ? slow + 1 : 0;
    quick = ms < 20 ? quick + 1 : 0;
    if (slow > 20 && scale > 0.5) ((scale = Math.max(0.5, scale * 0.92)), (slow = 0));
    if (quick > 90 && scale < 1) ((scale = Math.min(1, scale * 1.08)), (quick = 0));
  }
  if (Math.floor(now / 1000) !== Math.floor((now - raw * 1000) / 1000)) keep();
}
const place = 'feshane.place';
function keep() {
  sessionStorage.setItem(place, JSON.stringify({ x: walk.at.x, y: walk.fly ? walk.at.y : undefined, z: walk.at.z, yaw: walk.yaw, pitch: walk.pitch, lens: film.look.lens, day: state.day, hour: state.hour, mood: state.mood, moonbox: state.moonbox }));
}
async function open() {
  const loading = document.querySelector('#loading')!,
    said = document.querySelector('#step')!,
    bar = document.querySelector<HTMLProgressElement>('#done')!;
  const pause = () => new Promise((r) => setTimeout(r, 0));
  await loadScans((k) => ((said.textContent = 'Unpacking stone, wood and iron'), (bar.value = k * 0.3)));
  await loadModels((k) => ((said.textContent = 'Fetching the arms and the stores'), (bar.value = 0.3 + k * 0.1)));
  await pause();
  layGround();
  for (const [i, [name, build]] of steps.entries()) {
    said.textContent = name;
    bar.value = 0.4 + (0.6 * i) / steps.length;
    await pause();
    const t = performance.now();
    await build(ctx);
    if (import.meta.env.DEV) console.info(name, Math.round(performance.now() - t), 'ms');
  }
  said.textContent = 'Lighting the lamps';
  bar.value = 1;
  await pause();
  dropScans();
  scene.updateMatrixWorld();
  lamps.cast(gl, scene);
  await probes.load(`${import.meta.env.BASE_URL}light.bin`);
  const was = sessionStorage.getItem(place);
  if (was) {
    const s = JSON.parse(was);
    Object.assign(state, { mood: s.mood ?? 'record', moonbox: s.moonbox ?? 0 });
    go(s);
  } else go(shots[0]);
  apply();
  interfaceOf({ walk, film, canvas, state, stops, sound, weather: () => weather, apply, go, still });
  ready = true;
  last = performance.now();
  loading.classList.add('away');
}
// Measures the bounced light again, after walls or lamps have moved. The result belongs in public/light.bin
async function measure(bounces = 3) {
  const was = { env: scene.environmentIntensity, pause: hold.pause };
  hold.pause = true;
  scene.environmentIntensity = 0;
  countLamps(true);
  const out = await probes.measure(gl, scene, lamps, bounces, (s) => console.info(s));
  countLamps(false);
  scene.environmentIntensity = was.env;
  hold.pause = was.pause;
  if (import.meta.env.DEV) await fetch('/keep/light.bin', { method: 'POST', body: new Blob([out]) });
  return out.length;
}
requestAnimationFrame(tick);
void open();
if (import.meta.env.DEV) Object.assign(window, { feshane: { walk, film, sound, still, ctx, probes, countLamps, measure, state, apply, go, shots, stops, gl, scene, camera, lamps, water, key, sky, draw, hold, run: (n = 30) => { for (let i = 0; i < n; ++i) step(performance.now(), 1); return ready; }, fix: (v: number) => { scale = v; }, info: () => ({ calls: gl.info.render.calls, tris: gl.info.render.triangles, size: film.size.toArray(), scale, gpu: clock.last }) } });
