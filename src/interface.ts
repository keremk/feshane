// The panel over the picture. All of it can be hidden with H.
import type { Film } from './render/film.ts';
import { resolutions, type Resolution } from './render/cadence.ts';
import { quality } from './render/quality.ts';
import type { Walk } from './render/walk.ts';
import type { State } from './main.ts';
import type { Sound } from './sound.ts';
import { compass, type Mood, type Report } from './weather.ts';
import { shots, type Shot } from './shots.ts';
import { totalFrames } from './sequence.ts';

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
  preview(play: boolean): void;
  playing(): boolean;
  still(wide: number): Promise<void>;
  pullFocus(x: number, y: number): void;
  playback(): number;
  resolution(mode: Resolution): void;
}
const moods: [Mood, string][] = [['record', 'Reconstructed for the date'], ['dry', 'Clear and dry'], ['mist', 'Mist on the water'], ['drizzle', 'Light rain'], ['storm', 'Storm']];
// Every preset must have a matching option, including the in-between
// focal lengths and stops used by the close shots.
const choices = (values: number[], key: 'lens' | 'aperture') =>
  Array.from(new Set([...values, ...shots.flatMap(s => s[key] ? [s[key]] : [])])).sort((a, b) => a - b);
const lenses = choices([16, 18, 21, 24, 27, 35, 50, 75, 100, 135], 'lens');
const apertures = choices([1.4, 2, 2.8, 4, 5.6, 8, 11, 16], 'aperture');
const clock = (h: number) => {
  const m = Math.round(h * 60) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
export function interfaceOf(d: Desk) {
  const { walk, film, canvas, state, stops, sound } = d,
    hud = document.querySelector<HTMLElement>('#hud')!;
  const help = quality.mobile ? 'Help' : 'Keys';
  hud.innerHTML = `
    ${quality.mobile ? `<div id="stick" role="group" aria-label="Drag to move. Release to stop.">
      <svg viewBox="0 0 100 100" aria-hidden="true"><path d="M45 13l5-5 5 5 M45 87l5 5 5-5 M13 45l-5 5 5 5 M87 45l5 5-5 5"/></svg>
      <span>Move</span>
    </div>` : ''}
    <div class="slate"><b></b><span></span></div>
    <div class="tools" role="toolbar" aria-label="Scene">
      <button data-sheet="shots" aria-expanded="false">Shots</button>
      <button data-sheet="light" aria-expanded="false">Time and weather</button>
      <button data-sheet="camera" aria-expanded="false">Camera</button>
      <button data-sheet="keys" aria-expanded="false">${help}</button>
      <button id="sound" aria-pressed="false">Sound</button>
    </div>
    <section class="sheet" id="shots" aria-label="Shots" hidden>
      <button id="sequence">Play the camera sequence · ${totalFrames / 30} s<small>${quality.mobile ? 'Tap the scene to return' : 'V to play · Esc or tap to return'}</small></button>
      <div class="list">${shots.map((s, i) => `<button data-shot="${i}">${s.name}<small>${s.note}</small></button>`).join('')}</div>
    </section>
    <section class="sheet" id="light" aria-label="Time and weather" hidden>
      <label><span>Night of October 1920 <output id="o-day"></output></span><input type="range" id="day" min="1" max="31" step="1"></label>
      <label><span>Clock <output id="o-hour"></output></span><input type="range" id="hour" min="0" max="23.95" step="0.05"></label>
      <div class="row"><button id="run" aria-pressed="false">Let time run</button><button id="raid">Back to 21 October</button></div>
      <label><span>Weather</span><select id="mood">${moods.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>
      <label><span>Extra film moonlight <output id="o-moonbox"></output></span><input type="range" id="moonbox" min="0" max="3" step="0.1"></label>
      <p id="facts"></p>
    </section>
    <section class="sheet left" id="camera" aria-label="Camera" hidden>
      <label><span>Live resolution <output id="speed"></output></span>
        <select id="resolution">${Object.entries(resolutions).map(([id, preset]) => `<option value="${id}">${preset.label}</option>`).join('')}</select>
      </label>
      <p class="hint">Try 1440p or 4K for more detail. Choose Automatic if movement feels slow.</p>
      <div class="optics">
        <label><span>Lens on Super 35</span><select id="lens">${lenses.map((l) => `<option value="${l}">${l} mm</option>`).join('')}</select></label>
        <label><span>Aperture</span><select id="aperture"><option value="0">Deep focus</option>${apertures.map((n) => `<option value="${n}">f/${n}</option>`).join('')}</select></label>
      </div>
      <label><span>Focus distance <output id="o-focus"></output></span><input type="range" id="focus" min="-2" max="9" step="0.01"></label>
      <p class="hint">Shift-click the picture to focus on a subject.</p>
      <label><span>Exposure <output id="o-stops"></output></span><input type="range" id="stops" min="-2" max="3" step="0.1"></label>
      <label><span>Colour, cool to warm <output id="o-warmth"></output></span><input type="range" id="warmth" min="-2" max="2" step="0.1"></label>
      <label><span>Grain <output id="o-grain"></output></span><input type="range" id="grain" min="0" max="2" step="0.1"></label>
      <div class="row"><button id="bars" aria-pressed="false">2.39 frame</button><button id="crane" aria-pressed="false">Crane</button></div>
      <div class="row"><button id="still">Save 4K still</button><button id="dock">Move panel right</button></div>
      <p id="said" role="status">Stills always use full resolution and hide the panel.</p>
    </section>
    <section class="sheet" id="keys" aria-label="${help}" hidden><dl>
      ${quality.mobile ? `<dt>Move</dt><dd>Drag the circle up to walk forward, down to back up or sideways to sidestep. Release to stop.</dd>
      <dt>Look</dt><dd>Drag the scene with your other thumb to turn while walking.</dd>
      <dt>Shots</dt><dd>Jump to a viewpoint or play the sequence. Tap the scene to stop playback.</dd>
      <dt>Crane</dt><dd>Turn on Crane in Camera to fly. Look up or down while moving forward to change height.</dd>` : `
      <dt>V</dt><dd>Play the sequence. Esc returns to your view.</dd>
      <dt>W A S D</dt><dd>Walk or hold Shift to run</dd><dt>Drag</dt><dd>Look around</dd><dt>L</dt><dd>Lock the pointer. Esc releases it.</dd><dt>C</dt><dd>Lower the camera while held</dd>
      <dt>F</dt><dd>Lift off as a crane. E goes up and Q goes down.</dd><dt>1 to 9</dt><dd>Go to a shot</dd><dt>B</dt><dd>2.39 frame</dd><dt>M</dt><dd>Sound</dd><dt>P</dt><dd>Save a 4K still</dd><dt>H</dt><dd>Hide or show the panel</dd>`}</dl></section>`;
  const $ = <E extends HTMLElement = HTMLInputElement>(id: string) => hud.querySelector<E>(`#${id}`)!,
    b = hud.querySelector('.slate b')!,
    s = hud.querySelector('.slate span')!;
  const pad = hud.querySelector<HTMLElement>('#stick');
  const stopWalking = pad && walk.bindStick(pad);
  if (pad) canvas.setAttribute('aria-label', 'The Feshane depot at night. Drag to look. Drag the Move circle to walk.');
  const show = (id?: string) => {
    for (const q of hud.querySelectorAll<HTMLElement>('.sheet')) q.hidden = q.id !== id || !q.hidden;
    if (pad) {
      pad.hidden = !!hud.querySelector('.sheet:not([hidden])');
      if (pad.hidden) stopWalking?.();
    }
    for (const q of hud.querySelectorAll('[data-sheet]')) q.setAttribute('aria-expanded', String(!$(q.getAttribute('data-sheet')!).hidden));
  };
  const range: [string, () => number, (v: number) => void, (v: number) => string][] = [
    ['day', () => state.day, (v) => ((state.day = v), d.apply()), (v) => String(v)],
    ['hour', () => state.hour, (v) => ((state.hour = v), d.apply()), clock],
    ['moonbox', () => state.moonbox, (v) => ((state.moonbox = v), d.apply()), (v) => (v ? `${v.toFixed(1)}×` : 'off')],
    ['focus', () => Math.log2(film.look.focus), (v) => {
      film.look.focus = 2 ** v;
      if (!film.look.aperture) film.look.aperture = 2.8;
    }, (v) => film.look.aperture ? `${(2 ** v).toFixed(v < 3 ? 2 : 1)} m` : 'Deep focus'],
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
    $('aperture').value = String(film.look.aperture);
    const fps = d.playback();
    $('speed').textContent = `${film.size.x} × ${film.size.y}${fps ? ` · ${fps.toFixed(1)} fps` : ''}`;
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
  for (const id of ['lens', 'aperture'] as const) $(id).addEventListener('change', () => {
    film.look[id] = Number($(id).value);
    film.cut();
    say();
  });
  $('resolution').addEventListener('change', () => {
    d.resolution($('resolution').value as Resolution);
    say();
  });
  canvas.addEventListener('click', (e) => {
    if (!e.shiftKey || document.pointerLockElement) return;
    const box = canvas.getBoundingClientRect();
    d.pullFocus((e.clientX - box.left) / box.width, 1 - (e.clientY - box.top) / box.height);
    say();
  });
  const run = () => (state.running = !state.running),
    bars = () => (film.look.bars = film.look.bars ? 0 : 1),
    crane = () => (walk.fly ? walk.set(walk.at.x, Math.min(32, walk.at.z), walk.yaw, walk.pitch) : walk.set(walk.at.x, walk.at.z, walk.yaw, walk.pitch, walk.at.y + 1.7)),
    noise = () => void sound.toggle().then(say),
    still = async () => {
      if ($('still').disabled || film.gathered) return;
      $('still').disabled = true;
      // The shutter can stay open across many animation callbacks. Keep
      // changes to the light and camera out of those samples.
      hud.inert = canvas.inert = true;
      try {
        $('said').textContent = 'Developing the still…';
        await new Promise((r) => setTimeout(r, 30));
        await d.still(3840);
        $('said').textContent = 'The still is in your downloads.';
      } catch (error) {
        $('said').textContent = 'The still could not be saved. Try capturing again.';
        console.error(error);
      } finally {
        hud.inert = canvas.inert = false;
        $('still').disabled = false;
      }
    };
  function preview() {
    stopWalking?.();
    show();
    canvas.focus();
    d.preview(!d.playing());
    say();
  }
  hud.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest('button');
    if (!t) return;
    if (t.id === 'sequence') preview();
    else if (t.dataset.sheet) show(t.dataset.sheet);
    else if (t.dataset.shot) {
      d.go(shots[Number(t.dataset.shot)]);
      if (pad) show();
    }
    else if (t.id === 'run') run();
    else if (t.id === 'raid') (Object.assign(state, { day: 21, hour: 23.4, mood: 'record', moonbox: 0, running: false }), d.apply());
    else if (t.id === 'bars') bars();
    else if (t.id === 'crane') crane();
    else if (t.id === 'sound') noise();
    else if (t.id === 'still') void still();
    else if (t.id === 'dock') t.textContent = $('camera').classList.toggle('left') ? 'Move panel right' : 'Move panel left';
    say();
  });
  addEventListener('keydown', (e) => {
    if (hud.inert || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if ((e.target as HTMLElement).closest?.('input,select')) {
      if (!['KeyH', 'KeyV', 'KeyP', 'Escape'].includes(e.code)) return;
      canvas.focus();
    }
    if (e.code === 'KeyV') return preview();
    if (d.playing()) {
      if (e.code === 'Escape') preview();
      if (e.code === 'KeyM') noise();
      if (e.code === 'KeyP') void still();
      return;
    }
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
  canvas.addEventListener('pointerdown', e => {
    if (d.playing()) preview();
    else if (!e.shiftKey || $('camera').hidden) show();
  });
  say();
  setInterval(say, 500);
}
