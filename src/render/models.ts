// Models made in Blender (tools/) and scanned objects. Each has copies of falling detail, and a Crowd draws many places of
// one model: the finest copy only for what is within reach of the hand.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { quality } from './quality.ts';
import { casts } from './lamps.ts';
import { matrix, type Put } from './kit.ts';
import { finish, material, picture, scanned, type Finish } from './materials.ts';
import { measured } from './probes.ts';

type Part = [T.BufferGeometry, string];
const shelf = new Map<string, Part[][]>(),
  skins = new Map<string, T.Material>(),
  pictures = new Map<string, T.MeshStandardMaterial>();
// Each part of an arm names its finish; inside the hall it is dry and dusty
const names: Record<string, [Finish, Finish]> = {
  paint: [finish.paint, finish.paintIn],
  iron: [finish.iron, finish.ironIn],
  steel: [finish.steel, finish.gunSteel],
  steelDark: [finish.steel, finish.gunSteel],
  brass: [finish.brass, finish.brass],
  timber: [finish.timber, finish.timberIn],
  walnut: [finish.walnut, finish.walnutIn],
  rope: [finish.rope, finish.rope],
  rubber: [finish.rubber, finish.rubber],
  leather: [finish.leather, finish.leatherIn],
  canvas: [finish.cloth, finish.clothIn],
  cloth: [finish.cloth, finish.clothIn],
  glass: [finish.glass, finish.glass],
  Lantern_01_glass: [finish.globe, finish.globe],
  boards: [finish.boards, finish.boardsIn],
  sheet: [finish.sheet, finish.sheetIn],
  lamp: [finish.lamp, finish.lamp],
  column: [finish.column, finish.column],
  coal: [finish.coal, finish.coal],
  ember: [finish.ember, finish.ember],
  sack: [finish.sack, finish.sack],
  plain: [finish.plain, finish.plain],
  lead: [finish.lead, finish.lead],
};
// Paint of the Ottoman field artillery, and the grey-green of the machine guns
const coats: Record<string, number> = { gun: 0x6b7158, gunb: 0x6a6650, wagon: 0x6e7259, wheel: 0x747056, maxim: 0x6c726a };
const leaves = ['grass_medium_01', 'grass_medium_02', 'nettle_plant', 'weed_plant_02'];

// Hundreds of distant repetitions can cost more than the foreground. Append a
// silhouette level to those models, sharing all the original vertex data. Keep
// the authored models (including the shadow casters) intact.
const distant = new Map<string, number>();
function silhouette(name: string, model: Part[][]) {
  const grass = /^(turf_|straw_|nettle_|dock_)/.test(name);
  const metres = grass ? 10 : name === 'rifle' ? 13 : name === 'column' ? 23 :
    /^(chest|crate|tray|chestopen)$/.test(name) ? 26 : /^(shell|coal\d)$/.test(name) ? 16 : 0;
  if (!metres || !MeshoptSimplifier.supported) return;
  const last = model.at(-1)!;
  const parts: Part[] = [];
  for (const [g, k] of last) {
    const p = g.getAttribute('position'), index = g.index;
    if (!index || index.count < 90) {
      parts.push([g, k]);
      continue;
    }
    const xyz = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      xyz[3*i] = p.getX(i);
      xyz[3*i+1] = p.getY(i);
      xyz[3*i+2] = p.getZ(i);
    }
    const target = 3 * Math.max(12, Math.round(index.count / (grass ? 24 : 18)));
    const [indices] = MeshoptSimplifier.simplify(new Uint32Array(index.array), xyz, 3, target,
      grass ? 0.045 : 0.017, ['Prune', 'Permissive']);
    if (!indices.length || indices.length === index.count) {
      parts.push([g, k]);
      continue;
    }
    const coarse = new T.BufferGeometry();
    for (const [a, attr] of Object.entries(g.attributes)) coarse.setAttribute(a, attr);
    coarse.setIndex(new T.BufferAttribute(p.count < 65536 ? new Uint16Array(indices) : indices, 1));
    coarse.boundingSphere = g.boundingSphere!.clone();
    parts.push([coarse, k]);
  }
  model.push(parts);
  distant.set(name, metres);
}
export async function loadModels(said: (part: number) => void) {
  const base = import.meta.env.BASE_URL + 'models/',
    files = ['arms', 'cloth', 'props', 'plants', 'vehicles', 'stores'],
    loader = new GLTFLoader();
  // The model files embed square scans. Resize them at decode time too,
  // so their full-size bitmaps and GPU copies never coexist on mobile.
  if (quality.mobile) loader.register(parser => {
    if (parser.textureLoader instanceof T.ImageBitmapLoader)
      parser.textureLoader.setOptions({ premultiplyAlpha: 'none', resizeWidth: quality.surface, resizeHeight: quality.surface });
    return { name: 'FeshaneMobileTextures' };
  });
  let done = 0;
  const cut = new Map<string, T.Texture>(await Promise.all(leaves.map(async (n) => [n, await picture(`${base}${n}.webp`, true, false)] as const)));
  await Promise.all(
    files.map(async (f) => {
      const g = await loader.loadAsync(`${base}${f}.glb`);
      for (const node of [...g.scene.children]) {
        const at = node.name.lastIndexOf('_'),
          name = node.name.slice(0, at),
          level = +node.name.slice(at + 1),
          parts: Part[] = [];
        node.updateMatrixWorld();
        node.traverse((o) => {
          if (!(o instanceof T.Mesh)) return;
          const m = o.material as T.MeshStandardMaterial,
            geo = o.geometry as T.BufferGeometry;
          if (geo.attributes.color) {
            // four numbers come from the file, the shader wants three; and wear may be brighter than one
            const c = geo.attributes.color as T.BufferAttribute,
              q = new Float32Array(c.count * 3),
              k = new T.Color(m.name === 'paint' && coats[name] ? coats[name] : 0xffffff).multiplyScalar(1.39);
            for (let i = 0; i < c.count; ++i) q.set([c.getX(i) * k.r, c.getY(i) * k.g, c.getZ(i) * k.b], i * 3);
            geo.setAttribute('color', new T.BufferAttribute(q, 3));
          }
          if (f === 'plants') {
            // some lie where they were scanned, metres from their own foot
            const box = (geo.computeBoundingBox(), geo.boundingBox!);
            if (Math.abs(box.min.x + box.max.x) > 0.5) geo.translate(-(box.min.x + box.max.x) / 2, 0, -(box.min.z + box.max.z) / 2);
          }
          geo.computeBoundingSphere();
          pictures.set(m.name, m);
          parts.push([geo, m.name]);
        });
        const list = shelf.get(name) ?? shelf.set(name, []).get(name)!;
        list[level] = parts;
      }
      said(++done / files.length);
    }),
  );
  // lumps of coal have the shape of the stones
  for (let i = 0; i < 5; ++i) shelf.set(`coal${i}`, shelf.get(`stone${i}`)!.map((l) => l.map(([g]): Part => [g, 'coal'])));
  await MeshoptSimplifier.ready;
  for (const [name, model] of shelf) silhouette(name, model);
  for (const n of leaves) for (const [k, m] of pictures) if (k.startsWith(n)) m.map = cut.get(n)!;
}
// Both indoor and outdoor skins can use the same source. Release it once
// the last crowd is built, before allocating the shadow maps.
export function dropModelPictures() {
  const originals = new Set<T.Texture>();
  for (const m of pictures.values()) {
    for (const t of [m.map, m.normalMap, m.roughnessMap, m.metalnessMap, m.aoMap]) if (t) originals.add(t);
    m.dispose();
  }
  for (const t of originals) {
    t.dispose();
    (t.image as ImageBitmap).close?.();
  }
  pictures.clear();
}

function skin(name: string, inside: boolean): T.Material {
  const known = names[name];
  if (known) return material(known[inside ? 1 : 0]);
  const key = name + inside;
  let m = skins.get(key);
  if (m) return m;
  const p = pictures.get(name)!;
  if (name.includes('glass')) m = material(finish.glass);
  else if (leaves.some((l) => name.startsWith(l)))
    m = scanned(p.map!, p.normalMap!, p.roughnessMap!, {
      cut: 1, leaf: true, both: true, wet: 0.5, rough: 1.1, key: 'leaf',
      vertex: '{float k=position.y*position.y*5.;vec2 q=instanceMatrix[3].xz;transformed.xz+=(uWind*.15+.02)*k*(1.+.7*sin(uTime*2.3+q.x*.8+q.y*.6)+.3*sin(uTime*5.1+q.x*2.8+position.x*9.));}',
      colour: 'diffuseColor.rgb*=mix(.45,1.1,smoothstep(0.,.12,vWP.y));',
    });
  else m = scanned(p.map!, p.normalMap!, p.roughnessMap!, { metal: /barrel|crate|bucket|spade|rifle|Lantern/.test(name) ? 1 : 0, wet: inside ? 0 : 1, dust: inside ? 0.75 : 0, both: /pieces/.test(name),
    // pine that has stood in sheds and rain for years goes grey, not orange
    ...(/crate|barrel|bucket/.test(name) ? { key: 'scanwood', colour: 'diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.35,.45,.2))),diffuseColor.rgb,.42)*vec3(1.06,1.,.90)*mix(.62,1.18,n3(vWP*2.7+11.));' } : { key: 'scan' }) });
  skins.set(key, m);
  return m;
}
export interface Lot {
  inside?: boolean;
  // Metres at which the next copy takes over, and at which nothing is drawn
  far?: number[];
  end?: number;
  reflect?: boolean;
  cast?: boolean;
  tints?: T.Color[];
}
const crowds: Crowd[] = [];
const sphere = new T.Sphere(),
  frustum = new T.Frustum(),
  pv = new T.Matrix4();
export class Crowd {
  readonly group = new T.Group();
  private levels: { meshes: T.InstancedMesh[]; at: T.InstancedBufferAttribute; tint?: T.InstancedBufferAttribute }[] = [];
  private spots: Float32Array;
  private m: Float32Array;
  private n: number;
  private o: Lot;
  private far: number[] = [];
  private end = 0;
  constructor(name: string, places: T.Matrix4[], o: Lot = {}) {
    const model = shelf.get(name);
    if (!model) throw new Error(`No model ${name}`);
    const n = (this.n = places.length);
    this.o = o;
    this.group.name = name;
    this.m = new Float32Array(n * 16);
    places.forEach((p, i) => p.toArray(this.m, i * 16));
    this.spots = new Float32Array(n * 4);
    if (!n) return;
    const whole = new T.Sphere();
    for (const [g] of model[0]) whole.radius ? whole.union(g.boundingSphere!) : whole.copy(g.boundingSphere!);
    places.forEach((p, i) => {
      sphere.copy(whole).applyMatrix4(p);
      this.spots.set([...sphere.center.toArray(), sphere.radius], i * 4);
    });
    const colours = o.tints && new Float32Array(o.tints.flatMap((c) => [c.r, c.g, c.b]));
    for (const [level, parts] of model.entries()) {
      const at = new T.InstancedBufferAttribute(new Float32Array(n * 16), 16).setUsage(T.DynamicDrawUsage),
        tint = colours && new T.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage),
        meshes = parts.map(([g, k]) => {
          const q = new T.InstancedMesh(g, skin(k, !!o.inside), 1);
          q.instanceMatrix = at;
          if (tint) q.instanceColor = tint;
          // what stands near is drawn first, so what it hides is not lit in vain
          if (!(q.material as T.Material).transparent) q.renderOrder = level - 10;
          q.frustumCulled = false;
          q.receiveShadow = true;
          q.matrixAutoUpdate = false;
          q.count = 0;
          this.group.add(q);
          return q;
        });
      this.levels.push({ meshes, at, tint });
    }
    // Keep fine enough outlines for hard shadows, but use the last
    // silhouette in the filtered reflections. Both share instance data.
    if (o.cast !== false) {
      const blocks = new Map<string, number[]>();
      for (let i = 0; i < n; ++i) {
        const k = `${Math.floor(this.spots[i * 4] / 16)},${Math.floor(this.spots[i * 4 + 2] / 16)}`;
        (blocks.get(k) ?? blocks.set(k, []).get(k)!).push(i);
      }
      const last = model[model.length - (distant.has(name) ? 2 : 1)];
      for (const list of blocks.values())
        for (const [part, [g, k]] of last.entries()) {
          const mat = skin(k, !!o.inside);
          if (mat.transparent) continue;
          const q = new T.InstancedMesh(g, mat, list.length);
          list.forEach((i, j) => q.setMatrixAt(j, places[i]));
          if (colours) list.forEach((i, j) => q.setColorAt(j, o.tints![i]));
          q.computeBoundingSphere();
          q.castShadow = true;
          q.receiveShadow = true;
          q.matrixAutoUpdate = false;
          q.layers.set(casts);
          q.layers.enable(measured);
          if (o.reflect) {
            const proxy = model.at(-1)![part][0];
            if (proxy === g) q.layers.enable(1);
            else {
              const mirror = new T.InstancedMesh(proxy, mat, 1);
              mirror.instanceMatrix = q.instanceMatrix;
              mirror.instanceColor = q.instanceColor;
              mirror.count = q.count;
              mirror.boundingSphere = q.boundingSphere;
              mirror.receiveShadow = true;
              mirror.matrixAutoUpdate = false;
              mirror.layers.set(1);
              this.group.add(mirror);
            }
          }
          this.group.add(q);
        }
    }
    const r = whole.radius;
    this.far = o.far?.slice() ?? [0.8 + r * 2.2, 2.2 + r * 6.6];
    if (distant.has(name)) this.far[model.length - 2] = distant.get(name)!;
    this.end = o.end ?? 1e9;
    crowds.push(this);
  }
  sort(eye: T.Vector3, zoom: number, focus: number, blur: number) {
    for (let group: T.Object3D | null = this.group; group; group = group.parent) {
      if (!group.visible) return;
    }
    const { far, end } = this,
      { tints } = this.o,
      top = this.levels.length - 1,
      count = this.levels.map(() => 0);
    for (let i = 0; i < this.n; ++i) {
      const x = this.spots[i * 4],
        y = this.spots[i * 4 + 1],
        z = this.spots[i * 4 + 2],
        r = this.spots[i * 4 + 3],
        d = Math.max(0, Math.sqrt((x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2) - r);
      if (d > end) continue;
      let seen = true;
      for (const p of frustum.planes) if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -r) {
        seen = false;
        break;
      }
      if (!seen) continue;
      let l = 0;
      while (l < top && d > (far[l] ?? 1e9) * zoom) ++l;
      // Only simplify if the ENTIRE object, including its nearest point
      // to the focal plane, is already defocused by the lens. Keep the
      // fine outline of the in-focus rack and all deep-focus views.
      if (blur && l < 2 && top >= 2 && this.group.name === 'rifle') {
        const e = pv.elements, depth = e[3] * x + e[7] * y + e[11] * z + e[15];
        const nearest = Math.max(depth - r, Math.min(depth + r, focus));
        const coc = blur * Math.abs(1 - focus / Math.max(nearest, .01));
        if (coc > 1.55) l = Math.max(l, coc > 4.5 ? 2 : 1);
      }
      const q = this.levels[l],
        a = q.at.array as Float32Array,
        c = count[l]++;
      // what is small sinks into the ground before it is left out
      const s = d > end * 0.65 ? Math.max(0.02, 1 - (d - end * 0.65) / (end * 0.35)) : 1;
      for (let k = 0; k < 16; ++k) a[c * 16 + k] = this.m[i * 16 + k] * (k < 12 ? s : 1);
      if (tints) q.tint!.setXYZ(c, tints[i].r, tints[i].g, tints[i].b);
    }
    this.levels.forEach((l, i) => {
      for (const q of l.meshes) ((q.count = count[i]), (q.visible = count[i] > 0));
      if (!count[i]) return;
      for (const [a, s] of [[l.at, 16], [l.tint, 3]] as const) {
        if (!a) continue;
        a.clearUpdateRanges();
        a.addUpdateRange(0, count[i] * s);
        a.needsUpdate = true;
      }
    });
  }
}
const seenFrom = new T.Matrix4();
let lastFocus = 0, lastBlur = 0, lastDetail = 0;
export function sortCrowds(camera: T.PerspectiveCamera, focus: number, blur: number, detail: number) {
  pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  // the picture shakes by part of a pixel; that alone is no reason to sort again
  let same = lastFocus === focus && lastBlur === blur && lastDetail === detail;
  for (let i = 0; i < 16 && same; ++i) same = Math.abs(pv.elements[i] - seenFrom.elements[i]) < 0.004;
  if (same) return;
  lastFocus = focus;
  lastBlur = blur;
  lastDetail = detail;
  seenFrom.copy(pv);
  frustum.setFromProjectionMatrix(pv);
  const zoom = detail * T.MathUtils.clamp(camera.projectionMatrix.elements[0] / 2, 1, 3);
  for (const c of crowds) c.sort(camera.position, zoom, focus, blur);
}
// How far a model reaches: half its width, its height, half its depth
export function extent(name: string) {
  const b = new T.Box3();
  for (const [g] of shelf.get(name)![0]) b.union((g.computeBoundingBox(), g.boundingBox!));
  return b;
}
export const has = (name: string) => shelf.has(name);
// Collects places by model and turns them into crowds. Each piece gets its own shade, as no two are equally dirty
export class Stock {
  private lots = new Map<string, { at: T.Matrix4[]; tints: T.Color[] }>();
  private lot: Lot;
  private seed = 1;
  constructor(lot: Lot = {}) {
    this.lot = lot;
  }
  put(name: string, put: Put | T.Matrix4, tint: number | T.Color = 0xffffff) {
    const l = this.lots.get(name) ?? this.lots.set(name, { at: [], tints: [] }).get(name)!,
      r = (Math.abs(Math.sin(this.seed++ * 12.9898) * 43758.5453) % 1) - 0.5;
    l.at.push(put instanceof T.Matrix4 ? put : matrix(put, new T.Matrix4()));
    l.tints.push(new T.Color(tint).multiply(new T.Color(1 + r * 0.42, 1 + r * 0.4, 1 + r * 0.32)));
    return this;
  }
  get count() {
    return [...this.lots.values()].reduce((a, l) => a + l.at.length, 0);
  }
  crowds(own: Record<string, Lot> = {}) {
    const g = new T.Group();
    for (const [name, l] of this.lots) g.add(new Crowd(name, l.at, { ...this.lot, ...own[name], tints: l.tints }).group);
    return g;
  }
}
// The load of a boat: many places of one copy, which move with what carries them
export function cargo(name: string, places: T.Matrix4[], level = 1, inside = false) {
  const g = new T.Group(),
    c = new T.Color();
  for (const [geo, k] of shelf.get(name)![level]) {
    const q = new T.InstancedMesh(geo, skin(k, inside), places.length);
    places.forEach((m, i) => {
      const r = Math.abs(Math.sin(i * 12.9898 + 4) * 43758.5453) % 1;
      q.setMatrixAt(i, m);
      q.setColorAt(i, c.setScalar(0.78 + 0.42 * r));
    });
    q.computeBoundingSphere();
    q.receiveShadow = true;
    q.castShadow = !(q.material as T.Material).transparent;
    q.layers.enable(1);
    if (q.castShadow) q.layers.enable(casts);
    q.layers.enable(measured);
    q.matrixAutoUpdate = false;
    g.add(q);
  }
  return g;
}
