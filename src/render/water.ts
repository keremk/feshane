// The Golden Horn at night: a mirror broken by small waves. The scene is drawn once upside down for the mirror.
import * as T from 'three';
import surface from '../shaders/water.glsl?raw';
import { bowSpray, displace, waterGrid, waveField, Waves } from './waves.ts';
import { waterLevel } from '../site.ts';
import { shared } from './materials.ts';
import { Mirror } from './mirror.ts';
import { lampSight, type Lamps } from './lamps.ts';
import type { Sky } from './sky.ts';

export class Water {
  readonly mesh: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  readonly waves = new Waves();
  readonly mirror = new Mirror(waterLevel, 0.5);
  readonly uniforms: Record<string, T.IUniform>;
  constructor(sk: Sky, lamps: Lamps) {
    this.uniforms = {
      ...sk.uniforms,
      ...lamps.air,
      uL: lamps.light.uL,
      uLampMap: lamps.light.uLampMap,
      uHullCentre: lamps.light.uHullCentre,
      uHullLight: lamps.light.uHullLight,
      tMoon: { value: null },
      uMoonMat: { value: new T.Matrix4() },
      tWaves: { value: this.waves.texture },
      uTrail: { value: Array.from({ length: 9 }, () => new T.Vector2()) },
      tMirror: { value: this.mirror.target.texture },
      uMirror: { value: new T.Matrix4() },
      uTime: shared.time,
      uRain: shared.rain,
      uWind: shared.wind,
      uKeyDir: { value: new T.Vector3(0, 1, 0) },
      uKeyCol: { value: new T.Color() },
      uAmb: { value: new T.Color() },
      // The launches carry speed in w. The skiffs carry their world height.
      uBoat: { value: Array.from({ length: 4 }, () => new T.Vector4(0, 9999)) },
    };
    this.mesh = new T.Mesh(
      waterGrid(),
      new T.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: displace,
        // The dry interiors of open boats have marked the stencil buffer.
        stencilWrite: true,
        stencilRef: 1,
        stencilFunc: T.NotEqualStencilFunc,
        defines: { WATER_GLINT: 1 },
        fragmentShader: waveField + lampSight + surface,
      }),
    );
    this.mesh.position.y = waterLevel;
    this.mesh.renderOrder = 8;
    this.mesh.frustumCulled = false;
    this.mesh.add(bowSpray(this.uniforms));
  }
  resize(w: number, h: number) {
    this.mirror.resize(w, h);
  }
  draw(gl: T.WebGLRenderer, scene: T.Scene, eye: T.PerspectiveCamera, frame: number) {
    this.mesh.visible = false;
    this.mirror.draw(gl, scene, eye, frame);
    this.uniforms.uMirror.value.copy(this.mirror.matrix);
    this.mesh.visible = true;
  }
}
