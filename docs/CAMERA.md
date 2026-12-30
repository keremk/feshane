# Filming Feshane

Run `pnpm install --frozen-lockfile` once with Node 24 and pnpm 10, then
`pnpm dev`. Open [the set](http://127.0.0.1:5192/) in a browser with hardware
acceleration and WebGL 2. Wait for the first view of the quay to appear.

Press **V** or choose **Shots → Play the camera sequence**. The 36-second
rehearsal has 12 moving shots. It travels from the water through the gate,
pulls focus from the rifles to a lantern, then picks up the story at the
tiled roof. The last three shots follow the motorboat and look towards the
old city at dawn. **Esc**, **V** or a tap on the picture returns to the previous
camera, time and weather. Each rehearsal starts the launch on the same mark.

The 22 individual camera positions are also available under **Shots**.
The October dates are lighting choices. See [Evidence and staging](SOURCES.md)
for the historical references and the choices made for the film.

On phones and tablets, drag **Move** at the lower left to walk. Push up
to move forward, down to back up, or sideways to sidestep. Drag the scene
with your other thumb to turn as you move. Release the circle to stop.
Tap the scene to close an open panel and bring the circle back.

## Local review files

The `renders/` folder stays outside Git. This workspace has the following
files from the camera study.

| File or folder | Use |
| --- | --- |
| `feshane-night-passage.mp4` | 1920 × 804 review copy with a chapter at every cut |
| `feshane-night-passage-4k.mp4` | 3840 × 1606 version of the same silent 30 fps sequence |
| `feshane-shots-4k/` | All 12 shots as separate clips in playback order |
| `feshane-contact-sheet.jpg` | The lens and starting timecode of each clip, in minutes, seconds and frames |
| `feshane-comparison.jpg` | Five original and revised views at matching camera positions |
| `feshane-stills/` | Fourteen widescreen 4K stills and three 16∶9 views |

## Working the camera

| Control | Effect |
| --- | --- |
| Drag or press **L** | Look around. Esc releases a locked pointer. |
| **W A S D** | Walk. Hold Shift to run or C to lower the camera. |
| **F**, then **E / Q** | Fly the camera and move up or down. F returns to the ground. |
| **1** through **9** | Recall the first nine shots, including both banks of the Haliç. |
| **B** | Compose for 2.39∶1. The widescreen still omits the black bars. |
| **Shift-click** in the image | Set the focal plane on the surface under the pointer. Deep focus switches to f/2.8. |
| **P** | Save a 4K PNG without the controls. |
| **H** | Hide or show the controls. |
| **M** | Toggle the scene’s sound. Image sequences are silent. |

**Camera** uses a 24.9 mm Super 35 gate. A smaller f-number softens objects
farther from the focal plane. Exposure is a separate control, so focus can
change without a brightness jump. For a useful test, choose **By lantern
light** and shift-click alternately on the rifle stocks and the lantern
frame. Use **Move panel right** or **Move panel left** on desktop to keep
the subject visible. The camera reads depth from opaque surfaces. Through a window or
near a thin wire, use **Focus distance** to set the exact plane.

**Time and weather** lets you change the date, simulate a day and try
different weather. **Back to 21 October** restores the starting light after
the dawn view. The extra moonlight and the cool shaft entering the weaving
hall are cinematic lighting choices.

## Stills and motion

**Save 4K still** uses the full output size at any live setting. It gathers
32 samples for deep focus or 64 through the lens for a finite aperture. A
16∶9 window gives 3840 × 2160. The 2.39 frame gives 3840 × 1607. The long
edge stays at 3840 for portrait windows.

The following commands run in the developer console of a loaded
`pnpm dev` tab. They write frames locally to `renders/`. The production
build has no development console API or file-writing endpoint.

```js
const { exportSequence } = await import('/tools/reel.mjs')
const take = await exportSequence()
console.log(take)
```

By default this writes 1,080 PNGs at 1920 × 804 with three shutter samples.
Allow about 2 GiB and keep the tab open. Each output gets a timestamped
prefix. Change `format` to `'jpg'` for smaller files. The simulation advances
in fixed steps, so a slow frame increases rendering time without dropping
a frame from the edit.

For a high-quality excerpt, this renders the focus pull at 3840 × 1606.
Frame numbers start at zero and the end is exclusive. Omit `first` and
`end` for the whole film. Allow about 12 GiB for the complete 4K PNG
sequence. The even height is convenient for 4∶2∶0 video.

```js
const shot = await exportSequence({
  width: 3840, samples: 32, focusSamples: 64, first: 396, end: 483
})
```

At eight samples or more, the renderer integrates light before applying
glare and film response. Each sample has its own camera pose, subpixel
offset and, where applicable, point on the lens. A 180° shutter exposes
1/60 second at 30 fps. Shorter tests use the interactive lens. Use
`focusSamples` to spend more time on the shallow-focus shots.

The renderer works in batches of eight samples to keep the graphics queue
short. Leave the tab visible and let one full-resolution export finish at a
time. On a graphics reset, reload the scene and check the last saved frame.
To resume, pass the same `prefix`, resolution, format
and sample counts, then set `first` to the first missing frame. Reusing the
same prefix and frame numbers replaces those images. Esc or a tap on the
view stops the loop after the current batch. The camera returns to its starting
position on completion or interruption.

To encode the entire film with FFmpeg, set `prefix` to the returned prefix.
The chapter file puts a marker and a keyframe on each cut so you can jump
to a shot in a player that supports chapters. Run from the project directory.

```sh
prefix=feshane-REPLACE_WITH_TIMESTAMP
node tools/chapters.mjs > "renders/$prefix.txt"
ffmpeg -framerate 30 -start_number 0 -i "renders/$prefix-%04d.png" \
  -i "renders/$prefix.txt" -map 0:v:0 -map_metadata 1 -map_chapters 1 \
  -frames:v 1080 -force_key_frames chapters \
  -an -vf 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p' \
  -c:v libx264 -preset slow -crf 15 -colorspace bt709 -color_primaries bt709 \
  -color_trc bt709 -movflags +faststart "renders/$prefix.mp4"
```

For an excerpt, set `-start_number` to the first frame, replace 1080 with
the number of frames and omit the second input, mapping and keyframe flags.

### Frame ranges for the edit

These are the values to pass as `first` and `end`. The start of the next
shot is always the end of the current one. The camera moves and the
focus pulls live in [sequence.ts](../src/sequence.ts).

| First | End | Shot | Lens | Focus |
| ---: | ---: | --- | ---: | --- |
| 0 | 117 | Approach across the Haliç | 27 mm | Deep |
| 117 | 219 | From the quay | 17 mm | Deep |
| 219 | 300 | Through the gates | 24 mm | Deep |
| 300 | 396 | Under the iron columns | 21 mm | Deep |
| 396 | 483 | Rifle stocks to lantern | 50 mm | f/2, 4.96 to 2.37 m |
| 483 | 564 | Lifted tiles | 28 mm | f/3.2, 2.78 to 2.19 m |
| 564 | 642 | Down the rope | 22 mm | f/4.5, 2.23 to 7.24 m |
| 642 | 726 | The timber landing | 18 mm | Deep |
| 726 | 798 | Into the skiff | 27 mm | f/2.8, 3.18 to 2.69 m |
| 798 | 882 | At the wheel | 55 mm | f/3.2, 5.42 m |
| 882 | 990 | Riding beside Avniye | 26 mm | Deep |
| 990 | 1080 | Dawn over the old city | 71 mm | Deep |

## Preview performance

**Camera → Live resolution** shows the current render size and measured
frame rate. Choose **1440p** or **4K** for extra detail on a faster graphics
card. **1080p** gives a smaller fixed image. At 16∶9 these render at
2560 × 1440, 3840 × 2160 and 1920 × 1080 respectively. Other windows keep
their shape within the selected pixel budget. A smaller screen can still
benefit from a larger render because the browser scales it down to fit.
These settings leave 4K stills and exported sequences unchanged.

Choose **Automatic** if movement slows down. This is the default on each
page load. It leaves brief dips alone, reduces the size if playback stays
below 27 fps and restores detail after sustained playback above 35 fps.
The range is 60–100% of the preview limit. **Full preview**, **85% preview**
and **70% preview** lock the scale relative to that same limit.

On desktop, Automatic starts at full preview resolution with a limit of
2.9 million pixels. Phones and tablets start at 70% of a 720,000-pixel
preview and use smaller surface and shadow textures to reduce memory use.
The first move to the water or dawn skyline can briefly pause on mobile
while the browser prepares that view. Fixed resolutions and 4K stills can
still use substantial memory.

To repeat the camera test in a visible development tab, run

```js
const { playback } = await import('/tools/playback.mjs')
await playback({ scale: 1, seconds: 8.5 })
await playback({ scale: 0, seconds: 8.5 })
```

A scale of 1 tests full preview resolution. A scale of 0 tests the
automatic controller. Each shot starts with 1.25 seconds to settle before
timing display callbacks. The test restores the previous camera and light.

### Measurements on an Apple M2

The figures below are frames per second in headless Chrome 159 with the
Metal renderer. Each move ran for 8.5 seconds after warmup. The 1080p
columns use the same fixed 1920 × 1080 drawing buffer. The last column
uses a 1512 × 982 browser window at 2× display density with automatic
scaling. The preview stayed at its full 2113 × 1372 size throughout that
test. The display refresh rate limited measurements to 60 fps.

| Camera move | 1080p before | 1080p now | High-density preview |
| --- | ---: | ---: | ---: |
| Quay | 30.5 | 49.8 | 40.4 |
| Porch | 32.1 | 43.5 | 34.6 |
| Hall | 32.9 | 44.6 | 34.8 |
| Rifle racks | 30.0 | 36.5 | 29.4 |
| Lantern | 32.0 | 40.0 | 31.5 |
| River | 50.1 | 59.9 | 49.9 |
| High crane | 25.1 | 34.4 | 29.4 |
| Tracking the launch | 60.0 | 60.0 | 60.0 |

The first seven moves follow the same camera paths as the original scene
at `7f94087`. The two close-ups now include depth of field. The tracking
test rides beside the boat, whose course and speed have changed. At 1080p,
95% of frame intervals in every move were 33.4 ms or shorter. The crane and
rifle views occasionally took 50 ms at the larger size. Device, power mode, heat and
other GPU work all affect these figures.

In two separate runs of the production build with automatic scaling,
**V** played the full 36-second sequence, including all 12 shots and the
change in light at dawn. Both runs started with a fresh tab. The set
prepares reflections, waves and the dawn skyline while loading.

| Live preview | Frames shown | Average | 95% of frame intervals | Longest interval |
| --- | ---: | ---: | ---: | ---: |
| 1920 × 1080 | 1,876 | 52.1 fps | ≤ 33.4 ms | 33.4 ms |
| 2113 × 1372 | 1,587 | 44.0 fps | ≤ 33.4 ms | 50.0 ms |

The slowest part of the edit was the start of the pull from the rifles to
the lantern. The full shot averaged 29.5 fps at the larger size. Eight
frames took about 50 ms there, leaving the in-focus rack at full detail.
At 1080p the same shot averaged 36.7 fps. The overhead skiff shot with
the new ripples averaged 59.6 fps at 1080p and 52.1 fps at the larger
size. The closer view through the wheelhouse glass averaged 42.1 and
34.3 fps respectively. Both runs kept full preview resolution.

These are real-time preview measurements. The 4K export computes multiple
samples for each frame and takes longer than playback. Its frame rate in
the edit is independent of the speed of the computer. For planning, one
complete 4K pass with 32 and 64 samples took about 35 minutes on this M2,
excluding setup and video encoding.

## Updating the lighting after a set change

If you move a wall or stationary lamp, reload the development scene, let
it finish opening and run `await window.feshane.measure(3)` in its browser
console. This calculates three passes of reflected light at 5,559 positions
and replaces `public/light.bin`. It can take several minutes. Camera moves,
focus and weather changes use the existing light data.

Run `pnpm test` to check the resolution controller, visibility of the water
through the gate, camera timing, shutter samples and restoration after an
interrupted export. Run `pnpm build` for type checking and the production
build.
