# Vanta launch film

30 seconds, 60 fps, made entirely in code. Two separately framed versions: `vanta-ad-vertical.mp4` (1080x1920) and `vanta-ad-wide.mp4` (1920x1080), each with a thumbnail. The app itself is not modified.

```bash
npm install
npm run capture   # runs the real app on an invented journal and lifts its components as layers
npm run score     # synthesises the soundtrack
npm run render    # renders both videos and thumbnails (add: -- vertical, or -- wide)
npm run check     # verifies the finished files
```

`npm run studio` opens the film for scrubbing. A quick animatic: `node scripts/render.mjs vertical --q 0.25 --samples 0.35 --step 2 --out animatic`.
Needs Node 20+, Python 3 and ffmpeg. `capture` also needs Playwright. On a machine with a graphics card, `GL=angle npm run render` is far faster. Finished frames are kept in `out/frames`: delete that folder after changing the film, or old frames are reused.

| Part | What it is |
|---|---|
| `STORYBOARD.md` | Shots, joins and which real features appear |
| `sample/` | The invented journal and chart screenshots |
| `src/engine/timeline.js` | Camera and candle as pure functions of time, shared by picture and sound |
| `src/engine/film.js`, `shaders.js` | The Three.js scene and the sub-frame renderer |
| `src/engine/overlay.js` | Titles and the closing mark |
| `scripts/` | Capture, score, render, stills and checks |

The finished videos are left out of git because of their size: `npm run render` recreates them exactly.

The interface is set in Inter, because Apple's SF Pro may not be used outside Apple platforms. To use SF Pro, run the capture on your Mac without the font override in `scripts/app.mjs`.

Fonts: Inter, Caveat, Reenie Beanie and Nanum Pen Script, all under the SIL Open Font License. Remotion is free for individuals and small teams; larger companies need its licence.
