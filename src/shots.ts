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
  day?: number;
  hour?: number;
  // Beside Avniye: metres to the right and ahead of her exhaust; yaw then counts from her
  ride?: [number, number];
}
export const shots: Shot[] = [
  { name: 'From the quay', note: 'The gate and its wings across the wet yard', x: 10.5, z: 26, yaw: 0.4, pitch: 0.09, lens: 21 },
  { name: 'Marble gate', note: 'The inscriptions and the arms of the Sultan', x: 1.5, z: 15, yaw: 0.08, pitch: 0.2, lens: 27 },
  { name: 'Loading İsmet', note: 'Chests under the lantern, the boat alongside', x: -0.5, z: 28.4, yaw: -1.75, pitch: -0.02, lens: 24 },
  { name: 'Out on the Haliç', note: 'What the raiders saw as they came in', x: 24, z: 96, y: 0.4, yaw: 0.3, pitch: 0.05, lens: 27 },
  { name: 'Riding beside Avniye', note: 'The loud one: her engine half mended, at full speed', x: 0, z: 0, y: 0.9, yaw: 0.1, pitch: 0.02, lens: 27, ride: [-14, 9] },
  { name: 'Under the iron columns', note: 'Down the nave from the door', x: 0.2, z: -2.2, yaw: 0, pitch: 0.02, lens: 21 },
  { name: 'Racks of rifles', note: 'Confiscated Mausers, some racked, some just thrown down', x: 6.45, z: -6.2, yaw: -0.25, pitch: -0.1, lens: 24 },
  { name: 'Guns without breech blocks', note: 'The left side of the hall', x: -2.3, z: -11.6, yaw: 1.05, pitch: -0.06, lens: 24 },
  { name: 'Karaağaç, the raided depot', note: 'Across the Haliç, where the documented raid of October 1920 took place', x: 640, z: 392, y: 0.5, yaw: -2.62, pitch: 0.03, lens: 35 },
  { name: 'High over the quay', note: 'Crane shot of the whole depot', x: 74, z: 78, y: 26, yaw: 0.72, pitch: -0.16, lens: 21 },
  { name: 'The old works', note: 'Limewashed wings of the fez factory', x: -150, z: 30, yaw: 0.75, pitch: 0.05, lens: 21 },
  { name: 'Dawn over the old city', note: 'The way out: down the Haliç before the British wake', x: -240, z: 250, y: 3, yaw: 1.67, pitch: 0.035, lens: 50, day: 22, hour: 6.1 },
  { name: 'Guards’ hut', note: 'Stove, brazier and the Crossley', x: 17, z: 25.6, yaw: -0.85, pitch: 0, lens: 27 },
];
