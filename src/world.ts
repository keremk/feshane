// Everything that stands in the scene, in the order it is built.
import * as T from 'three';
import type { Lamps } from './render/lamps.ts';
import type { Rain } from './render/rain.ts';
import { ground } from './build/ground.ts';
import { gate } from './build/gate.ts';
import { hall } from './build/hall.ts';
import { works } from './build/works.ts';
import { city } from './build/city.ts';
import { depot } from './build/depot.ts';
import { yard } from './build/yard.ts';
import { boats } from './build/boats.ts';
import { hung } from './build/parts.ts';
import { Stock } from './render/models.ts';

export interface Context {
  scene: T.Scene;
  lamps: Lamps;
  rain: Rain;
  gl: T.WebGLRenderer;
  // Things that move: called each frame with the time and the step in seconds
  ticks: ((time: number, dt: number) => void)[];
  // Use the current camera after a cut. With no camera, restore the full
  // set for lighting passes that have to see beyond the frame.
  views: ((eye?: T.Camera) => void)[];
  boats: T.Vector4[];
  trail: T.Vector2[];
  // Noise texture and light of the air, for smoke
  noise: T.Texture;
  air: Record<string, T.IUniform>;
  // Lamps with a shadow that is drawn once and kept
  still: T.SpotLight[];
  // Where the loud engine is
  loud: T.Vector3;
  launch: T.Matrix4;
  // The way her bow points
  bow: number;
  spots: { pos: T.Vector4; dir: T.Vector4; col: T.Vector4 }[];
}
export const steps: [string, (c: Context) => void | Promise<void>][] = [
  ['Laying the quay', (c) => void c.scene.add(ground())],
  ['Raising the weaving hall', (c) => void c.scene.add(hall(c))],
  ['Cutting the marble gate', (c) => void c.scene.add(gate(c))],
  ['Limewashing the old works', (c) => void c.scene.add(works(c))],
  ['Mooring the boats', (c) => void c.scene.add(boats(c))],
  ['Filling the yard', (c) => void c.scene.add(yard(c))],
  ['Counting the rifles', (c) => void c.scene.add(depot(c))],
  ['Building Istanbul', (c) => void c.scene.add(city(c))],
  ['Hanging the lanterns', (c) => void c.scene.add(lanterns())],
];
function lanterns() {
  const s = new Stock({ cast: false, far: [4, 10] });
  for (const { at, turn } of hung) for (const n of ['lantern', 'lanternglass']) s.put(n, { at: [at[0], at[1] - 0.368, at[2]], turn: [0, turn, 0], scale: 1.25 });
  return s.crowds();
}
