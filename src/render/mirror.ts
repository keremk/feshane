// The scene seen upside down in a level plane: the Golden Horn, or the wet yard.
import * as T from 'three';

export class Mirror {
  readonly target: T.WebGLRenderTarget;
  readonly matrix = new T.Matrix4();
  private eye = new T.PerspectiveCamera();
  private level: number;
  private part: number;
  constructor(level: number, part: number, blurred = false) {
    this.level = level;
    this.part = part;
    this.target = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, generateMipmaps: blurred, minFilter: blurred ? T.LinearMipmapLinearFilter : T.LinearFilter });
    this.eye.layers.set(1);
  }
  resize(w: number, h: number) {
    this.target.setSize(Math.max(2, Math.round(w * this.part)), Math.max(2, Math.round(h * this.part)));
  }
  draw(gl: T.WebGLRenderer, scene: T.Scene, eye: T.PerspectiveCamera) {
    const m = this.eye,
      { level } = this,
      turn = eye.getWorldQuaternion(new T.Quaternion()),
      pos = new T.Vector3().setFromMatrixPosition(eye.matrixWorld),
      look = new T.Vector3(0, 0, -1).applyQuaternion(turn),
      up = new T.Vector3(0, 1, 0).applyQuaternion(turn);
    m.position.set(pos.x, 2 * level - pos.y, pos.z);
    look.y *= -1;
    m.up.set(-up.x, up.y, -up.z);
    m.lookAt(m.position.clone().add(look));
    m.near = eye.near;
    m.far = eye.far;
    m.projectionMatrix.copy(eye.projectionMatrix);
    m.updateMatrixWorld();
    this.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    // The near plane lies on the mirror, so nothing below it is seen
    const plane = new T.Plane(new T.Vector3(0, 1, 0), -level - 0.02).applyMatrix4(m.matrixWorldInverse),
      cp = new T.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant),
      pm = m.projectionMatrix.elements,
      q = new T.Vector4((Math.sign(cp.x) + pm[8]) / pm[0], (Math.sign(cp.y) + pm[9]) / pm[5], -1, (1 + pm[10]) / pm[14]);
    cp.multiplyScalar(2 / cp.dot(q));
    pm[2] = cp.x;
    pm[6] = cp.y;
    pm[10] = cp.z + 1;
    pm[14] = cp.w;
    m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
    const before = gl.getRenderTarget();
    gl.setRenderTarget(this.target);
    gl.clear();
    gl.render(scene, m);
    gl.setRenderTarget(before);
  }
}
