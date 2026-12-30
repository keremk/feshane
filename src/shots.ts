export interface Shot {
  name: string;
  note: string;
  x: number;
  z: number;
  // Height of the lens for a crane or boat shot; on foot when absent
  y?: number;
  yaw: number;
  pitch?: number;
  lens?: number;
  focus?: number;
  aperture?: number;
  day?: number;
  hour?: number;
  // Beside Avniye: metres to the right and ahead of her exhaust; yaw then counts from her
  ride?: [number, number];
}
export const shots: Shot[] = [
  { name: 'From the quay', note: 'The gate and its wings across the wet yard', x: 13.2, z: 28.6, yaw: 0.58, pitch: 0.168, lens: 17 },
  { name: 'Marble gate', note: 'The inscriptions and the arms of the Sultan', x: -3.2, z: 22, yaw: -.19, pitch: .484, lens: 27 },
  { name: 'Loading İsmet', note: 'Chests under the lantern, the boat alongside', x: -0.5, z: 28.4, yaw: -1.75, pitch: -0.02, lens: 24 },
  { name: 'Out on the Haliç', note: 'An approach from the water', x: 24, z: 96, y: 0.4, yaw: 0.3, pitch: 0.05, lens: 27 },
  { name: 'Riding beside Avniye', note: 'The motorboat from the Karaağaç account, staged off Feshane', x: 0, z: 0, y: .16, yaw: .06, pitch: .054, lens: 26, ride: [-21, -15] },
  { name: 'Under the iron columns', note: 'Down the nave from the door', x: 0.2, z: -2.2, yaw: 0, pitch: 0.02, lens: 21 },
  { name: 'Racks of rifles', note: 'Along the racks by the light of a single lantern', x: 6.22, z: -6.6, y: 1.31, yaw: 0.063, pitch: -0.075, lens: 35, focus: 3.9, aperture: 2.8 },
  { name: 'Guns without breech blocks', note: 'The left side of the hall', x: -1.3, z: -11.8, y: 1.44, yaw: 1.075, pitch: -.098, lens: 23 },
  { name: 'Karaağaç, the raided depot', note: 'Across the Haliç, where the documented raid of October 1920 took place', x: 640, z: 392, y: 0.5, yaw: -2.62, pitch: 0.03, lens: 35 },
  { name: 'High over the quay', note: 'Crane shot of the whole depot', x: 74, z: 78, y: 26, yaw: 0.72, pitch: -0.16, lens: 21 },
  { name: 'The old works', note: 'Limewashed wings of the fez factory', x: -150, z: 30, yaw: 0.75, pitch: 0.05, lens: 21 },
  { name: 'Dawn over the old city', note: 'The way out down the Haliç at first light', x: -395, z: 257, y: 28, yaw: 1.609, pitch: .03, lens: 71, day: 22, hour: 5.84 },
  { name: 'Guards’ hut', note: 'Stove, brazier and the Crossley', x: 16.6, z: 26.8, y: 1.26, yaw: -.838, pitch: .0255, lens: 25 },
  { name: 'By lantern light', note: 'A close view of the cases and the rifle stocks', x: 6.61, z: -8, y: 1.45, yaw: .105, pitch: -.121, lens: 50, focus: 2.45, aperture: 2 },
  { name: 'Lifted tiles', note: 'Kulin’s rooftop scene, staged on the tiled wing of the old works', x: -120.39, z: -3.14, y: 12.43, yaw: -2.359, pitch: -.827, lens: 28, focus: 2.35, aperture: 3.2 },
  { name: 'Down the rope', note: 'An imagined storeroom below the opening', x: -119.27, z: -1.45, y: 12.15, yaw: -1.052, pitch: -1.418, lens: 22, focus: 2.4, aperture: 4.5 },
  { name: 'Between the rafters', note: 'The reverse angle from the storeroom floor', x: -120.05, z: -1.03, y: 4.87, yaw: -.807, pitch: 1.284, lens: 18 },
  { name: 'Through the gates', note: 'From the marble columns to the far end of the hall', x: -.65, z: 13.2, yaw: -.067, pitch: .096, lens: 24 },
  { name: 'A boat under the gate', note: 'The portal from water level between the moored hulls', x: 4, z: 43, y: -.17, yaw: .0965, pitch: .1394, lens: 18 },
  { name: 'The timber landing', note: 'Looking back towards the tiled wing from the end of the stage', x: -124.53, z: 40.5, y: 1.31, yaw: .0071, pitch: .094, lens: 18 },
  { name: 'Into the skiff', note: 'A last pair of cases ready to leave the shore', x: -122.85, z: 38.56, y: 1.41, yaw: -.646, pitch: -.711, lens: 27, focus: 3.0, aperture: 2.8 },
  { name: 'At the wheel', note: 'An imagined helmsman in silhouette aboard Avniye', x: 0, z: 0, y: 1.02, yaw: -.337, pitch: -.03, lens: 55, ride: [-5, .32], focus: 5.42, aperture: 3.2 },
];
