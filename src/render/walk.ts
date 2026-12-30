// A camera operator on foot. Drag or lock the pointer to look, walk with W A S D, and lift off with F for a crane.
import * as T from 'three';

export interface Solid {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y0: number;
  y1: number;
}
export const solids: Solid[] = [];
export const solid = (x0: number, x1: number, z0: number, z1: number, y1 = 9, y0 = -2) => solids.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1 });
// A thing that stands at an angle, as a row of small squares
export function solidTurned(x: number, z: number, w: number, d: number, turn: number, y1 = 2.5) {
  const n = Math.max(1, Math.round(Math.max(w, d) / Math.max(0.6, Math.min(w, d)))),
    long = w > d;
  for (let i = 0; i < n; ++i) {
    const t = ((i + 0.5) / n - 0.5) * (long ? w : d),
      half = Math.min(w, d) / 2,
      px = x + (long ? Math.cos(turn) * t : Math.sin(turn) * t),
      pz = z + (long ? -Math.sin(turn) * t : Math.cos(turn) * t);
    solid(px - half, px + half, pz - half, pz + half, y1);
  }
}
export const decks: { x0: number; x1: number; z0: number; z1: number; y: number }[] = [];
export const bounds = { x0: -245, x1: 110, z0: -92, z1: 32.4 };

export class Walk {
  yaw = 0;
  pitch = 0;
  fly = false;
  low = false;
  readonly at = new T.Vector3(0, 0, 20);
  private keys = new Set<string>();
  private stick = new T.Vector2();
  private speed = new T.Vector3();
  private eye = 1.68;
  private bob = 0;
  private camera: T.PerspectiveCamera;
  private canvas: HTMLCanvasElement;
  private ground: (x: number, z: number) => number;
  busy = false;
  onStep?: (hard: number) => void;
  onMove?: () => void;
  constructor(camera: T.PerspectiveCamera, canvas: HTMLCanvasElement, ground: (x: number, z: number) => number) {
    this.camera = camera;
    this.canvas = canvas;
    this.ground = ground;
    camera.rotation.order = 'YXZ';
    let from: { id: number; x: number; y: number } | undefined;
    canvas.addEventListener('pointerdown', (e) => {
      if (from) return;
      from = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
      canvas.focus();
    });
    const turn = (dx: number, dy: number) => {
      const k = 0.0021 * (camera.fov / 45);
      this.yaw -= dx * k;
      this.pitch = T.MathUtils.clamp(this.pitch - dy * k, -1.45, 1.45);
      this.onMove?.();
    };
    canvas.addEventListener('pointermove', (e) => {
      if (document.pointerLockElement === canvas) turn(e.movementX, e.movementY);
      else if (from?.id === e.pointerId) {
        turn(e.clientX - from.x, e.clientY - from.y);
        from.x = e.clientX;
        from.y = e.clientY;
      }
    });
    // Lifting the walking thumb must not end a simultaneous look gesture.
    const endLook = (e: PointerEvent) => {
      if (e.pointerId === from?.id) from = undefined;
    };
    canvas.addEventListener('pointerup', endLook);
    canvas.addEventListener('pointercancel', endLook);
    canvas.addEventListener('lostpointercapture', endLook);
    addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement).closest?.('input,select,textarea')) return;
      if (e.metaKey || e.ctrlKey) return;
      this.keys.add(e.code);
      if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => {
      from = undefined;
      this.keys.clear();
    });
  }
  bindStick(pad: HTMLElement) {
    const knob = pad.querySelector('span')!;
    let id: number | undefined, x = 0, y = 0, radius = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x, dy = e.clientY - y;
      const distance = Math.hypot(dx, dy);
      // A small dead zone lets the thumb rest on the centre without drifting.
      const amount = T.MathUtils.clamp((distance - 5) / (radius - 5), 0, 1);
      this.stick.set(dx, -dy).setLength(amount);
      knob.style.transform = `translate(${this.stick.x * radius}px, ${-this.stick.y * radius}px)`;
    };
    const stop = () => {
      id = undefined;
      this.stick.set(0, 0);
      knob.style.transform = '';
      pad.classList.remove('moving');
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId === id) stop();
    };
    pad.addEventListener('pointerdown', e => {
      if (id !== undefined) return;
      const box = pad.getBoundingClientRect();
      x = box.left + box.width / 2;
      y = box.top + box.height / 2;
      radius = (box.width - knob.offsetWidth) / 2;
      id = e.pointerId;
      pad.setPointerCapture(id);
      pad.classList.add('moving');
      move(e);
    });
    pad.addEventListener('pointermove', move);
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);
    pad.addEventListener('lostpointercapture', end);
    addEventListener('blur', stop);
    document.addEventListener('visibilitychange', stop);
    return stop;
  }
  lock() {
    try {
      (this.canvas.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.(() => {});
    } catch {
      // The pane may not allow it; dragging works everywhere
    }
  }
  set(x: number, z: number, yaw: number, pitch = 0, height?: number) {
    this.at.set(x, height === undefined ? floorAt(x, z) : height, z);
    this.fly = height !== undefined;
    this.eye = this.fly ? 0 : this.low ? 0.75 : 1.68;
    this.yaw = yaw;
    this.pitch = pitch;
    this.speed.set(0, 0, 0);
  }
  tick(dt: number) {
    const k = this.keys,
      f = this.stick.y + (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0),
      r = this.stick.x + (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0),
      u = (k.has('KeyE') || k.has('Space') ? 1 : 0) - (k.has('KeyQ') ? 1 : 0),
      fast = k.has('ShiftLeft') || k.has('ShiftRight'),
      pace = this.fly ? (fast ? 28 : 7) : fast ? 4.6 : 1.55,
      s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      want = new T.Vector3(r * c - f * s, 0, -r * s - f * c);
    if (f || r || u) this.onMove?.();
    if (want.lengthSq() > 1) want.normalize();
    want.multiplyScalar(pace);
    if (this.fly) want.y = u * pace + f * pace * Math.sin(this.pitch);
    this.speed.lerp(want, 1 - Math.exp(-dt * (this.fly ? 3 : 9)));
    const { at, speed } = this;
    if (this.fly) {
      at.addScaledVector(speed, dt);
      at.y = Math.max(at.y, this.ground(at.x, at.z));
      this.eye += (0 - this.eye) * Math.min(1, dt * 6);
      if (Math.abs(this.eye) < 0.001) this.eye = 0;
    } else {
      const nx = at.x + speed.x * dt,
        nz = at.z + speed.z * dt;
      if (free(nx, at.z, at.y)) at.x = nx;
      else speed.x = 0;
      if (free(at.x, nz, at.y)) at.z = nz;
      else speed.z = 0;
      const y = floorAt(at.x, at.z);
      at.y += (y - at.y) * Math.min(1, dt * 12);
      const go = Math.hypot(speed.x, speed.z),
        was = this.bob;
      this.bob += go * dt * (fast ? 0.62 : 0.72);
      if (Math.floor(was) !== Math.floor(this.bob)) this.onStep?.(go);
      const tall = k.has('KeyC') || this.low ? 0.75 : 1.68;
      this.eye += (tall - this.eye) * Math.min(1, dt * 7);
    }
    const sway = this.fly ? 0 : Math.sin(this.bob * Math.PI * 2) * 0.016 * Math.min(1, speed.length());
    this.camera.position.set(at.x, at.y + this.eye + sway, at.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }
}
export function floorAt(x: number, z: number) {
  for (const d of decks) if (x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1) return d.y;
  return 0;
}
function free(x: number, z: number, y: number) {
  const r = 0.28,
    onDeck = decks.some((d) => x > d.x0 + 0.1 && x < d.x1 - 0.1 && z > d.z0 - 0.4 && z < d.z1 - 0.1);
  if (!onDeck && (x < bounds.x0 || x > bounds.x1 || z < bounds.z0 || z > bounds.z1)) return false;
  for (const s of solids) if (x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r && y + 1.5 > s.y0 && y + 0.35 < s.y1) return false;
  return true;
}
