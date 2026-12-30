// Where things are. The frame of the scene: x runs along the façade towards Eyüp (north-north-west), z runs out to
// the water (east-north-east), y is up, in metres. The origin is the threshold of the marble gate of Feshane.
export const origin = { lat: 41.0447, lon: 28.9373, east: 48.5, north: -58 };
const s = 0.404,
  c = 0.915;
export function place(lat: number, lon: number): [number, number] {
  return local((lon - origin.lon) * Math.cos((origin.lat * Math.PI) / 180) * 111320, (lat - origin.lat) * 110574);
}
// Metres east and north of the reference point → x, z
export function local(east: number, north: number): [number, number] {
  const e = east - origin.east,
    n = north - origin.north;
  return [-s * e + c * n, c * e + s * n];
}
// Compass bearing and height (radians) → direction
export function heading(az: number, alt: number): [number, number, number] {
  const e = Math.sin(az) * Math.cos(alt),
    n = Math.cos(az) * Math.cos(alt);
  return [-s * e + c * n, Math.sin(alt), c * e + s * n];
}
export const waterLevel = -1.25;
export const quay = { edge: 33, apron: 19, west: 84, east: -214 };
export const hall = { x: 65.5, z: -63, wall: 5.5 };
export const landmarks = {
  zal: [136, -128] as [number, number],
  eyup: [532, -146] as [number, number],
  defterdar: [-214, -114] as [number, number],
  cezeri: [-10, -164] as [number, number],
  shah: [125, -110] as [number, number],
  humbarahane: [16, 479] as [number, number],
  karaagac: [692, 527] as [number, number],
  loti: [1090, 60] as [number, number],
  yavuz: place(41.0267, 28.9514),
  fatih: place(41.0197, 28.9498),
  suleymaniye: place(41.0162, 28.964),
  mihrimah: place(41.0292, 28.9361),
  greekSchool: place(41.029, 28.9495),
  bulgar: place(41.0318, 28.9497),
  galata: place(41.0256, 28.9741),
  silahtaraga: place(41.0675, 28.9456),
  ayvansaray: local(440, -690),
};
// The apron follows the local tangent of the opposite shore. Positive
// depth runs from the sheds out towards the channel.
export const opposite = { turn: 2.2, level: .54 };
export function atDepot(x: number, z: number) {
  const [a, b] = landmarks.karaagac, c = Math.cos(opposite.turn), s = Math.sin(opposite.turn);
  return { along: (x - a) * c - (z - b) * s, depth: (x - a) * s + (z - b) * c };
}
export const inHall = (x: number, y: number, z: number) => x > -65.2 && x < 65.2 && z > -62.8 && z < -0.35 && y < 8.5;
