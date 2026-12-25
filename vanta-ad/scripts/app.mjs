// Opens the real, unmodified app (built from ../src into a temp folder) on the sample journal.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { journal, TODAY } from '../sample/journal.mjs';
import { chartPNG } from '../sample/charts.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)); const ad = path.join(here, '..'), repo = path.join(ad, '..');
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
export async function openApp({ width, height, scale }) {
  const tmp = mkdtempSync(path.join(tmpdir(), 'vanta-ad-'));
  for (const d of ['src', 'assets']) cpSync(path.join(repo, d), path.join(tmp, d), { recursive: true });
  execFileSync('python3', ['-I', path.join(tmp, 'src/build.py')]);
  const html = readFileSync(path.join(tmp, 'vanta.html'), 'utf8'); rmSync(tmp, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: 'reduce', timezoneId: 'America/New_York', locale: 'en-US' });
  await page.clock.install({ time: new Date(TODAY + '-05:00') }); await page.clock.resume();
  // SF Pro may only be used on Apple systems, so Inter (same skeleton, optical sizes) stands in for the system font
  const inter = readFileSync(path.join(ad, 'node_modules/@fontsource-variable/inter/files/inter-latin-opsz-normal.woff2')).toString('base64');
  const data = journal();
  await page.setContent('<canvas></canvas>');
  for (const [i, t] of data.trades.entries()) t.images = [await page.evaluate(chartPNG, { seed: i + 3, up: t.outcome !== 'loss', w: 960, h: 600 })];
  await page.route('http://vanta.local/', r => r.fulfill({ contentType: 'text/html', body: html }));
  await page.addInitScript(json => { const store = json;
    window.webkit = { messageHandlers: { vanta: { postMessage: async m => m.action === 'load' ? store : m.action === 'info' ? { path: '/sample', custom: false } : m.action === 'imageSave' ? m.data : m.action === 'notionStatus' ? { connected: false } : true } } }; }, JSON.stringify(data));
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://vanta.local/');
  await page.addStyleTag({ content: `@font-face{font-family:VUI;src:url(data:font/woff2;base64,${inter}) format('woff2');font-weight:100 900}
    html body,body *{font-family:VUI!important;font-optical-sizing:auto} *{caret-color:transparent!important}` });
  await page.evaluate(() => { Startup.end(); return document.fonts.ready; }); await page.waitForTimeout(400);
  return { page, browser, errors };
}
