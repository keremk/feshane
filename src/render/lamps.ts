// Lanterns, stove fires and headlamps. The graphics card lights with the nearest few; the others stay as glowing glass.
import * as T from 'three';

export interface Lamp {
  at: T.Vector3;
  color: T.Color;
  // Candela, in the units of the scene
  power: number;
  reach: number;
  room: 0 | 1;
  flicker: number;
  // Moves with a boat
  on?: T.Object3D;
  local?: T.Vector3;
  shadow?: boolean;
  level: number;
  lit: boolean;
}
export const flame = 0xffa856;
export const poolSize = 7;
export const airSize = 12;
export class Lamps {
  readonly all: Lamp[] = [];
  private pool: T.PointLight[] = [];
  private held: (Lamp | undefined)[] = [];
  private key: { lamp: Lamp; light: T.PointLight }[] = [];
  readonly air = {
    uLampPos: { value: Array.from({ length: airSize }, () => new T.Vector4()) },
    uLampCol: { value: Array.from({ length: airSize }, () => new T.Vector4()) },
  };
  private scene: T.Scene;
  constructor(scene: T.Scene) {
    this.scene = scene;
    for (let i = 0; i < poolSize; ++i) {
      const l = new T.PointLight(0xffffff, 0, 20, 2);
      l.layers.enable(1);
      scene.add(l);
      this.pool.push(l);
      this.held.push(undefined);
    }
  }
  add(at: [number, number, number], power = 3, o: Partial<Omit<Lamp, 'at' | 'color'>> & { color?: number } = {}) {
    const lamp: Lamp = {
      at: new T.Vector3(...at),
      power,
      reach: o.reach ?? 9 + power * 2.2,
      room: o.room ?? 0,
      flicker: o.flicker ?? 0.12,
      on: o.on,
      local: o.on ? new T.Vector3(...at) : undefined,
      shadow: o.shadow,
      level: 1,
      lit: true,
      color: new T.Color(o.color ?? flame),
    };
    this.all.push(lamp);
    if (lamp.shadow) {
      const light = new T.PointLight(lamp.color, power, lamp.reach, lamp.room ? 12 : 2);
      light.position.copy(lamp.at);
      light.castShadow = true;
      light.shadow.mapSize.set(1024, 1024);
      light.shadow.camera.near = 0.12;
      light.shadow.camera.far = lamp.reach;
      light.shadow.bias = -0.006;
      light.shadow.normalBias = 0.07;
      light.shadow.radius = 3;
      light.shadow.autoUpdate = false;
      light.shadow.needsUpdate = true;
      light.layers.enable(1);
      this.scene.add(light);
      this.key.push({ lamp, light });
    }
    return lamp;
  }
  refresh() {
    for (const k of this.key) k.light.shadow.needsUpdate = true;
  }
  tick(time: number, dt: number, eye: T.Vector3) {
    for (const [i, l] of this.all.entries()) {
      if (l.on) l.at.copy(l.local!).applyMatrix4(l.on.matrixWorld);
      const f = Math.sin(time * 9.1 + i * 7) * 0.4 + Math.sin(time * 23.7 + i * 3.1) * 0.3 + Math.sin(time * 4.3 + i) * 0.3;
      l.level = l.lit ? 1 + f * l.flicker : 0;
    }
    for (const { lamp, light } of this.key) {
      light.intensity = lamp.power * lamp.level;
      light.position.copy(lamp.at);
    }
    const near = this.all.filter((l) => l.lit).map((l) => ({ l, d: l.at.distanceTo(eye) / Math.sqrt(l.power) }));
    near.sort((a, b) => a.d - b.d);
    const want = near.filter((n) => !n.l.shadow).slice(0, poolSize).map((n) => n.l);
    // A light that is no longer wanted fades out before its place is taken
    for (let i = 0; i < poolSize; ++i) {
      const light = this.pool[i],
        have = this.held[i];
      if (have && !want.includes(have)) {
        light.intensity -= have.power * dt * 4;
        if (light.intensity <= 0) {
          light.intensity = 0;
          this.held[i] = undefined;
        }
        continue;
      }
      if (!have) {
        const next = want.find((l) => !this.held.includes(l));
        if (!next) continue;
        this.held[i] = next;
        light.color.copy(next.color);
        light.distance = next.reach;
        light.decay = next.room ? 12 : 2;
        light.intensity = 0;
        light.position.copy(next.at);
      }
      const l = this.held[i]!;
      light.position.copy(l.at);
      const goal = l.power * l.level;
      light.intensity += T.MathUtils.clamp(goal - light.intensity, -l.power * dt * 6, l.power * dt * 4);
    }
    for (let i = 0; i < airSize; ++i) {
      const n = near[i]?.l;
      if (n) {
        this.air.uLampPos.value[i].set(n.at.x, n.at.y, n.at.z, n.room);
        this.air.uLampCol.value[i].set(n.color.r, n.color.g, n.color.b, n.power * n.level * T.MathUtils.smoothstep(near[airSize]?.d ?? 1e9, near[i].d, near[i].d * 1.15));
      } else this.air.uLampCol.value[i].w = 0;
    }
  }
}
