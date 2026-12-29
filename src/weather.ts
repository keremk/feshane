// October 1920 over the Golden Horn. The table holds daily means of the reanalysis; the hours between are eased
// from day to day, with showers and gaps that the daily means can't show.
import table from './data/weather1920.json';
import type { Weather } from './render/sky.ts';
import { heading } from './site.ts';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export interface Report extends Weather {
  temp: number;
  // Eastward and northward wind turned into the frame of the scene
  vector: [number, number];
  mm: number;
}
export type Mood = 'record' | 'dry' | 'drizzle' | 'storm' | 'mist';
const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
export function report(day: number, hour: number, mood: Mood = 'record'): Report {
  const t = day + hour / 24 - 1.5,
    i = Math.max(0, Math.min(29, Math.floor(t))),
    f = Math.max(0, Math.min(1, t - i)),
    a = table.days[i],
    b = table.days[i + 1],
    g = (k: 'rain' | 'cloud' | 'temp' | 'rh' | 'u' | 'v') => mix(a[k], b[k], f),
    mm = g('rain'),
    before = table.days[Math.max(0, i - 1)].rain;
  const h = day * 24 + hour,
    shower = mix(hash(Math.floor(h / 2)), hash(Math.floor(h / 2) + 1), (h / 2) % 1),
    chance = Math.min(0.92, mm / 11);
  let rain = shower < chance ? Math.min(1, 0.12 + mm / 16) * Math.min(1, (chance - shower) * 5) : 0,
    cloud = Math.min(0.97, g('cloud') + (rain > 0 ? 0.12 : 0)),
    haze = Math.min(1, Math.max(0.25, (g('rh') - 45) / 42)),
    wind = Math.hypot(g('u'), g('v')),
    wet = Math.min(1, 0.12 + mm / 7 + before / 26 + rain);
  if (mood === 'dry') [rain, cloud, wet] = [0, 0.3, 0.12];
  if (mood === 'drizzle') [rain, cloud, wet] = [0.3, 0.8, 0.85];
  if (mood === 'storm') [rain, cloud, wet, wind] = [1, 0.96, 1, 9];
  if (mood === 'mist') [rain, wind, haze, wet] = [0, 0.6, 1.5, 0.7];
  const from = (Math.atan2(-g('u'), -g('v')) + Math.PI * 2) % (Math.PI * 2),
    d = heading(from, 0),
    s = Math.max(0.3, wind) * 0.3;
  return { rain, cloud, haze, wind, wet, from, mm, temp: g('temp') + 3.2 * Math.cos(((hour - 14.5) / 12) * Math.PI), vector: [-d[0] * s, -d[2] * s] };
}
const points = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const compass = (r: number) => points[Math.round((r / (Math.PI * 2)) * 8) % 8];
