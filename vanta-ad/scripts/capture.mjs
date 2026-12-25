// Lifts the app's real components off the page as separate transparent layers. Nothing is redrawn.
import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openApp } from './app.mjs';
import { HERO } from '../sample/journal.mjs';
const ad = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ad, 'public/layers'); mkdirSync(OUT, { recursive: true });
const meta = {}, errs = [];
const css = `html.iso,html.iso body,html.iso .app,html.iso main{background:transparent!important}
 html.iso *{visibility:hidden!important} html.iso .isoT,html.iso .isoT *{visibility:visible!important}
 html.iso .curve .mk,html.iso .curve .ml{display:none!important}
 html.iso .isoH,html.iso .isoH *{visibility:hidden!important} html.iso .isoX{color:transparent!important}`;
// show = what to keep, hide = parts to leave out, blank = keep the box but not its text
async function layer(page, name, show, { pad = 0, hide = [], blank = [], scale }) {
  const r = await page.evaluate(({ show, hide, blank, pad }) => {
    document.documentElement.classList.add('iso'); document.querySelectorAll('.isoT,.isoH,.isoX').forEach(e => e.classList.remove('isoT', 'isoH', 'isoX'));
    const els = show.flatMap(s => [...document.querySelectorAll(s)]); if (!els.length) throw new Error('missing ' + show);
    els.forEach(e => e.classList.add('isoT')); hide.forEach(s => document.querySelectorAll(s).forEach(e => e.classList.add('isoH'))); blank.forEach(s => document.querySelectorAll(s).forEach(e => e.classList.add('isoX')));
    const b = els.map(e => e.getBoundingClientRect()), x = Math.min(...b.map(r => r.left)) - pad, y = Math.min(...b.map(r => r.top)) - pad;
    return { x: Math.floor(x), y: Math.floor(y), w: Math.ceil(Math.max(...b.map(r => r.right)) + pad - x), h: Math.ceil(Math.max(...b.map(r => r.bottom)) + pad - y) };
  }, { show, hide, blank, pad });
  const vp = page.viewportSize(), x0 = Math.max(0, r.x), y0 = Math.max(0, r.y), clip = { x: x0, y: y0, width: Math.min(vp.width, r.x + r.w) - x0, height: Math.min(vp.height, r.y + r.h) - y0 };
  await page.screenshot({ path: path.join(OUT, name + '.png'), clip, omitBackground: true });
  meta[name] = { x: clip.x, y: clip.y, w: clip.width, h: clip.height, s: scale };
  await page.evaluate(() => document.documentElement.classList.remove('iso'));
}
const pastHero = page => page.evaluate(h => { pastKey = h.id + '|' + h.lesson.slice(0, 40); go('overview'); const r = document.querySelector('.past-src'); if (!r.textContent.includes(h.title)) throw new Error('wrong quote'); }, HERO);

// line and x position after every character, for typing the note in and for lighting the quote up
const typed = (page, sel) => page.evaluate(s => { const t = document.querySelector(s), c = getComputedStyle(t), b = t.getBoundingClientRect(), d = document.createElement('div'), text = t.value ?? t.textContent;
  d.textContent = text; d.style.cssText = `position:fixed;left:0;top:0;box-sizing:border-box;width:${b.width}px;padding:${c.padding};font-size:${c.fontSize};line-height:${c.lineHeight};letter-spacing:${c.letterSpacing};font-weight:${c.fontWeight};white-space:pre-wrap`;
  document.body.append(d); const n = d.firstChild, out = [], top = []; for (let i = 0; i < text.length; i++) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getClientRects()[0] || { right: 0, top: 0 }; let l = top.findIndex(y => Math.abs(y - q.top) < 4); if (l < 0) l = top.push(q.top) - 1; out.push([l, q.right]); }
  d.remove(); const line = parseFloat(c.lineHeight); return { text, out, line, top: parseFloat(c.paddingTop) }; }, sel);

for (const [fmt, width, height] of [['w', 1320, 880], ['v', 940, 1400]]) {
  const scale = 2, { page, browser, errors } = await openApp({ width, height, scale }); await page.addStyleTag({ content: css }); await pastHero(page);
  const L = (n, s, o = {}) => layer(page, fmt + '-' + n, s, { scale, ...o });
  await page.screenshot({ path: path.join(ad, `out/reference-${fmt}.png`) }).catch(() => {});
  await L('side', ['.side'], { pad: 60 }); await L('bar', ['.head .bar']); await L('total', ['.total', '.totsub'], { pad: 6 });
  await L('curve', ['#main .curve'], { pad: 6 }); await L('stats', ['#main section .stats']); await L('past', ['#past']);
  if (fmt === 'v') await L('month', ['.calhead', '.cal']);
  // where the curve's last point sits: the candle lands there
  meta[fmt + '-dot'] = await page.evaluate(() => { const c = [...document.querySelectorAll('#main .curve circle')].find(x => !x.classList.contains('mk')).getBoundingClientRect(); return { x: c.left + c.width / 2, y: c.top + c.height / 2 }; });
  meta[fmt + '-win'] = { w: width, h: height }; errs.push(...errors); await browser.close();
}
for (const [fmt, width, height] of [['w', 1320, 880], ['v', 430, 900]]) { const scale = 4, { page, browser, errors } = await openApp({ width, height, scale }); await page.addStyleTag({ content: css }); const L = (n, s, o = {}) => layer(page, fmt + n, s, { scale, ...o });
  await pastHero(page); await page.evaluate(() => scrollTo(0, document.querySelector('#past').offsetTop - 80)); await L('past', ['#past'], { hide: ['.past-q', '.past-src'] }); await L('quote', ['.past-q'], { pad: 4 }); { const q = meta[fmt + 'quote'].type = await typed(page, '.past-q'); q.top += 4; q.out.forEach(o => (o[1] += 4)); } await L('src', ['.past-src'], { pad: 4 });
  if (fmt === 'w') { await page.evaluate(d => { go('calendar'); document.querySelector('.calhead [data-act=calPrev]').click(); document.querySelector(`[data-day="${d}"]`).click(); document.activeElement.blur(); }, HERO.date);
  await L('cal', ['.calgrid .calhead', '.calgrid .cal'], { hide: ['.day.sel'] }); await L('day', ['.day.sel'], { pad: 2 }); await L('daypanel', ['.daypanel']); }
  await page.evaluate(() => { openTrade('hero'); document.activeElement.blur(); }); await page.waitForTimeout(500);
  const NOTE = '.sheet textarea[data-t=notes]'; await L('sheet', ['.sheet'], { blank: [NOTE] });
  await page.evaluate(s => { const st = document.createElement('style'); st.id = 'x'; st.textContent = `html.iso ${s}{background:transparent!important;border-color:transparent!important;resize:none!important;box-shadow:none!important}`; document.head.append(st); }, NOTE);
  await L('note', [NOTE]);
  meta[fmt + 'note'].type = await typed(page, NOTE);
  errs.push(...errors); await browser.close(); }
{ const scale = 2, { page, browser, errors } = await openApp({ width: 1320, height: 2200, scale }); await page.addStyleTag({ content: css });
  await page.evaluate(() => { S.settings.tradeView = 'gallery'; go('trades'); }); await page.waitForTimeout(300);
  const ids = await page.evaluate(() => [...document.querySelectorAll('.vcard')].map((c, i) => { c.id = 'card' + i; return c.dataset.trade; })); meta.cards = ids;
  for (let i = 0; i < ids.length; i++) await layer(page, 'card' + i, ['#card' + i], { scale });
  await browser.close(); }
writeFileSync(path.join(OUT, 'layers.json'), JSON.stringify(meta));
console.log(Object.keys(meta).length, 'layers, app errors:', errs.length, JSON.stringify([meta.vnote.type.out.at(-1), meta.vquote]));
