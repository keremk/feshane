// A broad cool source outside the north lights of the weaving shed. The
// lighting direction stays fixed to the sawtooth, independently of the real
// sun and moon. The ironwork, missing panes, patched roof and stock cast
// shadows into both the air and the light on the floor.
import * as T from 'three';
import { quality } from './quality.ts';
import { casts } from './lamps.ts';

export const north = {
  uNorthMatrix: { value: new T.Matrix4() },
  uNorthDepth: { value: null as T.DepthTexture | null },
  uNorthDir: { value: new T.Vector3(0.82, 1, -0.56).normalize() },
  uNorthCol: { value: new T.Color(0) },
};

export function castNorth(gl: T.WebGLRenderer, scene: T.Scene) {
  const size = quality.roof;
  const depth = new T.DepthTexture(size, size, T.UnsignedIntType);
  depth.compareFunction = T.LessEqualCompare;
  depth.minFilter = depth.magFilter = T.LinearFilter;
  const map = new T.WebGLRenderTarget(size, size, { depthTexture: depth, format: T.RedFormat });
  const eye = new T.OrthographicCamera(-56, 56, 55, -55, 1, 150);
  const mid = new T.Vector3(0, 3, -31.5);
  eye.layers.set(casts);
  eye.position.copy(mid).addScaledVector(north.uNorthDir.value, 75);
  eye.up.set(0, 0, -1);
  eye.lookAt(mid);
  eye.updateMatrixWorld();
  north.uNorthDepth.value = depth;
  north.uNorthMatrix.value.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1)
    .multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
  const flat = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
  const before = gl.getRenderTarget(), over = scene.overrideMaterial;
  try {
    scene.overrideMaterial = flat;
    gl.setRenderTarget(map);
    gl.render(scene, eye);
  } finally {
    scene.overrideMaterial = over;
    gl.setRenderTarget(before);
    flat.dispose();
  }
}

export const northLight = `
uniform highp sampler2DShadow uNorthDepth;
uniform mat4 uNorthMatrix;
uniform vec3 uNorthDir,uNorthCol;
float fromRoof(vec3 p,float angle,float radius){
  vec3 q=(uNorthMatrix*vec4(p,1.)).xyz;
  vec2 du=vec2(cos(angle),sin(angle))*(radius/110.);
  return texture(uNorthDepth,vec3(q.xy+du,q.z-.00014));
}
`;
