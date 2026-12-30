// The scene seen upside down in a level plane: the Golden Horn, or the wet yard.
import * as T from 'three';

// A slice of the view at a given elevation is a convex polygon. Its
// corners lie on a ray through a screen corner or on a far edge. Testing
// those vertices also catches a ribbon of water only a pixel tall.
const rays = Array.from({ length: 4 }, () => new T.Vector3());
export function seesPlane(eye: T.PerspectiveCamera, y: number, edgeZ: number, side: -1 | 1, range = eye.far) {
  const p = eye.position, h = y - p.y;
  for (let i = 0; i < 4; ++i) {
    const q = rays[i].set(i === 0 || i === 3 ? -1 : 1, i < 2 ? -1 : 1, 1)
      .unproject(eye).sub(p).multiplyScalar(range / eye.far);
    if (q.y === 0) continue;
    const t = h / q.y;
    if (t >= 0 && t <= 1 && (p.z + q.z * t - edgeZ) * side >= 0) return true;
  }
  for (let i = 0; i < 4; ++i) {
    const a = rays[i], b = rays[(i + 1) % 4];
    if (a.y === b.y) continue;
    const t = (h - a.y) / (b.y - a.y);
    if (t >= 0 && t <= 1 && (p.z + a.z + (b.z - a.z) * t - edgeZ) * side >= 0) return true;
  }
  return false;
}

export class Mirror {
  readonly target: T.WebGLRenderTarget;
  readonly matrix = new T.Matrix4();
  private eye = new T.PerspectiveCamera();
  private level: number;
  private part: number;
  private last = new T.Matrix4();
  private frame = -Infinity;
  private focal = 0;
  constructor(level: number, part: number, blurred = false) {
    this.level = level;
    this.part = part;
    this.target = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, generateMipmaps: blurred, minFilter: blurred ? T.LinearMipmapLinearFilter : T.LinearFilter });
    this.eye.layers.set(1);
  }
  resize(w: number, h: number) {
    const width = Math.max(2, Math.round(w * this.part)), height = Math.max(2, Math.round(h * this.part));
    if (width === this.target.width && height === this.target.height) return;
    this.target.setSize(width, height);
    this.invalidate();
  }
  invalidate() {
    this.frame = -Infinity;
  }
  get empty() {
    return this.frame === -Infinity;
  }
  // Reuse the last projection as well as the reflected image. Motion of the waves
  // and rain is still shaded every frame. A cut must never show an old reflection.
  due(eye: T.PerspectiveCamera, frame: number, interval: number) {
    if (frame - this.frame >= interval || this.focal !== eye.projectionMatrix.elements[0]) return true;
    const a = eye.matrixWorld.elements, b = this.last.elements;
    // On a crane a metre of travel shifts the reflected set much less
    // than it does at the rail. Project with the saved matrix in between.
    const movement = Math.min(.61, .061 + Math.abs(a[13] - this.level) * .023);
    for (let k = 0; k < 15; ++k)
      if (Math.abs(a[k] - b[k]) > (k < 12 ? .016 : movement)) return true;
    return false;
  }
  draw(gl: T.WebGLRenderer, scene: T.Scene, eye: T.PerspectiveCamera, frame = 0) {
    this.frame = frame;
    this.focal = eye.projectionMatrix.elements[0];
    this.last.copy(eye.matrixWorld);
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
    gl.render(scene, m);
    gl.setRenderTarget(before);
  }
}
