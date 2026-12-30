// A camera rehearsal for the set. Times are editorial frames at 30 fps,
// independent of the display refresh rate. Angles are in radians.
import { shots, type Shot } from './shots.ts';

type Pose = [x: number, y: number, z: number, yaw: number, pitch: number];
interface Take {
  frames: number;
  setup: Shot;
  from: Pose;
  to: Pose;
  // Metres. A pull is interpolated in inverse distance like a lens scale.
  pull?: [number, number];
}

// For either tracking mount, x and z are offsets from the motorboat.
// All other camera moves are measured from the marble threshold.
export const takes: Take[] = [
  { frames: 117, setup: shots[3],
    from: [24.7, .27, 98, .301, .058], to: [18.9, .41, 90.2, .255, .064] },
  { frames: 102, setup: shots[0],
    from: [13.52, 1.57, 28.7, .589, .181], to: [10.06, 1.72, 26.1, .478, .218] },
  { frames: 81, setup: shots[17],
    from: [-.85, 1.6, 13.2, -.088, .096], to: [-.25, 1.61, 9.84, -.031, .062] },
  { frames: 96, setup: shots[5],
    from: [.62, 1.56, -2.13, .021, .034], to: [-.62, 1.67, -6.17, -.038, .017] },
  { frames: 87, setup: shots[13], pull: [4.96, 2.37],
    from: [6.8, 1.48, -7.88, .173, -.137], to: [6.56, 1.389, -8.13, .097, -.118] },
  { frames: 81, setup: shots[14], pull: [2.78, 2.19],
    from: [-120.67, 12.63, -3.27, -2.31, -.782], to: [-120.22, 12.31, -3.06, -2.388, -.873] },
  { frames: 78, setup: shots[15], pull: [2.23, 7.24],
    from: [-119.41, 12.26, -1.32, -1.03, -1.393], to: [-119.17, 12.02, -1.65, -1.124, -1.433] },
  { frames: 84, setup: shots[19],
    from: [-124.93, 1.47, 42.6, -.015, .068], to: [-124.08, 1.29, 40.37, .007, .087] },
  { frames: 72, setup: shots[20], pull: [3.18, 2.69],
    from: [-122.95, 1.61, 38.71, -.637, -.731], to: [-122.67, 1.35, 38.42, -.648, -.709] },
  { frames: 84, setup: shots[21],
    from: [-5.12, .98, .69, -.343, -.023], to: [-4.94, 1.01, .05, -.334, -.029] },
  { frames: 108, setup: shots[4],
    from: [-20, .14, -15.44, .072, .057], to: [-22.38, .28, -13.1, .034, .051] },
  { frames: 90, setup: shots[11],
    from: [-395, 27.1, 257, 1.603, .03], to: [-398.2, 29.5, 255, 1.617, .028] },
];

export const totalFrames = takes.reduce((n, take) => n + take.frames, 0);
export function frameAt(frame: number) {
  for (const take of takes) {
    if (frame >= take.frames) {
      frame -= take.frames;
      continue;
    }
    const { setup, from, to, frames, pull } = take;
    const t = Math.max(0, frame / frames);
    // Keep some dolly speed through each edit.
    const u = .7 * t + .3 * t * t * (3 - 2 * t);
    const [x, y, z, yaw, pitch] = from.map((a, i) => a + (to[i] - a) * u);
    const pose: Shot = { ...setup, x, y, z, yaw, pitch };
    if (setup.ride) pose.ride = [x, z];
    if (pull) {
      const q = Math.max(0, Math.min(1, (t - .12) / .7));
      const v = q * q * (3 - 2 * q);
      pose.focus = 1 / ((1 - v) / pull[0] + v / pull[1]);
    }
    return { take, pose };
  }
}
