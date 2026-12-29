// The panel over the picture. All of it can be hidden with H.
import type { Film } from './render/film.ts';
import type { Walk } from './render/walk.ts';
import type { State } from './main.ts';
import type { Sound } from './sound.ts';
import { compass, type Mood, type Report } from './weather.ts';
import { shots, type Shot } from './shots.ts';

interface Desk {
  walk: Walk;
  film: Film;
  canvas: HTMLCanvasElement;
  state: State;
  stops: { value: number };
  sound: Sound;
  weather(): Report;
  apply(): void;
  go(s: Shot): void;
  still(wide: number): Promise<void>;
}
const moods: [Mood, string][] = [['record', 'Reconstructed for the date'], ['dry', 'Clear and dry'], ['mist', 'Mist on the water'], ['drizzle', 'Light rain'], ['storm', 'Storm']];
const lenses = [16, 18, 21, 24, 27, 35, 50, 75, 100, 135];
const clock = (h: number) => {
  const m = Math.round(h * 60) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
export function interfaceOf(d: Desk) {
  const { walk, film, canvas, state, stops, sound } = d,
    hud = document.querySelector<HTMLElement>('#hud')!;
  hud.innerHTML = `
    <div class="slate"><b></b><span></span></div>
    <div class="tools" role="toolbar" aria-label="Scene">
      <button data-sheet="shots" aria-expanded="false">Shots</button>
      <button data-sheet="light" aria-expanded="false">Time and weather</button>
      <button data-sheet="camera" aria-expanded="false">Camera</button>
      <button data-sheet="keys" aria-expanded="false">Keys</button>
      <button id="sound" aria-pressed="false">Sound</button>
    </div>
    <section class="sheet" id="shots" aria-label="Shots" hidden><div class="list">${shots.map((s, i) => `<button data-shot="${i}">${s.name}<small>${s.note}</small></button>`).join('')}</div></section>
    <section class="sheet" id="light" aria-label="Time and weather" hidden>
      <label><span>Night of October 1920 <output id="o-day"></output></span><input type="range" id="day" min="1" max="31" step="1"></label>
      <label><span>Clock <output id="o-hour"></output></span><input type="range" id="hour" min="0" max="23.95" step="0.05"></label>
      <div class="row"><button id="run" aria-pressed="false">Let time run</button><button id="raid">Back to 21 October</button></div>
      <label><span>Weather</span><select id="mood">${moods.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>
      <label><span>Extra film moonlight <output id="o-moonbox"></output></span><input type="range" id="moonbox" min="0" max="3" step="0.1"></label>
      <p id="facts"></p>
    </section>
    <section class="sheet" id="camera" aria-label="Camera" hidden>
      <label><span>Lens on Super 35</span><select id="lens">${lenses.map((l) => `<option value="${l}">${l} mm</option>`).join('')}</select></label>
      <label><span>Exposure <output id="o-stops"></output></span><input type="range" id="stops" min="-2" max="3" step="0.1"></label>
      <label><span>Colour, cool to warm <output id="o-warmth"></output></span><input type="range" id="warmth" min="-2" max="2" step="0.1"></label>
      <label><span>Grain <output id="o-grain"></output></span><input type="range" id="grain" min="0" max="2" step="0.1"></label>
      <div class="row"><button id="bars" aria-pressed="false">2.39 frame</button><button id="crane" aria-pressed="false">Crane</button></div>
      <div class="row"><button id="still">Save 4K still</button></div>
      <p id="said" role="status">The still is saved as a PNG without the panel.</p>
    </section>
    <section class="sheet" id="keys" aria-label="Keys" hidden><dl>
      <dt>W A S D</dt><dd>Walk; hold Shift to run</dd><dt>Drag</dt><dd>Look around</dd><dt>L</dt><dd>Look without dragging; Esc ends it</dd><dt>C</dt><dd>Low camera, while held</dd>
      <dt>F</dt><dd>Lift off as a crane; E up, Q down</dd><dt>1 to 9</dt><dd>Go to a shot</dd><dt>B</dt><dd>2.39 frame</dd><dt>M</dt><dd>Sound</dd><dt>P</dt><dd>Save a 4K still</dd><dt>H</dt><dd>Hide or show the panel</dd></dl></section>`;
  const $ = <E extends HTMLElement = HTMLInputElement>(id: string) => hud.querySelector<E>(`#${id}`)!,
    b = hud.querySelector('.slate b')!,
    s = hud.querySelector('.slate span')!;
  const show = (id?: string) => {
    for (const q of hud.querySelectorAll<HTMLElement>('.sheet')) q.hidden = q.id !== id || !q.hidden;
    for (const q of hud.querySelectorAll('[data-sheet]')) q.setAttribute('aria-expanded', String(!$(q.getAttribute('data-sheet')!).hidden));
  };
  const range: [string, () => number, (v: number) => void, (v: number) => string][] = [
    ['day', () => state.day, (v) => ((state.day = v), d.apply()), (v) => String(v)],
    ['hour', () => state.hour, (v) => ((state.hour = v), d.apply()), clock],
    ['moonbox', () => state.moonbox, (v) => ((state.moonbox = v), d.apply()), (v) => (v ? `${v.toFixed(1)}×` : 'off')],
    ['stops', () => stops.value, (v) => (stops.value = v), (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)}`],
    ['warmth', () => film.look.warmth, (v) => (film.look.warmth = v), (v) => v.toFixed(1)],
    ['grain', () => film.look.grain, (v) => (film.look.grain = v), (v) => v.toFixed(1)],
  ];
  const say = () => {
    const w = d.weather();
    b.textContent = `${state.day} October 1920, ${clock(state.hour)}`;
    s.textContent = `${Math.round(w.temp)} °C, wind ${compass(w.from)} ${w.wind.toFixed(1)} m/s, ${w.rain > 0.02 ? 'rain' : w.cloud > 0.9 ? 'overcast' : w.cloud > 0.65 ? 'mostly cloudy' : w.cloud > 0.4 ? 'broken cloud' : 'clear'}`;
    for (const [id, get, , text] of range) {
      const v = get();
      if (document.activeElement !== $(id)) $(id).value = String(v);
      $(`o-${id}`).textContent = text(v);
    }
    $('mood').value = state.mood;
    $('lens').value = String(film.look.lens);
    $('run').setAttribute('aria-pressed', String(state.running));
    $('bars').setAttribute('aria-pressed', String(film.look.bars > 0));
    $('crane').setAttribute('aria-pressed', String(walk.fly));
    $('sound').setAttribute('aria-pressed', String(sound.on));
    $('facts').textContent =
      state.mood === 'record' ? `From the daily means of the NOAA 20th Century Reanalysis: about ${w.mm.toFixed(1)} mm of rain a day here. The hours between are estimated.` : 'This weather is chosen, not reconstructed.';
  };
  for (const [id, , put] of range)
    $(id).addEventListener('input', (e) => {
      put(Number((e.target as HTMLInputElement).value));
      say();
    });
  $('mood').addEventListener('change', (e) => ((state.mood = (e.target as HTMLSelectElement).value as Mood), d.apply(), say()));
  $('lens').addEventListener('change', (e) => ((film.look.lens = Number((e.target as HTMLSelectElement).value)), say()));
  const run = () => (state.running = !state.running),
    bars = () => (film.look.bars = film.look.bars ? 0 : 1),
    crane = () => (walk.fly ? walk.set(walk.at.x, Math.min(32, walk.at.z), walk.yaw, walk.pitch) : walk.set(walk.at.x, walk.at.z, walk.yaw, walk.pitch, walk.at.y + 1.7)),
    noise = () => void sound.toggle().then(say),
    still = async () => {
      $('said').textContent = 'Developing the still';
      await new Promise((r) => setTimeout(r, 30));
      await d.still(3840);
      $('said').textContent = 'The still is in your downloads.';
    };
  hud.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest('button');
    if (!t) return;
    if (t.dataset.sheet) show(t.dataset.sheet);
    else if (t.dataset.shot) d.go(shots[Number(t.dataset.shot)]);
    else if (t.id === 'run') run();
    else if (t.id === 'raid') (Object.assign(state, { day: 21, hour: 23.4, mood: 'record', moonbox: 0, running: false }), d.apply());
    else if (t.id === 'bars') bars();
    else if (t.id === 'crane') crane();
    else if (t.id === 'sound') noise();
    else if (t.id === 'still') void still();
    say();
  });
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || (e.target as HTMLElement).closest?.('input,select')) return;
    if (/^Digit[1-9]$/.test(e.code)) {
      const q = shots[Number(e.code[5]) - 1];
      if (q) d.go(q);
    } else if (e.code === 'KeyH') document.body.classList.toggle('clean');
    else if (e.code === 'KeyB') bars();
    else if (e.code === 'KeyF') crane();
    else if (e.code === 'KeyM') noise();
    else if (e.code === 'KeyL') walk.lock();
    else if (e.code === 'KeyP') void still();
    else if (e.code === 'Escape') show();
    else return;
    say();
  });
  canvas.addEventListener('pointerdown', () => show());
  say();
  setInterval(say, 500);
}
