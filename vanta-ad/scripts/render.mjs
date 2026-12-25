// Renders the film. Full quality: node scripts/render.mjs            One format: node scripts/render.mjs vertical
// Animatic: node scripts/render.mjs vertical --q 0.333 --samples 0.4 --step 2 --out animatic
// A shard renders part of the film without joining it: --from 0 --to 599
import { bundle } from '@remotion/bundler'; import { openBrowser, renderFrames, renderStill, selectComposition } from '@remotion/renderer'; import { execFileSync } from 'node:child_process'; import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ad = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const q = +opt('q', 1), samples = +opt('samples', 1), step = +opt('step', 1), tag = opt('out', ''), conc = +opt('concurrency', 4), from = +opt('from', 0), to = +opt('to', 1799), only = argv.find((a, i) => /^(vertical|wide)$/.test(a) && !argv[i - 1]?.startsWith('--'));
const FF = process.env.FFMPEG || 'ffmpeg', browserExecutable = process.env.CHROME || (existsSync('/opt/pw-browsers/chromium_headless_shell') ? '/opt/pw-browsers/chromium_headless_shell' : undefined), chromiumOptions = { gl: process.env.GL || 'swangle' };
const serveUrl = await bundle({ entryPoint: path.join(ad, 'src/index.ts'), publicDir: path.join(ad, 'public') });
const THUMB = { vertical: 2.6, wide: 2.6 }; // seconds: the closed candle under the hook line
for (const id of only ? [only] : ['vertical', 'wide']) {
  const inputProps = { format: id === 'vertical' ? 'v' : 'w', q, samples, sound: false }, dir = path.join(ad, 'out/frames', `${id}${tag && '-' + tag}`); mkdirSync(dir, { recursive: true });
  const composition = await selectComposition({ serveUrl, id, inputProps, browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000 });
  // finished frames are kept, so an interrupted render picks up where it stopped (delete out/frames after changing the film)
  const have = new Set(readdirSync(dir).filter(f => statSync(path.join(dir, f)).size > 0)), name = i => `f${String(i).padStart(5, '0')}.png`; const todo = []; for (let i = from; i <= to; i += step) if (!have.has(name(i / step))) todo.push(i);
  const t0 = Date.now(); let n = 0, next = 0; // one browser per worker: tabs of one browser would share a single graphics process
  await Promise.all(Array.from({ length: Math.min(conc, todo.length) }, async () => { const puppeteerInstance = await openBrowser('chrome', { browserExecutable, chromiumOptions }); while (next < todo.length) { const run = todo.slice(next, next += 60); const a = run[0], b = run.at(-1); if (step === 1 && b - a === run.length - 1 && run.length > 1) { const tmp = path.join(dir, `.tmp${a}`); mkdirSync(tmp, { recursive: true });
      await renderFrames({ serveUrl, composition, inputProps, puppeteerInstance, chromiumOptions, concurrency: 1, imageFormat: 'png', outputDir: null, frameRange: [a, b], timeoutInMilliseconds: 240000, onStart: () => {}, onFrameUpdate: () => {}, onFrameBuffer: async (buf, f) => { const { writeFileSync, renameSync } = await import('node:fs'); writeFileSync(path.join(tmp, 'x'), buf); renameSync(path.join(tmp, 'x'), path.join(dir, name(f))); n++; if (n % 60 === 0) console.log(`${id} ${n}/${todo.length} ${((Date.now() - t0) / n / 1000).toFixed(2)} s/frame`); } }); rmSync(tmp, { recursive: true }); }
    else await renderFrames({ serveUrl, composition, inputProps, puppeteerInstance, chromiumOptions, concurrency: 1, imageFormat: 'png', outputDir: null, frameRange: [a, b], everyNthFrame: step, timeoutInMilliseconds: 240000, onStart: () => {}, onFrameUpdate: () => {}, onFrameBuffer: async (buf, f) => { const { writeFileSync } = await import('node:fs'); writeFileSync(path.join(dir, name(Math.round(f / step))), buf); n++; } }); } await puppeteerInstance.close({ silent: true }); }));
  console.log(`${id}: ${n} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (from > 0 || to < 1799) continue;
  const out = path.join(ad, tag ? `out/${tag}-${id}.mp4` : `vanta-ad-${id}.mp4`);
  execFileSync(FF, ['-v', 'error', '-y', '-framerate', String(60 / step), '-i', path.join(dir, 'f%05d.png'), '-i', path.join(ad, 'public/score.wav'), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', tag ? 'veryfast' : 'slow', '-crf', tag ? '20' : '16', '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '320k', '-t', '30', '-movflags', '+faststart', out], { stdio: 'inherit' });
  if (!tag) execFileSync(FF, ['-v', 'error', '-y', '-i', path.join(dir, name(Math.round(THUMB[id] * 60))), path.join(ad, `vanta-ad-${id}-thumbnail.png`)]); console.log('wrote', path.relative(ad, out));
}
process.exit(0);
