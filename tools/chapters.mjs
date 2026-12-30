// FFmpeg chapter markers for the complete camera sequence, in edit frames.
import { takes } from '../src/sequence.ts';

const escape = text => text.replace(/[\\=;#\n]/g, '\\$&');
const lines = [';FFMETADATA1', 'title=Feshane  •  Night passage', 'comment=Camera study for the film. The climb and the transfer are staged.'];
let frame = 0;
for (const { setup, frames } of takes) {
  lines.push('[CHAPTER]', 'TIMEBASE=1/30', 'START=' + frame, 'END=' + (frame + frames), 'title=' + escape(setup.name));
  frame += frames;
}
console.log(lines.join('\n'));
