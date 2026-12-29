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

export interface Context {
  scene: T.Scene;
  lamps: Lamps;
  rain: Rain;
  gl: T.WebGLRenderer;
  // Things that move: called each frame with the time and the step in seconds
  ticks: ((time: number, dt: number) => void)[];
  boats: T.Vector4[];
  // Noise texture and light of the air, for smoke
  noise: T.Texture;
  air: Record<string, T.IUniform>;
  // Lamps with a shadow that is drawn once and kept
  still: T.SpotLight[];
  // Where the loud engine is
  loud: T.Vector3;
  // The way her bow points
  bow: number;
  spots: { pos: T.Vector4; dir: T.Vector4; col: T.Vector4 }[];
}
export const steps: [string, (c: Context) => void][] = [
  ['Laying the quay', (c) => c.scene.add(ground())],
  ['Raising the weaving hall', (c) => c.scene.add(hall(c))],
  ['Cutting the marble gate', (c) => c.scene.add(gate(c))],
  ['Limewashing the old works', (c) => c.scene.add(works(c))],
  ['Mooring the boats', (c) => c.scene.add(boats(c))],
  ['Filling the yard', (c) => c.scene.add(yard(c))],
  ['Counting the rifles', (c) => c.scene.add(depot(c))],
  ['Building Istanbul', (c) => c.scene.add(city(c))],
];
