// Quick look at single moments: node scripts/shots.mjs <out dir> <v|w> <q> <samples> <t,t,t...>
import { bundle } from '@remotion/bundler'; import { openBrowser, renderStill, selectComposition } from '@remotion/renderer'; import { mkdirSync, existsSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ad = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), [out, f, q, s, ts] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.join(ad, 'src/index.ts'), publicDir: path.join(ad, 'public') });
const browserExecutable = process.env.CHROME || (existsSync('/opt/pw-browsers/chromium_headless_shell') ? '/opt/pw-browsers/chromium_headless_shell' : undefined), chromiumOptions = { gl: 'swangle' }, inputProps = { format: f, q: +q, samples: +s, sound: false };
const puppeteerInstance = await openBrowser('chrome', { browserExecutable, chromiumOptions, chromeMode: 'headless-shell' }); const onBrowserLog = l => l.type === 'error' && console.log(l.text.slice(0, 900));
const composition = await selectComposition({ serveUrl, id: f === 'v' ? 'vertical' : 'wide', inputProps, puppeteerInstance, browserExecutable, chromiumOptions });
await Promise.all([0, 1].map(async w => { const l = ts.split(','); for (let i = w; i < l.length; i += 2) { const a = Date.now(); await renderStill({ serveUrl, composition, inputProps, puppeteerInstance, chromiumOptions, onBrowserLog, timeoutInMilliseconds: 240000, frame: Math.round(+l[i] * 60), output: path.join(out, `${f}-${(+l[i]).toFixed(2).padStart(5, '0')}.png`), overwrite: true }); console.log(l[i], Date.now() - a, 'ms'); } }));
await puppeteerInstance.close({ silent: true }); process.exit(0);
